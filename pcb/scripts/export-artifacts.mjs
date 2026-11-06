import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { format } from "node:util";
import { Circuit, createElement } from "tscircuit";
import Locus, { schematicSections } from "../src/index.circuit.tsx";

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
const schematicLabels = elements.filter(
  (element) => element.type === "schematic_net_label",
);
const hasSchematicLabelAt = (text, x, y) =>
  schematicLabels.some(
    (label) =>
      label.text === text &&
      Math.abs(label.anchor_position.x - x) < 1e-9 &&
      Math.abs(label.anchor_position.y - y) < 1e-9,
  );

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
check("TPS628502 switch connects to L20", () =>
  connected(port("U20", "SW"), port("L20", "pin1")),
);
check("Peripheral output network shares VPERIPH", () =>
  [
    ["L20", "pin2"],
    ["C71", "pin1"],
    ["C75", "pin1"],
    ["R70", "pin1"],
    ["C74", "pin1"],
  ].every(([ref, pin]) => onNet(ref, pin, "VPERIPH")),
);
check("Local peripheral output capacitors return to GND", () =>
  ["C71", "C75"].every((reference) => onNet(reference, "pin2", "GND")),
);
check(
  "TPS628502 feedback selects 3.014 V nominal",
  () =>
    value("U20", "manufacturer_part_number") === "TPS628502DRLR" &&
    value("R70", "resistance") === 52_300 &&
    value("R75", "resistance") === 13_000 &&
    Math.abs(value("C74", "capacitance") - 10e-12) < 1e-15 &&
    connected(
      port("U20", "FB"),
      port("R70", "pin2"),
      port("R75", "pin1"),
      port("C74", "pin2"),
    ) &&
    onNet("R70", "pin1", "VPERIPH") &&
    onNet("R75", "pin2", "GND") &&
    onNet("C74", "pin1", "VPERIPH"),
);
check(
  "TPS628502 passive range and operating mode are preserved",
  () =>
    value("L20", "inductance") === "0.47uH" &&
    value("L20", "manufacturer_part_number") === "DFE252012PD-R47M=P2" &&
    value("C70", "capacitance") === 10e-6 &&
    onNet("C70", "pin1", "VSYS") &&
    onNet("C70", "pin2", "GND") &&
    onNet("U20", "MODE_SYNC", "GND") &&
    onNet("U20", "COMP_FSET", "GND"),
);
const vperiphCapacitors = {
  C71: 10e-6,
  C75: 10e-6,
  C43: 47e-6,
  C45: 22e-6,
  C44: 2.2e-6,
  C32: 4.7e-6,
  C84: 1e-6,
  C33: 0.1e-6,
  C41: 0.1e-6,
  C42: 0.1e-6,
  C80: 0.1e-6,
  C81: 0.1e-6,
  C82: 0.1e-6,
  C83: 0.1e-6,
  C86: 0.1e-6,
};
check("VPERIPH capacitor inventory totals 97.7 uF nominal", () =>
  Object.entries(vperiphCapacitors).every(
    ([reference, capacitance]) =>
      Math.abs(value(reference, "capacitance") - capacitance) < 1e-12 &&
      onNet(reference, "pin1", "VPERIPH") &&
      onNet(reference, "pin2", "GND"),
  ) &&
  Math.abs(
    Object.values(vperiphCapacitors).reduce(
      (total, capacitance) => total + capacitance,
      0,
    ) - 97.7e-6,
  ) < 1e-12,
);
check("U20 enable branch shows VPERIPH_EN", () =>
  hasSchematicLabelAt("VPERIPH_EN", -24.3, 14.4),
);
check("GNSS supply branch shows VPERIPH", () =>
  hasSchematicLabelAt("VPERIPH", -0.6, -1.1),
);
check("PMIC GPIO1 controls VPERIPH enable with default-off pull-down", () =>
  [
    ["U2", "GPIO1"],
    ["U20", "EN"],
    ["R71", "pin1"],
  ].every(([ref, pin]) => onNet(ref, pin, "VPERIPH_EN")) &&
  onNet("R71", "pin2", "GND"),
);
check(
  "BUCK1 and BUCK2 straps are preserved",
  () =>
    value("R1", "resistance") === 0 && value("R2", "resistance") === 330_000,
);
check(
  "Shared I2C uses P0.26/P0.27 and 4.7k pull-ups to V3V3",
  () =>
    onNet("U5", "P0_26", "I2C_SDA") &&
    onNet("U5", "P0_27", "I2C_SCL") &&
    [["R17", "I2C_SDA"], ["R18", "I2C_SCL"]].every(
      ([reference, netName]) =>
        value(reference, "resistance") === 4_700 &&
        onNet(reference, "pin1", netName) &&
        onNet(reference, "pin2", "V3V3"),
    ),
);
check(
  "LPS25HBTR physical pins and I2C straps select 7-bit address 0x5c",
  () =>
    value("U7", "manufacturer_part_number") === "LPS25HBTR" &&
    [
      ["VDDIO", 1, "V3V3"],
      ["SCL", 2, "I2C_SCL"],
      ["RESERVED_GND", 3, "GND"],
      ["SDA", 4, "I2C_SDA"],
      ["SA0", 5, "GND"],
      ["CS", 6, "V3V3"],
      ["GND_8", 8, "GND"],
      ["GND_9", 9, "GND"],
      ["VDD", 10, "V3V3"],
    ].every(([label, number, netName]) => {
      const pin = ports.find(
        (candidate) => candidate.source_port_id === port("U7", label),
      );
      return pin?.pin_number === number && onNet("U7", label, netName);
    }),
);
check("LPS25HBTR unused output pin 7 INT_DRDY stays intentionally open", () => {
  const pin = ports.find(
    (candidate) => candidate.source_port_id === port("U7", "INT_DRDY"),
  );
  return (
    pin?.pin_number === 7 &&
    pin.do_not_connect === true &&
    !elements.some(
      (element) =>
        element.type === "source_trace" &&
        element.connected_source_port_ids?.includes(pin.source_port_id),
    )
  );
});
check("LPS25HBTR retains both 100nF supply bypasses", () =>
  ["C88", "C89"].every(
    (reference) =>
      Math.abs(value(reference, "capacitance") - 100e-9) < 1e-12 &&
      onNet(reference, "pin1", "V3V3") &&
      onNet(reference, "pin2", "GND"),
  ),
);
check(
  "Protected USB VBUS remains the MCU USB supply",
  () =>
    onNet("U2", "VBUS", "VBUS_USB") &&
    onNet("U5", "VBUS", "VBUS_USB") &&
    !connected(port("U2", "VBUSOUT"), net("VBUS_USB")),
);
check("Raytac VDDH and DCCH pads stay unconnected", () =>
  [["VDDH", 30], ["DCCH", 31]].every(([label, number]) => {
    const pin = ports.find(
      (candidate) => candidate.source_port_id === port("U5", label),
    );
    return (
      pin?.pin_number === number &&
      pin.do_not_connect === true &&
      !elements.some(
        (element) =>
          element.type === "source_trace" &&
          element.connected_source_port_ids?.includes(pin.source_port_id),
      )
    );
  }),
);
check(
  "C40 remains 4.7 uF",
  () => Math.abs(value("C40", "capacitance") - 4.7e-6) < 1e-12,
);
check(
  "Display bias capacitor and inductor ratings are preserved",
  () =>
    ["C32", "C40"].every(
      (reference) =>
        Math.abs(value(reference, "capacitance") - 4.7e-6) < 1e-12 &&
        value(reference, "max_voltage_rating") === 50,
    ) &&
    ["C34", "C35", "C36", "C37", "C38", "C39", "C47", "C84"].every(
      (reference) =>
        Math.abs(value(reference, "capacitance") - 1e-6) < 1e-12 &&
        value(reference, "max_voltage_rating") === 100,
    ) &&
    value("L6", "inductance") === "10uH" &&
    value("L6", "max_current_rating") === 1.2,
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
check("Raytac normal-voltage and USB pad numbers match their nets", () =>
  value("U5", "manufacturer_part_number") === "MDBT50Q-1MV2" &&
  [
    ["VDD", 28, "V3V3"],
    ["VBUS", 32, "VBUS_USB"],
    ["D_NEG", 34, "USB_DN"],
    ["D_POS", 35, "USB_DP"],
  ].every(([label, number, netName]) => {
    const pin = ports.find(
      (candidate) => candidate.source_port_id === port("U5", label),
    );
    return pin?.pin_number === number && onNet("U5", label, netName);
  }),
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
  19: "GND",
  20: "EPD_VSH1",
  21: "EPD_PREVGH",
  22: "EPD_VSL",
  23: "EPD_PREVGL",
  24: "EPD_VCOM",
};
for (const [pin, name] of Object.entries(panelPins)) {
  check(`GDEY037T03 contact ${pin} connects to ${name}`, () =>
    onNet("J5", `pin${pin}`, name),
  );
}
const panelReservoirs = {
  C47: "EPD_VSH2",
  C34: "EPD_VDD",
  C35: "EPD_VSH1",
  C36: "EPD_PREVGH",
  C37: "EPD_VSL",
  C38: "EPD_PREVGL",
  C39: "EPD_VCOM",
};
for (const [reference, name] of Object.entries(panelReservoirs)) {
  check(`${reference} bypasses ${name} to GND`, () =>
    onNet(reference, "pin1", name) && onNet(reference, "pin2", "GND"),
  );
}
for (const pin of [1, 4, 6, 7]) {
  check(`GDEY037T03 unused contact ${pin} stays open`, () => {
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
    onNet("D2", "pin2", "EPD_PREVGL") &&
    onNet("D3", "pin1", "EPD_PREVGH") &&
    onNet("D3", "pin2", "EPD_SW"),
);
check(
  "Fabricated battery lead termination has only positive and ground pins",
  () =>
    value("J2", "manufacturer_part_number") === undefined &&
    connected(port("J2", "pin1"), port("F21", "pin1")) &&
    onNet("J2", "pin2", "GND"),
);
check(
  "External thermistor is separate from the two-wire pack",
  () =>
    connected(port("TH1", "pin1"), port("U2", "NTC")) &&
    onNet("TH1", "pin2", "GND"),
);
check(
  "Obsolete raw-cell PCM parts are absent",
  () =>
    !["U40", "Q40", "Q41", "Q42", "R100", "R101", "R102", "R103", "R104", "R106", "R107", "R108", "C100"].some(
      (reference) => byReference.has(reference),
    ) &&
    !nets.some((candidate) => candidate.name === "CELL_NEG"),
);
check(
  "Reverse-polarity control uses protected pack return",
  () =>
    onNet("Q22", "E", "GND") &&
    onNet("R74", "pin2", "GND") &&
    onNet("D21", "anode", "GND"),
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
  "Reverse-polarity PMOS path remains fused",
  () =>
    onNet("F21", "pin2", "BAT_FUSED") &&
    onNet("Q20", "D", "BAT_FUSED") &&
    connected(port("Q20", "S"), port("Q21", "S")) &&
    onNet("Q21", "D", "VBAT"),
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
const sheetBounds = {
  left: schematicSections["power-management"].left,
  right: schematicSections.radio.right,
  top: schematicSections["power-management"].top,
  bottom: schematicSections["epaper-bias"].bottom,
};
const layout = {
  dividers: frameLines.length,
  unjoined: [],
  overlaps: [],
  automaticDividers: 0,
  componentOverflows: [],
  componentOverlaps: [],
  netLabelOverflows: [],
};
if (!mainSheet || frameLines.length === 0) {
  errors.push("Missing explicit schematic frame");
} else {
  const { left, right, top, bottom } = sheetBounds;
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
const sectionByReference = new Map();
for (const file of sourceFiles) {
  const text = await readFile(file, "utf8");
  for (const [tag] of text.matchAll(/(<[A-Za-z][^<>]*?\/>)/gs)) {
    const reference = tag.match(/\bname\s*=\s*["']([^"']+)["']/)?.[1];
    const section = tag.match(
      /\bschSectionName\s*=\s*["']([^"']+)["']/,
    )?.[1];
    if (reference && section) sectionByReference.set(reference, section);
  }
}
const schematicComponents = elements.filter(
  (element) => element.type === "schematic_component",
);
const schematicBySource = new Map(
  schematicComponents.map((component) => [
    component.source_component_id,
    component,
  ]),
);
const boundsOf = (component) => ({
  left: component.center.x - component.size.width / 2,
  right: component.center.x + component.size.width / 2,
  top: component.center.y + component.size.height / 2,
  bottom: component.center.y - component.size.height / 2,
});
const componentBounds = [];
for (const component of components) {
  const schematic = schematicBySource.get(component.source_component_id);
  if (!schematic) continue;
  const bounds = boundsOf(schematic);
  componentBounds.push({ reference: component.name, ...bounds });
  const sectionName = sectionByReference.get(component.name);
  const section = schematicSections[sectionName];
  if (
    section &&
    (bounds.left < section.left ||
      bounds.right > section.right ||
      bounds.top > section.top ||
      bounds.bottom < section.bottom)
  ) {
    layout.componentOverflows.push({
      reference: component.name,
      section: sectionName,
      bounds,
      limit: section,
    });
  }
}
if (sheetBounds) {
  const netLabelClearance = 0.2;
  for (const label of elements.filter(
    (element) => element.type === "schematic_net_label",
  )) {
    const { x, y } = label.center;
    if (
      x < sheetBounds.left + netLabelClearance ||
      x > sheetBounds.right - netLabelClearance ||
      y > sheetBounds.top - netLabelClearance ||
      y < sheetBounds.bottom + netLabelClearance
    ) {
      layout.netLabelOverflows.push({
        label: label.text,
        center: label.center,
        limit: sheetBounds,
      });
    }
  }
}
const overlapEpsilon = 0.001;
for (const [index, first] of componentBounds.entries()) {
  for (const second of componentBounds.slice(index + 1)) {
    const width =
      Math.min(first.right, second.right) -
      Math.max(first.left, second.left);
    const height =
      Math.min(first.top, second.top) -
      Math.max(first.bottom, second.bottom);
    if (width > overlapEpsilon && height > overlapEpsilon) {
      layout.componentOverlaps.push({
        references: [first.reference, second.reference],
        width,
        height,
      });
    }
  }
}
if (
  layout.componentOverflows.length ||
  layout.componentOverlaps.length ||
  layout.netLabelOverflows.length
) {
  errors.push(
    "Schematic components and net labels must stay inside their bounds without overlap",
  );
}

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
const jlcpcbUrl = (suppliers, mpn) => {
  const supplierId = Array.isArray(suppliers?.jlcpcb)
    ? suppliers.jlcpcb[0]
    : suppliers?.jlcpcb;
  const normalizedId = String(supplierId ?? "")
    .trim()
    .replace(/^C+/i, "");
  if (normalizedId)
    return `https://jlcpcb.com/partdetail/C${normalizedId}`;
  return mpn
    ? `https://jlcpcb.com/search?q=${encodeURIComponent(mpn)}`
    : "";
};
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
  const referenceDetails = metadata.byReference?.[component.name] ?? {};
  const details = {
    ...(metadata.byMpn?.[mpn] ?? {}),
    ...referenceDetails,
  };
  if (details.mpn && details.mpn !== mpn)
    errors.push(
      `Stale BOM metadata for ${component.name}: ${details.mpn} does not match ${mpn}`,
    );
  const isPad =
    component.ftype === "simple_test_point" && props.footprintVariant === "pad";
  const fabricated = isPad || referenceDetails.fabricated === true;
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
  if (!mpn && !fabricated) errors.push(`Missing MPN: ${component.name}`);
  if (!details.manufacturer && !fabricated)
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
  const suppliers =
    component.supplier_part_numbers ?? props.supplierPartNumbers ?? {};
  const hasSupplierIdentity = Object.values(suppliers).some((supplier) =>
    (Array.isArray(supplier) ? supplier : [supplier]).some(
      (partNumber) => String(partNumber ?? "").trim() !== "",
    ),
  );
  if (
    fabricated &&
    (mpn || details.manufacturer || hasSupplierIdentity)
  )
    errors.push(
      `Fabricated PCB feature must not define purchase metadata: ${component.name}`,
    );
  rows.push({
    reference: component.name,
    quantity: 1,
    manufacturer: fabricated ? "" : (details.manufacturer ?? ""),
    mpn: fabricated ? "" : (mpn ?? ""),
    value: details.value ?? nominal,
    footprint,
    ratings: [ratings, details.ratings].filter(Boolean).join("; "),
    suppliers: fabricated ? "" : JSON.stringify(suppliers),
    jlcpcb: fabricated ? "" : jlcpcbUrl(suppliers, mpn),
    notes:
      details.notes ??
      (fabricated ? "Fabricated with PCB; not an assembly item" : ""),
    datasheet: details.datasheet ?? "",
    fabricated,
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
    jlcpcb: jlcpcbUrl(item.suppliers, item.mpn),
    fabricated: false,
  });
}
for (const row of rows) {
  if (!row.fabricated && !row.jlcpcb)
    errors.push(`Missing JLCPCB link: ${row.reference ?? "unnamed"}`);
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
  "jlcpcb",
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
  path.join(root, "src/index.circuit.circuit.json"),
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
