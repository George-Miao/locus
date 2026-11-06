import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { Circuit, createElement } from "tscircuit";
import Locus, { schematicSections } from "../src/index.circuit.tsx";
import { lps25hbBodyNoCopperRects } from "../src/io.circuit.tsx";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const outputDirectory = path.join(root, "build/kicad-placement");
const boardPath = path.join(outputDirectory, "locus.kicad_pcb");
const projectPath = path.join(outputDirectory, "locus.kicad_pro");
const fixedReferences = new Set([
  "J1",
  "J2",
  "J5",
  "J8",
  "SW2",
  "SW3",
  "TP1",
  "TP2",
  "TP3",
  "TP4",
  "TP5",
  "TP6",
  "U5",
  "U6",
  "U7",
]);
const placedReferences = new Set([
  // mcu-core
  "C19",
  "C20",
  "C28",
  "C29",
  "R16",
  "R17",
  "R18",
  "X2",
  // power-management
  "C2",
  "C3",
  "C4",
  "C5",
  "C8",
  "C9",
  "C10",
  "C11",
  "C12",
  "C70",
  "C71",
  "C74",
  "C75",
  "L2",
  "L20",
  "R1",
  "R2",
  "R70",
  "R71",
  "R75",
  "R105",
  "SW1",
  "U2",
  "U20",
  // battery-input
  "C6",
  "D21",
  "F21",
  "Q20",
  "Q21",
  "Q22",
  "R72",
  "R73",
  "R74",
  "TH1",
  // usb-input
  "C1",
  "C72",
  "C73",
  "D20",
  "F20",
  "U1",
  "U21",
  // gnss
  "C41",
  "C44",
  "C45",
  "C46",
  "C80",
  "R86",
  "R87",
  "R88",
  "U30",
  // debug
  "C88",
  "C89",
  "J6",
  "J7",
  // epaper-interface
  "C82",
  "C83",
  "R90",
  "R91",
  "R92",
  "R93",
  "R94",
  "U32",
  "U33",
  // epaper-bias
  "C32",
  "C33",
  "C34",
  "C35",
  "C36",
  "C37",
  "C38",
  "C39",
  "C40",
  "C47",
  "C84",
  "D1",
  "D2",
  "D3",
  "L6",
  "Q1",
  "R19",
  "R20",
  // storage
  "C42",
  "C43",
  "C81",
  "C86",
  "C87",
  "R80",
  "R81",
  "R82",
  "R83",
  "R84",
  "R85",
  "R89",
  "R95",
  "R96",
  "R97",
  "U31",
  "U34",
  "U35",
]);
if (fixedReferences.size !== 15) {
  fail(`expected 15 fixed references, got ${fixedReferences.size}`);
}
if (placedReferences.size !== 107) {
  fail(`expected 107 placed references, got ${placedReferences.size}`);
}
const classifiedReferences = new Set([...fixedReferences, ...placedReferences]);
if (classifiedReferences.size !== 122) {
  fail(`expected 122 uniquely classified references, got ${classifiedReferences.size}`);
}
const u7Center = { x: 72.785, y: 135.576235 };
const keptRuleAreas = [
  ["Raytac U5 antenna - no host copper", '"F.Cu" "In1.Cu" "In2.Cu" "B.Cu"', 80.625, "not_allowed", "not_allowed"],
  ["Raytac U5 feed - no host copper", '"B.Cu"', 1.92, "not_allowed", "not_allowed"],
  ["Display FPC slot - copper edge clearance", '"F.Cu" "In1.Cu" "In2.Cu" "B.Cu"', 66.80775, "not_allowed", "not_allowed"],
  ["ST U7 body - no fill or vias", '"B.Cu"', 2.6 * 2.6, "allowed", "not_allowed", [
    u7Center.x - 1.3, u7Center.y - 1.3, u7Center.x + 1.3, u7Center.y + 1.3,
  ]],
  ...lps25hbBodyNoCopperRects.map(({ x, y, width, height }, index) => [
    `ST U7 body no copper ${index + 1}`,
    '"B.Cu"',
    width * height,
    "not_allowed",
    "not_allowed",
    [
      u7Center.x - x - width / 2, u7Center.y - y - height / 2,
      u7Center.x - x + width / 2, u7Center.y - y + height / 2,
    ],
  ]),
  ...[[122, 30], [118, 174], [78, 170]].map(([x, y]) => [
    `Fiducial ${x} ${y} - bare copper clearance`,
    '"B.Cu"',
    2.6 * 2.6,
    "not_allowed",
    "not_allowed",
  ]),
];

const graphicTokens = [
  "(gr_arc",
  "(gr_circle",
  "(gr_curve",
  "(gr_line",
  "(gr_poly",
  "(gr_rect",
  "(gr_text",
  "(gr_text_box",
];

function fail(message) {
  throw new Error(`Placement-only KiCad export: ${message}`);
}

function matchingParen(text, start) {
  let depth = 0;
  let quoted = false;
  let escaped = false;

  for (let index = start; index < text.length; index += 1) {
    const character = text[index];
    if (quoted) {
      if (escaped) escaped = false;
      else if (character === "\\") escaped = true;
      else if (character === '"') quoted = false;
      continue;
    }
    if (character === '"') quoted = true;
    else if (character === "(") depth += 1;
    else if (character === ")" && --depth === 0) return index + 1;
  }

  fail(`unclosed expression at byte ${start}`);
}

function blocks(text, token) {
  const found = [];
  let start = 0;
  while ((start = text.indexOf(token, start)) !== -1) {
    const next = text[start + token.length];
    if (next !== undefined && /[A-Za-z0-9_]/.test(next)) {
      start += token.length;
      continue;
    }
    const end = matchingParen(text, start);
    found.push({ start, end, text: text.slice(start, end) });
    start = end;
  }
  return found;
}

function replaceBlocks(text, replacements) {
  const ordered = replacements.toSorted((a, b) => b.start - a.start);
  let previousStart = text.length;
  for (const replacement of ordered) {
    if (replacement.end > previousStart) {
      fail(`overlapping replacements at bytes ${replacement.start}-${replacement.end}`);
    }
    text =
      text.slice(0, replacement.start) +
      replacement.text +
      text.slice(replacement.end);
    previousStart = replacement.start;
  }
  return text;
}


function footprintReference(footprint) {
  return footprint.match(/\(property "Reference" "([^"]*)"/)?.[1] ?? null;
}

function footprintBounds(footprint) {
  const points = [];
  for (const pad of blocks(footprint, "(pad ")) {
    const at = pad.text.match(/\(at ([^\s)]+) ([^\s)]+)/);
    const size = pad.text.match(/\(size ([^\s)]+) ([^\s)]+)\)/);
    if (!at || !size) continue;
    const x = Number(at[1]);
    const y = Number(at[2]);
    const halfWidth = Number(size[1]) / 2;
    const halfHeight = Number(size[2]) / 2;
    points.push([x - halfWidth, y - halfHeight], [x + halfWidth, y + halfHeight]);
  }
  for (const token of ["(fp_line", "(fp_rect"]) {
    for (const graphic of blocks(footprint, token)) {
      for (const name of ["start", "end"]) {
        const point = graphic.text.match(
          new RegExp(`\\(${name} ([^\\s)]+) ([^\\s)]+)`),
        );
        if (point) points.push([Number(point[1]), Number(point[2])]);
      }
    }
  }
  if (points.length === 0) return { width: 4, height: 4 };
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return {
    width: Math.max(2, Math.max(...xs) - Math.min(...xs)),
    height: Math.max(2, Math.max(...ys) - Math.min(...ys)),
  };
}

function moveFootprint(footprint, x, y) {
  const placement = footprint.match(
    /\n(\s*)\(at ([^\s)]+) ([^\s)]+)(?: ([^\s)]+))?\)/,
  );
  if (!placement) fail(`footprint ${footprintReference(footprint)} has no placement`);
  const rotation = placement[4] === undefined ? "" : ` ${placement[4]}`;
  return footprint.replace(
    placement[0],
    `\n${placement[1]}(at ${x.toFixed(4)} ${y.toFixed(4)}${rotation})`,
  );
}

function lockFootprint(footprint) {
  if (/\n\s*\(locked yes\)/.test(footprint)) return footprint;
  const layer = footprint.match(/\n(\s*)\(layer [^)]+\)/);
  if (!layer) fail(`footprint ${footprintReference(footprint)} has no layer`);
  return footprint.replace(layer[0], `${layer[0]}\n${layer[1]}(locked yes)`);
}

function showReference(footprint) {
  const [reference] = blocks(footprint, '(property "Reference"');
  if (!reference) return footprint;
  const visible = reference.text.replace(/\n\s*\(hide yes\)/g, "");
  return (
    footprint.slice(0, reference.start) +
    visible +
    footprint.slice(reference.end)
  );
}
function configureReference(footprint, referenceName) {
  const visible = showReference(footprint);
  const [reference] = blocks(visible, '(property "Reference"');
  if (!reference) fail(`${referenceName} has no reference field`);
  const footprintLayer = visible.match(/\n\s*\(layer "?([FB])\.Cu"?\)/);
  if (!footprintLayer) fail(`${referenceName} has no copper layer`);
  let configured = reference.text.replace(
    /\(layer "?[FB]\.(?:SilkS|Fab)"?\)/,
    `(layer ${footprintLayer[1]}.Fab)`,
  );
  if (referenceName === "J7") {
    configured = configured
      .replace(/\(at [^)]+\)/, "(at 0 -2.1 0)")
      .replace(/\(size [^)]+\)/, "(size 0.8 0.8)");
  }
  return (
    visible.slice(0, reference.start) +
    configured +
    visible.slice(reference.end)
  );
}


function stripFootprintCourtyards(footprint) {
  const replacements = [
    "(fp_line",
    "(fp_rect",
    "(fp_circle",
    "(fp_arc",
    "(fp_poly",
  ].flatMap((token) =>
    blocks(footprint, token)
      .filter(({ text }) => /\(layer "?[FB]\.CrtYd"?\)/.test(text))
      .map((block) => ({ ...block, text: "" })),
  );
  return replaceBlocks(footprint, replacements);
}

function edgeCutBlocks(board) {
  return graphicTokens.flatMap((token) =>
    blocks(board, token).filter(({ text }) =>
      /\(layer "?Edge\.Cuts"?\)/.test(text),
    ),
  );
}

function outlineBounds(edgeCuts) {
  const points = [];
  for (const block of edgeCuts) {
    for (const match of block.text.matchAll(
      /\((?:start|end|mid|center) ([^\s)]+) ([^\s)]+)/g,
    )) {
      points.push([Number(match[1]), Number(match[2])]);
    }
  }
  if (points.length === 0) fail("board has no Edge.Cuts geometry");
  const xs = points.map(([x]) => x);
  const ys = points.map(([, y]) => y);
  return {
    left: Math.min(...xs),
    right: Math.max(...xs),
    top: Math.min(...ys),
    bottom: Math.max(...ys),
  };
}

function polygonArea(zone) {
  const [polygon] = blocks(zone, "(polygon");
  if (!polygon) return 0;
  const points = [...polygon.text.matchAll(/\(xy ([^\s)]+) ([^\s)]+)\)/g)].map(
    (match) => [Number(match[1]), Number(match[2])],
  );
  if (points.length < 3) return 0;
  let twiceArea = 0;
  for (let index = 0; index < points.length; index += 1) {
    const [x1, y1] = points[index];
    const [x2, y2] = points[(index + 1) % points.length];
    twiceArea += x1 * y2 - x2 * y1;
  }
  return Math.abs(twiceArea) / 2;
}

function stripFilledPolygons(zone) {
  return replaceBlocks(
    zone,
    blocks(zone, "(filled_polygon").map((block) => ({ ...block, text: "" })),
  );
}

function innerPlaneZoneReplacements(board) {
  const zones = blocks(board, "(zone");
  const selectedStarts = new Set();
  for (const [layer, netName] of [
    ["In1.Cu", "GND"],
    ["In2.Cu", "V3V3"],
  ]) {
    const candidates = zones
      .filter(
        ({ text }) =>
          new RegExp(`\\(layer "?${layer.replace(".", "\\.")}"?\\)`).test(text) &&
          new RegExp(`\\(net_name "?${netName}"?\\)`).test(text) &&
          !/\(keepout\b/.test(text),
      )
      .map((block) => ({ ...block, area: polygonArea(block.text) }))
      .toSorted((a, b) => b.area - a.area);
    if (candidates.length === 0 || candidates[0].area < 10_000) {
      fail(`missing board-scale ${layer} ${netName} plane`);
    }
    if (candidates[1]?.area > 1) {
      fail(`ambiguous board-scale ${layer} ${netName} plane`);
    }
    selectedStarts.add(candidates[0].start);
  }
  for (const [name, layers, area, tracks, copperpour, bounds] of keptRuleAreas) {
    const matches = zones.filter(({ text }) => {
      if (!text.includes(`(name "${name}")`) ||
          !text.includes(`(layers ${layers})`) ||
          !text.includes(`(tracks ${tracks})`) ||
          !text.includes("(vias not_allowed)") ||
          !text.includes("(pads allowed)") ||
          !text.includes(`(copperpour ${copperpour})`) ||
          Math.abs(polygonArea(text) - area) >= 0.0001) {
        return false;
      }
      if (!bounds) return true;
      const [polygon] = blocks(text, "(polygon");
      if (!polygon) return false;
      const points = [...polygon.text.matchAll(/\(xy ([^\s)]+) ([^\s)]+)\)/g)]
        .map((match) => [Number(match[1]), Number(match[2])]);
      const [left, top, right, bottom] = bounds;
      const corners = [[left, top], [right, top], [right, bottom], [left, bottom]];
      return points.length === corners.length && points.every((point, index) =>
        point.every((value, axis) => Math.abs(value - corners[index][axis]) <= 0.000001),
      );
    });
    if (matches.length !== 1) fail(`expected one ${name} rule area`);
    selectedStarts.add(matches[0].start);
  }
  return zones.map((block) => ({
    ...block,
    text: selectedStarts.has(block.start) ? stripFilledPolygons(block.text) : "",
  }));
}


function stripPlacementClutter(board) {
  const replacements = innerPlaneZoneReplacements(board);
  let removed = replacements.filter(({ text }) => text === "").length;
  for (const token of graphicTokens) {
    const graphics = blocks(board, token)
      .filter(({ text }) => !/\(layer "?Edge\.Cuts"?\)/.test(text))
      .map((block) => ({ ...block, text: "" }));
    replacements.push(...graphics);
    removed += graphics.length;
  }
  for (const token of ["(segment", "(via"]) {
    const routedItems = blocks(board, token).map((block) => ({
      ...block,
      text: "",
    }));
    replacements.push(...routedItems);
    removed += routedItems.length;
  }
  return { board: replaceBlocks(board, replacements), removed };
}

function validateInnerPlaneOutlines(board) {
  const zones = blocks(board, "(zone");
  if (zones.length !== 2 + keptRuleAreas.length) {
    fail(`expected two inner planes and ${keptRuleAreas.length} rule areas, found ${zones.length}`);
  }
  for (const [layer, netName] of [
    ["In1.Cu", "GND"],
    ["In2.Cu", "V3V3"],
  ]) {
    const matches = zones.filter(
      ({ text }) =>
        new RegExp(`\\(layer "?${layer.replace(".", "\\.")}"?\\)`).test(text) &&
        new RegExp(`\\(net_name "?${netName}"?\\)`).test(text),
    );
    if (matches.length !== 1) {
      fail(`expected one ${layer} ${netName} plane, found ${matches.length}`);
    }
    if (polygonArea(matches[0].text) < 10_000) {
      fail(`${layer} ${netName} plane is not board-scale`);
    }
    if (!/\(clearance 0\.15\)/.test(matches[0].text)) {
      fail(`${layer} ${netName} plane clearance changed`);
    }
    if (blocks(matches[0].text, "(filled_polygon").length !== 0) {
      fail(`${layer} ${netName} plane retained stale fill`);
    }
  }
  for (const [name] of keptRuleAreas) {
    if (zones.filter(({ text }) => text.includes(`(name "${name}")`)).length !== 1) {
      fail(`${name} rule area was not retained`);
    }
  }
  return 2;
}

function sectionMapFromCircuit() {
  const circuit = new Circuit({ platform: { pcbDisabled: true } });
  circuit.add(createElement(Locus));
  return circuit.renderUntilSettled().then(() => {
    const sectionByReference = new Map();
    const descendants = circuit.children.flatMap((child) => [
      child,
      ...child.getDescendants(),
    ]);
    for (const component of descendants) {
      const reference = component.props?.name;
      const section = component.props?.schSectionName;
      if (typeof reference !== "string" || typeof section !== "string") continue;
      const previous = sectionByReference.get(reference);
      if (previous && previous !== section) {
        fail(`${reference} belongs to both ${previous} and ${section}`);
      }
      sectionByReference.set(reference, section);
    }
    return sectionByReference;
  });
}

function packGroup(items, left, top, width = 62) {
  const padding = 3;
  const labelHeight = 6;
  const gap = 2.5;
  let x = left + padding;
  let y = top + padding + labelHeight;
  let rowHeight = 0;
  const placements = [];

  for (const item of items) {
    const itemWidth = Math.min(item.bounds.width + gap, width - 2 * padding);
    const itemHeight = item.bounds.height + gap;
    if (x > left + padding && x + itemWidth > left + width - padding) {
      x = left + padding;
      y += rowHeight;
      rowHeight = 0;
    }
    placements.push({
      ...item,
      x: x + itemWidth / 2,
      y: y + itemHeight / 2,
    });
    x += itemWidth;
    rowHeight = Math.max(rowHeight, itemHeight);
  }

  const height = y + rowHeight + padding - top;
  return { left, top, width, height, placements };
}


function stageFootprints(board, sectionByReference) {
  const originalFootprints = blocks(board, "(footprint");
  const footprints = originalFootprints.map((block) => ({
    ...block,
    reference: footprintReference(block.text),
  }));
  const namedFootprints = footprints.filter(
    ({ reference }) => reference !== null && reference.length > 0,
  );
  const anonymousFootprints = footprints.filter(
    ({ reference }) => reference === null || reference.length === 0,
  );
  const fixedFootprints = namedFootprints.filter(({ reference }) =>
    fixedReferences.has(reference),
  );
  const placedFootprints = namedFootprints.filter(({ reference }) =>
    placedReferences.has(reference),
  );
  const references = new Set(namedFootprints.map(({ reference }) => reference));
  for (const reference of [...fixedReferences, ...placedReferences]) {
    if (!references.has(reference)) fail(`named component ${reference} is absent`);
  }

  const unclassifiedFootprints = namedFootprints.filter(
    ({ reference }) =>
      !fixedReferences.has(reference) && !placedReferences.has(reference),
  );
  if (unclassifiedFootprints.length !== 0) {
    fail(
      `named footprints outside fixedReferences/placedReferences: ${unclassifiedFootprints
        .map(({ reference }) => reference)
        .join(", ")}`,
    );
  }
  const flexible = unclassifiedFootprints.map((block) => {
    const section = sectionByReference.get(block.reference);
    if (!section) fail(`${block.reference} has no schSectionName`);
    return {
      ...block,
      section,
      bounds: footprintBounds(block.text),
    };
  });
  const order = [...Object.keys(schematicSections)];
  const unknownSections = [
    ...new Set(flexible.map(({ section }) => section).filter((section) => !order.includes(section))),
  ].sort();
  const sections = [...order, ...unknownSections].filter((section) =>
    flexible.some((item) => item.section === section),
  );
  const boardBounds = outlineBounds(edgeCutBlocks(board));
  const columnTop = boardBounds.top;
  const columnHeight = boardBounds.bottom - boardBounds.top;
  let left = boardBounds.right + 18;
  let top = columnTop;
  const groups = [];

  for (const section of sections) {
    const items = flexible
      .filter((item) => item.section === section)
      .sort((a, b) => a.reference.localeCompare(b.reference, "en", { numeric: true }));
    let group = packGroup(items, left, top);
    if (top > columnTop && group.height > columnTop + columnHeight - top) {
      left += group.width + 8;
      top = columnTop;
      group = packGroup(items, left, top);
    }
    groups.push({ ...group, section });
    top += group.height + 6;
  }

  const placements = new Map(
    groups.flatMap((group) =>
      group.placements.map((placement) => [placement.reference, placement]),
    ),
  );
  const replacements = footprints.map((block) => {
    const { reference } = block;
    if (reference === null || reference.length === 0) {
      return {
        ...block,
        text: stripFootprintCourtyards(lockFootprint(block.text)),
      };
    }
    if (fixedReferences.has(reference)) {
      return {
        ...block,
        text: stripFootprintCourtyards(lockFootprint(block.text)),
      };
    }
    if (placedReferences.has(reference)) {
      return {
        ...block,
        text: stripFootprintCourtyards(
          configureReference(block.text, reference),
        ),
      };
    }
    const placement = placements.get(reference);
    if (!placement) fail(`no staged placement for ${reference}`);
    return {
      ...block,
      text: stripFootprintCourtyards(
        configureReference(moveFootprint(block.text, placement.x, placement.y), reference),
      ),
    };
  });
  board = replaceBlocks(board, replacements);

  return {
    board,
    boardBounds,
    fixedCount: fixedFootprints.length,
    placedCount: placedFootprints.length,
    flexibleCount: flexible.length,
    anonymousCount: anonymousFootprints.length,
    groups: groups.map(({ section, placements }) => ({
      section,
      references: placements.map(({ reference }) => reference),
    })),
  };
}


function projectFile() {
  return readFile(path.join(root, "kicad/locus.kicad_pro"), "utf8").then((text) => {
    const project = JSON.parse(text);
    const rules = project.board.design_settings.rules;
    Object.assign(rules, {
      allow_blind_buried_vias: false,
      allow_microvias: false,
      min_clearance: 0.145,
      min_through_hole_diameter: 0.305,
      min_track_width: 0.145,
      min_via_annular_width: 0.1,
      min_via_diameter: 0.61,
    });
    Object.assign(project.net_settings.classes[0], {
      clearance: 0.145,
      track_width: 0.145,
      via_diameter: 0.61,
      via_drill: 0.305,
    });
    project.board.last_opened_board = "locus.kicad_pcb";
    project.schematic.last_opened_files = [];
    project.schematic.top_level_sheets = [];
    project.meta.filename = "locus.kicad_pro";
    return JSON.stringify(project, null, 2) + "\n";
  });
}

async function run(application, args) {
  await new Promise((resolve, reject) => {
    const child = spawn(application, args, { cwd: root, stdio: "inherit" });
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`${application} failed (${signal ?? code})`));
    });
  });
}

await rm(outputDirectory, { recursive: true, force: true });
await rm(path.join(root, "build/locus-kicad-placement-only.zip"), {
  force: true,
});
await mkdir(outputDirectory, { recursive: true });
await run("bun", ["scripts/export-kicad.mjs", boardPath]);
const [sectionByReference, project] = await Promise.all([
  sectionMapFromCircuit(),
  projectFile(),
]);
const correctedBoard = await readFile(boardPath, "utf8");
const originalEdgeCuts = edgeCutBlocks(correctedBoard).map(({ text }) => text);
const stripped = stripPlacementClutter(correctedBoard);
const staged = stageFootprints(stripped.board, sectionByReference);
if (
  staged.fixedCount !== 15 ||
  staged.placedCount !== 107 ||
  staged.flexibleCount !== 0 ||
  staged.anonymousCount !== 7
) {
  fail(
    `expected 15 fixed, 107 placed, 0 staged, and 7 anonymous footprints; got ${staged.fixedCount} fixed, ${staged.placedCount} placed, ${staged.flexibleCount} staged, and ${staged.anonymousCount} anonymous`,
  );
}
if (blocks(staged.board, "(via ").length !== 0) {
  fail("placement export contains vias");
}
const innerPlanes = validateInnerPlaneOutlines(staged.board);
if (/\(layer "?[FB]\.CrtYd"?\)/.test(staged.board)) {
  fail("footprint courtyard graphics remain");
}
const stagedEdgeCuts = edgeCutBlocks(staged.board).map(({ text }) => text);
if (originalEdgeCuts.length !== stagedEdgeCuts.length) {
  fail("Edge.Cuts item count changed");
}
for (let index = 0; index < originalEdgeCuts.length; index += 1) {
  if (originalEdgeCuts[index] !== stagedEdgeCuts[index]) {
    fail(`Edge.Cuts item ${index + 1} changed`);
  }
}
const width = staged.boardBounds.right - staged.boardBounds.left;
const height = staged.boardBounds.bottom - staged.boardBounds.top;
if (
  Math.abs(width - 64.8) > 0.001 ||
  Math.abs(height - 164.895) > 0.001
) {
  fail(`expected 64.8 x 164.895 mm PCB outline, got ${width} x ${height}`);
}
await writeFile(boardPath, staged.board);
await writeFile(projectPath, project);
const readme = `Locus placement-only KiCad export

This directory contains a placement template with the Raytac U5 module at its source PCB position.
The source PCB outline is 64.8 x 164.895 mm; every Edge.Cuts item is preserved exactly.
The 15 fixed named footprints, including U5, and all 7 anonymous fabrication footprints are locked.
The 107 placed named footprints remain movable at their source PCB positions; no named footprints are staged off-board.
Inner1 has the source-derived GND plane and Inner2 has the source-derived V3V3 plane.
The ${keptRuleAreas.length} retained rule areas protect the Raytac antenna, FPC slot, ST LPS25HB body, and fiducial openings.
U7 has a full 2.6 x 2.6 mm bottom-layer fill and via restriction. Segmented bottom-layer restrictions permit only pad-covered exit traces.
U7 retains ten separate mask openings with 0.05 mm margins and ten paste apertures with 80 percent land area. Pin 7 INT_DRDY has no net.
Other copper zones, routes, non-outline graphics, and footprint courtyards are omitted.
Refill the two plane zones in KiCad after export.
There is no editable KiCad schematic because the pinned tscircuit exporter does not produce a complete one.
The board has no vias or routes and is not fabrication-ready.
`;
await writeFile(path.join(outputDirectory, "README.txt"), readme);
console.log(
  JSON.stringify(
    {
      directory: path.relative(root, outputDirectory),
      outline: { width, height },
      fixedFootprints: staged.fixedCount,
      placedFootprints: staged.placedCount,
      stagedFootprints: staged.flexibleCount,
      anonymousFootprints: staged.anonymousCount,
      removedPlacementClutter: stripped.removed,
      innerPlanes,
      ruleAreas: keptRuleAreas.length,
      groups: staged.groups,
      fabricationReady: false,
    },
    null,
    2,
  ),
);
