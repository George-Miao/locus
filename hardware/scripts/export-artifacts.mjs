import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { format } from "node:util";
import { Circuit, createElement } from "tscircuit";
import Locus from "../src/index.circuit.tsx";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const metadata = JSON.parse(
  await readFile(path.join(root, "bom-metadata.json"), "utf8"),
);
const circuit = new Circuit({ platform: { pcbDisabled: true } });
const renderDiagnostics = [];
const originalConsole = { warn: console.warn, error: console.error };
for (const level of ["warn", "error"]) {
  console[level] = (...args) => {
    renderDiagnostics.push({ level, message: format(...args) });
    originalConsole[level](...args);
  };
}
try {
  circuit.add(createElement(Locus));
  await circuit.renderUntilSettled();
} finally {
  Object.assign(console, originalConsole);
}
const elements = circuit.getCircuitJson();
if (elements.some((element) => element.type.startsWith("pcb_"))) {
  throw new Error("Artifact generation must not build PCB geometry");
}

const components = elements.filter(
  (element) => element.type === "source_component",
);
const ports = elements.filter((element) => element.type === "source_port");
const nets = elements.filter((element) => element.type === "source_net");
const descendants = circuit.children.flatMap((child) => [
  child,
  ...child.getDescendants(),
]);
const byReference = new Map(
  components.map((component) => [component.name, component]),
);
const errors = [];
const checks = [];
const parent = new Map();
const representative = (id) => {
  if (!parent.has(id)) parent.set(id, id);
  const next = parent.get(id);
  if (next !== id) parent.set(id, representative(next));
  return parent.get(id);
};
for (const trace of elements.filter(
  (element) => element.type === "source_trace",
)) {
  const members = [
    ...(trace.connected_source_port_ids ?? []),
    ...(trace.connected_source_net_ids ?? []),
  ];
  for (const member of members.slice(1))
    parent.set(representative(member), representative(members[0]));
}
const port = (reference, label) => {
  const component = byReference.get(reference);
  const found = ports.filter(
    (candidate) =>
      candidate.source_component_id === component?.source_component_id &&
      (candidate.name === label ||
        `pin${candidate.pin_number}` === label ||
        candidate.port_hints?.includes(label)),
  );
  if (found.length !== 1)
    throw new Error(
      `Expected one ${reference}.${label} port; found ${found.length}`,
    );
  return found[0].source_port_id;
};
const net = (name) => {
  const found = nets.filter((candidate) => candidate.name === name);
  if (found.length !== 1)
    throw new Error(`Expected one net ${name}; found ${found.length}`);
  return found[0].source_net_id;
};
const check = (name, action) => {
  try {
    if (!action()) throw new Error("Electrical invariant failed");
    checks.push({ name, passed: true });
  } catch (error) {
    checks.push({ name, passed: false, error: error.message });
    errors.push(`${name}: ${error.message}`);
  }
};
const connected = (...ids) =>
  ids.every((id) => representative(id) === representative(ids[0]));
const onNet = (reference, label, name) =>
  connected(port(reference, label), net(name));
const value = (reference, property) => byReference.get(reference)?.[property];

check("BUCK2 switch connects to L2", () =>
  connected(port("U2", "SW2"), port("L2", "pin2")),
);
check("BUCK2 output, feedback, and capacitor share V3V3", () =>
  [
    ["L2", "pin1"],
    ["U2", "VOUT2"],
    ["C8", "pin1"],
  ].every(([ref, pin]) => onNet(ref, pin, "V3V3")),
);
check("BUCK2 output capacitor returns to GND", () =>
  onNet("C8", "pin2", "GND"),
);
check("TPS62840 switch connects to L20", () =>
  connected(port("U20", "SW"), port("L20", "pin1")),
);
check("Peripheral output, feedback, and capacitor share VPERIPH", () =>
  [
    ["L20", "pin2"],
    ["U20", "VOS"],
    ["C71", "pin1"],
  ].every(([ref, pin]) => onNet(ref, pin, "VPERIPH")),
);
check("Peripheral output capacitor returns to GND", () =>
  onNet("C71", "pin2", "GND"),
);
check("VPERIPH selects 3.0 V", () => value("R70", "resistance") === 52_300);
check(
  "BUCK1 and BUCK2 straps are preserved",
  () =>
    value("R1", "resistance") === 0 && value("R2", "resistance") === 330_000,
);
check(
  "SCL uses P0.27 and its pull-up",
  () =>
    onNet("U5", "P0_27", "I2C_SCL") &&
    onNet("R18", "pin1", "I2C_SCL") &&
    onNet("R18", "pin2", "V3V3"),
);
check("N24 remains unconnected", () => {
  const n24 = port("U5", "N24");
  return !elements.some(
    (element) =>
      element.type === "source_trace" &&
      element.connected_source_port_ids?.includes(n24),
  );
});
check(
  "C40 remains 4.7 uF",
  () => Math.abs(value("C40", "capacitance") - 4.7e-6) < 1e-12,
);
check(
  "Panel logic supplies share VPERIPH",
  () => onNet("J5", "pin15", "VPERIPH") && onNet("J5", "pin16", "VPERIPH"),
);
check(
  "Panel SPI selection and VSS are grounded",
  () => onNet("J5", "pin8", "GND") && onNet("J5", "pin17", "GND"),
);
check(
  "Boost gate, drain, and source are separate nodes",
  () =>
    onNet("Q1", "gate", "EPD_GDR") &&
    onNet("Q1", "drain", "EPD_SW") &&
    onNet("Q1", "source", "EPD_RESE") &&
    new Set(
      ["EPD_GDR", "EPD_SW", "EPD_RESE"].map((name) =>
        representative(net(name)),
      ),
    ).size === 3,
);
check(
  "Selected MCU is the F ordering variant",
  () => value("U5", "manufacturer_part_number") === "nRF52840-QIAA-F-R",
);
const panelPins = {
  2: "EPD_GDR",
  3: "EPD_RESE",
  5: "EPD_VSH2",
  8: "GND",
  9: "EPD_BUSY",
  10: "EPD_RESET_BUFFERED",
  11: "EPD_DC_BUFFERED",
  12: "EPD_CS_BUFFERED",
  13: "EPD_SCK_BUFFERED",
  14: "EPD_MOSI_BUFFERED",
  15: "VPERIPH",
  16: "VPERIPH",
  17: "GND",
  18: "EPD_VDD",
  20: "EPD_VSH1",
  21: "EPD_VGH",
  22: "EPD_VSL",
  23: "EPD_VGL",
  24: "EPD_VCOM",
};
for (const [pin, name] of Object.entries(panelPins)) {
  check(`GDEY0213B74 contact ${pin} connects to ${name}`, () =>
    onNet("J5", `pin${pin}`, name),
  );
}
for (const pin of [1, 4, 6, 7, 19]) {
  check(`GDEY0213B74 unused contact ${pin} stays open`, () => {
    const id = port("J5", `pin${pin}`);
    return !elements.some(
      (element) =>
        element.type === "source_trace" &&
        element.connected_source_port_ids?.includes(id),
    );
  });
}
check(
  "Q1 uses physical G1/S2/D3 numbering",
  () =>
    onNet("Q1", "pin1", "EPD_GDR") &&
    onNet("Q1", "pin2", "EPD_RESE") &&
    onNet("Q1", "pin3", "EPD_SW"),
);
check(
  "Schottky diodes use physical K1/A2 numbering",
  () =>
    onNet("D1", "pin1", "GND") &&
    onNet("D1", "pin2", "EPD_PUMP_NEG") &&
    onNet("D2", "pin1", "EPD_PUMP_NEG") &&
    onNet("D2", "pin2", "EPD_VGL") &&
    onNet("D3", "pin1", "EPD_VGH") &&
    onNet("D3", "pin2", "EPD_SW"),
);
check(
  "PCM uses the selected BQ29737 variant",
  () => value("U40", "manufacturer_part_number") === "BQ29737DSER",
);
check(
  "Cell negative is not bypassed to system ground",
  () => !connected(net("CELL_NEG"), net("GND")),
);
check(
  "NTC return is separate from raw cell negative",
  () =>
    onNet("J2", "pin3", "CELL_NEG") &&
    onNet("J2", "pin4", "GND") &&
    connected(port("J2", "pin2"), port("U2", "NTC")),
);
check(
  "PCM reference and discharge source use raw cell negative",
  () => onNet("U40", "VSS", "CELL_NEG") && onNet("Q40", "S", "CELL_NEG"),
);
check("PCM charge source uses system ground", () => onNet("Q41", "S", "GND"));
check(
  "PCM drains include the fault-limiting resistor",
  () =>
    connected(port("Q40", "D"), port("R104", "pin1")) &&
    connected(port("Q41", "D"), port("R104", "pin2")) &&
    value("R104", "resistance") === 0.18,
);
check(
  "PCM drives separate charge and discharge gates",
  () =>
    connected(port("U40", "DOUT"), port("Q40", "G")) &&
    connected(port("U40", "COUT"), port("Q41", "G")) &&
    !connected(port("Q40", "G"), port("Q41", "G")),
);
check(
  "Reverse-polarity control retains raw-cell reference",
  () =>
    onNet("Q22", "E", "CELL_NEG") &&
    onNet("R74", "pin2", "CELL_NEG") &&
    onNet("D21", "anode", "CELL_NEG"),
);
check(
  "PMIC warning has a real external pull-up",
  () =>
    value("R105", "resistance") === 10_000 &&
    !connected(net("PMIC_INT"), net("V3V3")) &&
    ((onNet("R105", "pin1", "PMIC_INT") && onNet("R105", "pin2", "V3V3")) ||
      (onNet("R105", "pin2", "PMIC_INT") && onNet("R105", "pin1", "V3V3"))),
);

check(
  "Reverse-cell clamp acts on filtered U40 supply",
  () =>
    connected(port("Q42", "S"), port("U40", "BAT"), port("R100", "pin2")) &&
    onNet("Q42", "G", "BAT_FUSED") &&
    connected(port("Q42", "D"), port("R108", "pin1")) &&
    onNet("R108", "pin2", "CELL_NEG") &&
    value("R100", "resistance") === 330 &&
    value("R108", "resistance") === 10,
);
check(
  "Clamp bias and protected-output bleed are not PCM bypasses",
  () =>
    ((connected(port("R106", "pin1"), port("Q42", "G")) &&
      connected(port("R106", "pin2"), port("Q42", "S"))) ||
      (connected(port("R106", "pin2"), port("Q42", "G")) &&
        connected(port("R106", "pin1"), port("Q42", "S")))) &&
    onNet("R107", "pin1", "VBAT") &&
    onNet("R107", "pin2", "GND") &&
    !connected(net("CELL_NEG"), net("GND")),
);

check(
  "SD MISO translator supplies and direction are correct",
  () =>
    onNet("U35", "pin1", "VPERIPH") &&
    onNet("U35", "pin5", "VPERIPH") &&
    onNet("U35", "pin2", "GND") &&
    onNet("U35", "pin6", "V3V3"),
);
check(
  "Raw SD MISO is isolated from the MCU return",
  () =>
    onNet("J8", "DAT0", "SD_MISO_CARD") &&
    onNet("U34", "SD_MISO", "SD_MISO_CARD") &&
    onNet("R85", "pin1", "SD_MISO_CARD") &&
    onNet("U35", "pin3", "SD_MISO_CARD") &&
    onNet("U35", "pin4", "SD_MISO") &&
    onNet("U5", "P0_22", "SD_MISO") &&
    !connected(net("SD_MISO_CARD"), net("SD_MISO")),
);
check(
  "Isolated SD return has a defined low state",
  () =>
    value("R97", "resistance") === 100_000 &&
    onNet("R97", "pin1", "SD_MISO") &&
    onNet("R97", "pin2", "GND") &&
    onNet("C86", "pin1", "VPERIPH") &&
    onNet("C86", "pin2", "GND") &&
    onNet("C87", "pin1", "V3V3") &&
    onNet("C87", "pin2", "GND"),
);

const frameGroup = descendants.find(
  (component) => component.props?.name === "SchematicFrame",
);
const frameLineIds = new Set(
  frameGroup
    ?.getDescendants()
    .map((component) => component.schematic_line_id)
    .filter(Boolean),
);
const frameLines = elements.filter(
  (element) =>
    element.type === "schematic_line" &&
    frameLineIds.has(element.schematic_line_id),
);
const mainSheet = elements.find(
  (element) => element.type === "schematic_sheet" && element.name === "Main",
);
const layout = {
  dividers: frameLines.length,
  unjoined: [],
  overlaps: [],
  automaticDividers: 0,
};
if (!mainSheet || frameLines.length === 0) {
  errors.push("Missing explicit schematic frame");
} else {
  const scale = 1.1 / 10.16;
  const center = mainSheet.center ?? { x: 0, y: 0 };
  const left = center.x - (mainSheet.sheet_width / 2 - 5) * scale;
  const right = center.x + (mainSheet.sheet_width / 2 - 5) * scale;
  const top = center.y + (mainSheet.sheet_height / 2 - 5) * scale;
  const bottom = center.y - (mainSheet.sheet_height / 2 - 5) * scale;
  const border = [
    { x1: left, y1: top, x2: right, y2: top },
    { x1: left, y1: bottom, x2: right, y2: bottom },
    { x1: left, y1: top, x2: left, y2: bottom },
    { x1: right, y1: top, x2: right, y2: bottom },
  ];
  const epsilon = 0.001;
  const contains = (line, x, y) =>
    x >= Math.min(line.x1, line.x2) - epsilon &&
    x <= Math.max(line.x1, line.x2) + epsilon &&
    y >= Math.min(line.y1, line.y2) - epsilon &&
    y <= Math.max(line.y1, line.y2) + epsilon &&
    (Math.abs(line.x1 - line.x2) < epsilon
      ? Math.abs(x - line.x1) < epsilon
      : Math.abs(y - line.y1) < epsilon);
  for (const [index, line] of frameLines.entries()) {
    for (const [x, y] of [
      [line.x1, line.y1],
      [line.x2, line.y2],
    ]) {
      if (
        !border.some((edge) => contains(edge, x, y)) &&
        !frameLines.some(
          (other, otherIndex) => otherIndex !== index && contains(other, x, y),
        )
      ) {
        layout.unjoined.push({ line: line.schematic_line_id, x, y });
      }
    }
    for (const other of frameLines.slice(index + 1)) {
      const horizontal =
        Math.abs(line.y1 - line.y2) < epsilon &&
        Math.abs(other.y1 - other.y2) < epsilon &&
        Math.abs(line.y1 - other.y1) < epsilon;
      const vertical =
        Math.abs(line.x1 - line.x2) < epsilon &&
        Math.abs(other.x1 - other.x2) < epsilon &&
        Math.abs(line.x1 - other.x1) < epsilon;
      const overlap = (a, b, c, d) =>
        Math.min(Math.max(a, b), Math.max(c, d)) -
        Math.max(Math.min(a, b), Math.min(c, d));
      if (
        (horizontal &&
          overlap(line.x1, line.x2, other.x1, other.x2) > epsilon) ||
        (vertical && overlap(line.y1, line.y2, other.y1, other.y2) > epsilon)
      ) {
        layout.overlaps.push([line.schematic_line_id, other.schematic_line_id]);
      }
    }
  }
  layout.automaticDividers = elements.filter(
    (element) =>
      element.type === "schematic_line" &&
      element.is_dashed &&
      !frameLineIds.has(element.schematic_line_id),
  ).length;
  if (
    layout.unjoined.length ||
    layout.overlaps.length ||
    layout.automaticDividers
  ) {
    errors.push(
      "Schematic dividers must have joined endpoints, no duplicate spans, and one frame owner",
    );
  }
}

const sourceFiles = [];
async function collect(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory() && entry.name !== "__snapshots__")
      await collect(file);
    else if (entry.isFile() && entry.name.endsWith(".tsx"))
      sourceFiles.push(file);
  }
}
await collect(path.join(root, "src"));
await collect(path.join(root, "imports"));
const sourcesByMpn = new Map();
for (const file of sourceFiles) {
  const text = await readFile(file, "utf8");
  for (const match of text.matchAll(
    /manufacturerPartNumber\s*=\s*["']([^"']+)["']/g,
  )) {
    const sources = sourcesByMpn.get(match[1]) ?? [];
    sources.push(path.relative(root, file));
    sourcesByMpn.set(match[1], [...new Set(sources)]);
  }
}
const rows = [];
const referenceCounts = new Map();
for (const component of components)
  referenceCounts.set(
    component.name,
    (referenceCounts.get(component.name) ?? 0) + 1,
  );
for (const [reference, count] of referenceCounts) {
  if (reference && count > 1)
    errors.push(`Duplicate reference designator: ${reference}`);
}
for (const component of components) {
  if (!component.name) {
    errors.push(
      `Missing reference designator: ${component.source_component_id}`,
    );
    continue;
  }
  const instance = descendants.find(
    (candidate) =>
      candidate.source_component_id === component.source_component_id &&
      candidate.props?.name === component.name,
  );
  const props = instance?.props ?? {};
  const mpn =
    component.manufacturer_part_number ?? props.manufacturerPartNumber;
  const details = {
    ...(metadata.byMpn?.[mpn] ?? {}),
    ...(metadata.byReference?.[component.name] ?? {}),
  };
  if (details.mpn && details.mpn !== mpn)
    errors.push(
      `Stale BOM metadata for ${component.name}: ${details.mpn} does not match ${mpn}`,
    );
  const isPad =
    component.ftype === "simple_test_point" && props.footprintVariant === "pad";
  const sources = sourcesByMpn.get(mpn) ?? [];
  const footprint =
    details.footprint ??
    (typeof props.footprint === "string"
      ? props.footprint
      : sources.length
        ? `Custom land pattern: ${sources.join("; ")}`
        : isPad
          ? `PCB test pad ${props.padDiameter}`
          : "");
  if (!mpn && !isPad) errors.push(`Missing MPN: ${component.name}`);
  if (!details.manufacturer && !isPad)
    errors.push(`Missing manufacturer: ${component.name}`);
  if (!footprint)
    errors.push(`Missing footprint description: ${component.name}`);
  const nominal = [
    "resistance",
    "capacitance",
    "inductance",
    "frequency",
    "capacity",
    "voltage",
  ]
    .filter((key) => props[key] !== undefined)
    .map((key) => `${key}=${props[key]}`)
    .join("; ");
  const ratings = Object.entries(props)
    .filter(
      ([key, val]) =>
        /Rating$|^tolerance$|^loadCapacitance$|^dielectric$/.test(key) &&
        ["string", "number"].includes(typeof val),
    )
    .map(([key, val]) => `${key}=${val}`)
    .join("; ");
  rows.push({
    reference: component.name,
    quantity: 1,
    manufacturer: details.manufacturer ?? "PCB fabrication",
    mpn: mpn ?? "PCB feature - no purchased part",
    value: details.value ?? nominal,
    footprint,
    ratings: [ratings, details.ratings].filter(Boolean).join("; "),
    suppliers: JSON.stringify(
      component.supplier_part_numbers ?? props.supplierPartNumbers ?? {},
    ),
    notes:
      details.notes ??
      (isPad ? "Fabricated with PCB; not an assembly item" : ""),
    datasheet: details.datasheet ?? "",
  });
}
for (const item of metadata.assembly ?? []) {
  if (byReference.has(item.reference))
    throw new Error(`Duplicate assembly reference ${item.reference}`);
  if (!item.reference || !item.mpn || !item.footprint)
    errors.push(`Incomplete assembly item ${item.reference ?? "unnamed"}`);
  rows.push({
    quantity: 1,
    value: "",
    ratings: "",
    suppliers: "",
    notes: "",
    datasheet: "",
    ...item,
  });
}
rows.sort((a, b) =>
  a.reference.localeCompare(b.reference, "en", { numeric: true }),
);
const columns = [
  "reference",
  "quantity",
  "manufacturer",
  "mpn",
  "value",
  "footprint",
  "ratings",
  "suppliers",
  "notes",
  "datasheet",
];
const csv = (value) => `"${String(value ?? "").replaceAll('"', '""')}"`;
const bom =
  [
    columns.join(","),
    ...rows.map((row) => columns.map((column) => csv(row[column])).join(",")),
  ].join("\n") + "\n";
const circuitErrors = elements.filter((element) => /error$/.test(element.type));
const circuitWarnings = elements.filter((element) =>
  /warning$/.test(element.type),
);
errors.push(...circuitErrors.map((element) => element.message ?? element.type));
const report = {
  project: "Locus",
  mode: "schematic-only",
  tscircuit: JSON.parse(
    await readFile(
      path.join(root, "node_modules/tscircuit/package.json"),
      "utf8",
    ),
  ).version,
  counts: {
    components: components.length,
    ports: ports.length,
    nets: nets.length,
    bomRows: rows.length,
    errors: errors.length,
    warnings: circuitWarnings.length,
    renderDiagnostics: renderDiagnostics.length,
  },
  checks,
  errors,
  warnings: circuitWarnings.map((element) => ({
    type: element.type,
    message: element.message,
  })),
  renderDiagnostics,
  layout,
  limits: [
    "Connectivity and metadata checks are not analog simulation or manufacturing approval.",
    "PCB routing, antenna layout, power transients, off-state leakage, effective capacitance and battery protection recovery require the documented layout/bench checks.",
  ],
};
await mkdir(path.join(root, "reports"), { recursive: true });
await mkdir(path.join(root, "dist/src/index"), { recursive: true });
await writeFile(path.join(root, "BOM.csv"), bom);
await writeFile(
  path.join(root, "reports/erc.json"),
  JSON.stringify(report, null, 2) + "\n",
);
await writeFile(
  path.join(root, "dist/src/index/circuit.json"),
  JSON.stringify(elements, null, 2) + "\n",
);
await writeFile(
  path.join(root, "src/__snapshots__/index.circuit-schematic.snap.svg"),
  await circuit.getSvg({ view: "schematic" }),
);
console.log(JSON.stringify(report.counts));
if (errors.length) {
  console.error(errors.join("\n"));
  process.exitCode = 1;
}
