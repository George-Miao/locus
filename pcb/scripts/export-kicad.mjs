import { createHash } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { lps25hbPads } from "../src/parts.tsx";
import { lps25hbBodyNoCopperRects } from "../src/io.circuit.tsx";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const output = path.resolve(
  root,
  process.argv[2] ?? "build/kicad/locus.kicad_pcb",
);
const rawOutput = `${output}.raw-${process.pid}`;

function fail(message) {
  throw new Error(`KiCad export: ${message}`);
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
    const end = matchingParen(text, start);
    found.push({ start, end, text: text.slice(start, end) });
    start = end;
  }
  return found;
}

function numberPair(block, name) {
  const match = block.match(new RegExp(`\\(${name} ([^\\s)]+) ([^\\s)]+)\\)`));
  if (!match) fail(`missing ${name} in ${block.slice(0, 40)}`);
  return [Number(match[1]), Number(match[2])];
}

function numberValue(block, name) {
  const match = block.match(new RegExp(`\\(${name} ([^\\s)]+)\\)`));
  if (!match) fail(`missing ${name} in ${block.slice(0, 40)}`);
  return Number(match[1]);
}

function close(actual, expected) {
  return Math.abs(actual - expected) < 1e-9;
}


function deterministicUuid(seed) {
  const bytes = createHash("sha256").update(seed).digest().subarray(0, 16);
  bytes[6] = (bytes[6] & 0x0f) | 0x50;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = bytes.toString("hex");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

// Trial land centers are top-view, +Y up. The bottom KiCad footprint uses
// (-x, -y); these independent pin positions guard the source pin map.
const u7PinPositions = [
  [0.3, 1.045], [-0.3, 1.045],
  [-1.045, 0.6], [-1.045, 0], [-1.045, -0.6],
  [-0.3, -1.045], [0.3, -1.045],
  [1.045, -0.6], [1.045, 0], [1.045, 0.6],
];
const u7PinNets = [
  "V3V3", "I2C_SCL", "GND", "I2C_SDA", "GND",
  "V3V3", undefined, "GND", "GND", "V3V3",
];
if (lps25hbPads.length !== u7PinPositions.length) {
  fail("LPS25HB source must define ten physical lands");
}
const expectedU7Pads = new Map();
for (const { pin, x, y, width, height } of lps25hbPads) {
  const position = u7PinPositions[pin - 1];
  const vertical = [1, 2, 6, 7].includes(pin);
  if (!Number.isInteger(pin) || !position ||
      expectedU7Pads.has(String(pin)) ||
      !close(x, position[0]) || !close(y, position[1]) ||
      !close(width, vertical ? 0.4 : 0.55) ||
      !close(height, vertical ? 0.55 : 0.4)) {
    fail(`LPS25HB source land ${pin} differs from the trial land pattern`);
  }
  expectedU7Pads.set(String(pin), {
    at: [-x, -y],
    size: [width, height],
    net: u7PinNets[pin - 1],
  });
}
const u7MaskMargin = 0.05;
const u7PasteAreaRatio = 0.8;

function coordinate(value) {
  return String(Number(value.toFixed(6)));
}

function u7PasteAperture(number, expected) {
  // Explicit paste rectangles do not depend on inherited KiCad margins.
  // Round each half-size to KiCad's 1 nm grid before computing the area.
  const scale = Math.sqrt(u7PasteAreaRatio);
  const halfWidth = Number((expected.size[0] * scale / 2).toFixed(6));
  const halfHeight = Number((expected.size[1] * scale / 2).toFixed(6));
  return {
    start: [expected.at[0] - halfWidth, expected.at[1] - halfHeight],
    end: [expected.at[0] + halfWidth, expected.at[1] + halfHeight],
    uuid: deterministicUuid(`U7 LPS25HBTR paste land ${number}: ST TN1198 80 percent area`),
  };
}

const fiducialPositions = [[122, 30], [118, 174], [78, 170]];


function normalizeBottomFootprintLayer(footprint, reference) {
  const layer = footprint.match(/\n(\s*)\(layer (?:"([^"]+)"|([^)]+))\)/);
  if (!layer) fail(`${reference} footprint has no placement layer`);
  const name = layer[2] ?? layer[3];
  if (name === "B.Cu") return footprint;
  if (name !== "F.Cu") fail(`unexpected ${reference} footprint layer ${name}`);
  // The pinned exporter can emit F.Cu for a footprint with bottom pads.
  return footprint.replace(layer[0], `\n${layer[1]}(layer B.Cu)`);
}

// Raytac MDBT50Q-1MV2 Rev L, section 2.5, and the 230606 Eagle package
// define 61 numbered rectangular surface lands. Do not add QIAA fanout.
function verifyU5Footprint(footprint) {
  footprint = normalizeBottomFootprintLayer(footprint, "U5");
  const pads = blocks(footprint, "(pad ");
  if (pads.length !== 61) fail(`expected 61 Raytac lands, found ${pads.length}`);

  const numbers = new Set();
  for (const pad of pads) {
    const header = pad.text.match(/^\(pad "(\d+)" smd rect/);
    if (!header) fail(`unexpected Raytac land ${pad.text.slice(0, 50)}`);
    const number = Number(header[1]);
    if (number < 1 || number > 61 || numbers.has(number)) {
      fail(`invalid or duplicate Raytac land ${number}`);
    }
    numbers.add(number);
    const vertical = (number >= 15 && number <= 33) || number >= 56;
    const [width, height] = numberPair(pad.text, "size");
    if (!close(width, vertical ? 0.6 : 0.4) ||
        !close(height, vertical ? 0.4 : 0.6)) {
      fail(`Raytac land ${number} has unexpected dimensions`);
    }
    if (!pad.text.includes("(layers B.Cu B.Paste B.Mask)")) {
      fail(`Raytac land ${number} is not on the bottom copper, paste, and mask`);
    }
    if ((number === 30 || number === 31) && /\(net /.test(pad.text)) {
      fail(`Raytac normal-voltage NC land ${number} has a net`);
    }
  }

  const placement = footprint.match(/\n\s*\(at ([^\s)]+) ([^\s)]+) ([^\s)]+)\)/);
  if (!placement || !close(Number(placement[1]), 120.25) ||
      !close(Number(placement[2]), 97) || !close(Number(placement[3]), 270)) {
    fail("Raytac footprint moved from its antenna-edge placement");
  }
  const [courtyard] = blocks(footprint, "(fp_rect");
  if (!courtyard ||
      !courtyard.text.includes("(layer B.CrtYd)") ||
      numberPair(courtyard.text, "start").some((n, i) => !close(n, [-5.25, -9.5][i])) ||
      numberPair(courtyard.text, "end").some((n, i) => !close(n, [5.25, 6][i]))) {
    fail("Raytac courtyard moved from the verified Eagle body placement");
  }
  const pad1 = pads.find((pad) => pad.text.startsWith('(pad "1" '));
  const pad1At = pad1?.text.match(/\(at ([^\s)]+) ([^\s)]+) 0\)/);
  if (!pad1At || !close(Number(pad1At[1]), 4.65) ||
      !close(Number(pad1At[2]), -5.5)) {
    fail("Raytac pad 1 moved relative to the Eagle body");
  }

  return { footprint, counts: { raytacLands: numbers.size } };
}

function padLayers(pad) {
  const expressions = blocks(pad, "(layers ");
  if (expressions.length !== 1) fail("pad must have one layer list");
  return {
    ...expressions[0],
    names: expressions[0].text.slice(8, -1).trim().split(/\s+/)
      .map((name) => name.replace(/^"|"$/g, "")),
  };
}

function verifyU7PadGeometry(footprint, includePadPaste = true) {
  const pads = blocks(footprint, "(pad ");
  if (pads.length !== expectedU7Pads.size) {
    fail(`expected ${expectedU7Pads.size} U7 pads, found ${pads.length}`);
  }

  const seen = new Set();
  for (const pad of pads) {
    const header = pad.text.match(
      /^\(pad "([^"]*)" ([^\s)]+) ([^\s)]+)/,
    );
    if (!header) fail(`unsupported U7 pad header ${pad.text.slice(0, 50)}`);
    const [, number, type, shape] = header;
    const expected = expectedU7Pads.get(number);
    if (!expected) fail(`unexpected U7 pad number ${number}`);
    if (seen.has(number)) fail(`duplicate U7 pad number ${number}`);
    if (type !== "smd" || shape !== "rect") {
      fail(`U7 pad ${number} is not a rectangular SMD pad`);
    }
    const layers = padLayers(pad.text).names;
    const expectedLayers = includePadPaste
      ? ["B.Cu", "B.Paste", "B.Mask"]
      : ["B.Cu", "B.Mask"];
    if (layers.length !== expectedLayers.length ||
        expectedLayers.some((layer) => !layers.includes(layer))) {
      fail(`U7 pad ${number} has unexpected layers ${layers.join(" ")}`);
    }
    const nets = blocks(pad.text, "(net ");
    if (expected.net === undefined) {
      if (nets.length !== 0) fail("U7 pin 7 INT_DRDY output must be left open");
      const functions = blocks(pad.text, "(pinfunction ");
      const types = blocks(pad.text, "(pintype ");
      if (functions.length > 1 ||
          (functions.length === 1 && functions[0].text !== '(pinfunction "INT_DRDY")') ||
          types.length > 1 ||
          (types.length === 1 && types[0].text !== '(pintype "output")') ||
          (!includePadPaste && (functions.length !== 1 || types.length !== 1))) {
        fail("U7 pin 7 must retain the INT_DRDY output function");
      }
    } else {
      const net = nets[0]?.text.match(/^\(net (?:\d+ )?"([^"\\]*)"\)$/)?.[1];
      if (nets.length !== 1 || net !== expected.net) {
        fail(`U7 pad ${number} must connect to ${expected.net}, got ${net ?? "no net"}`);
      }
    }

    const at = pad.text.match(
      /\(at ([^\s)]+) ([^\s)]+)(?: ([^\s)]+))?\)/,
    );
    if (!at) fail(`U7 pad ${number} has no position`);
    const actualAt = [Number(at[1]), Number(at[2])];
    const rotation = Number(at[3] ?? 0);
    if (
      !close(actualAt[0], expected.at[0]) ||
      !close(actualAt[1], expected.at[1]) ||
      !close(rotation, 0)
    ) {
      fail(
        `expected U7 pad ${number} at ${expected.at.join(" ")} with rotation 0, got ${actualAt.join(" ")} with rotation ${rotation}`,
      );
    }

    const actualSize = numberPair(pad.text, "size");
    if (
      !close(actualSize[0], expected.size[0]) ||
      !close(actualSize[1], expected.size[1])
    ) {
      fail(
        `expected U7 pad ${number} size ${expected.size.join(" ")}, got ${actualSize.join(" ")}`,
      );
    }
    seen.add(number);
  }

  return pads.map((pad) => pad.text);
}

function verifyU7Apertures(footprint) {
  if (/\(layer "?[FB]\.Mask"?\)/.test(footprint)) {
    fail("U7 must use separate pad mask openings, not mask graphics");
  }
  const pads = verifyU7PadGeometry(footprint, false);
  for (const pad of pads) {
    const margins = blocks(pad, "(solder_mask_margin ");
    if (margins.length !== 1 ||
        !close(numberValue(pad, "solder_mask_margin"), u7MaskMargin)) {
      fail("U7 pad mask margin must be 0.05 mm on each side");
    }
    if (/\(solder_paste_margin(?:_ratio)? /.test(pad)) {
      fail("U7 paste must use explicit aperture geometry, not pad margins");
    }
  }
  const lands = [...expectedU7Pads.values()];
  for (let first = 0; first < lands.length; first += 1) {
    for (let second = first + 1; second < lands.length; second += 1) {
      const a = lands[first];
      const b = lands[second];
      const gaps = a.at.map((position, axis) => Math.max(
        0,
        Math.abs(position - b.at[axis]) -
          (a.size[axis] + b.size[axis]) / 2 - 2 * u7MaskMargin,
      ));
      if (Math.hypot(...gaps) < 0.1 - 1e-9) {
        fail("U7 mask openings have less than 0.10 mm separation");
      }
    }
  }

  const paste = blocks(footprint, "(fp_").filter(({ text }) =>
    /\(layer "?[FB]\.Paste"?\)/.test(text),
  );
  if (paste.length !== expectedU7Pads.size) {
    fail(`expected ten U7 paste apertures, found ${paste.length}`);
  }
  for (const [number, expected] of expectedU7Pads) {
    const aperture = u7PasteAperture(number, expected);
    const matches = paste.filter(({ text }) =>
      text.includes(`(uuid "${aperture.uuid}")`),
    );
    if (matches.length !== 1) fail(`missing or duplicate U7 paste aperture ${number}`);
    const rectangle = matches[0].text;
    if (!rectangle.startsWith("(fp_rect") ||
        !rectangle.includes('(layer "B.Paste")') ||
        blocks(rectangle, "(layer ").length !== 1 ||
        !rectangle.includes("(fill yes)") ||
        !close(numberValue(rectangle, "width"), 0) ||
        !rectangle.includes("(type default)")) {
      fail(`U7 paste aperture ${number} is not a filled bottom rectangle`);
    }
    const start = numberPair(rectangle, "start");
    const end = numberPair(rectangle, "end");
    if (start.some((value, axis) => !close(value, aperture.start[axis])) ||
        end.some((value, axis) => !close(value, aperture.end[axis]))) {
      fail(`U7 paste aperture ${number} has unexpected bounds`);
    }
    const ratio = (end[0] - start[0]) * (end[1] - start[1]) /
      (expected.size[0] * expected.size[1]);
    // The 1 nm coordinate grid causes less than 0.0005 percentage-point
    // area error for these uniformly scaled rectangular apertures.
    if (Math.abs(ratio - u7PasteAreaRatio) > 0.000005) {
      fail(`U7 paste aperture ${number} does not have 80 percent land area`);
    }
  }
  return { maskApertures: pads.length, pasteApertures: paste.length };
}

function patchU7Footprint(footprint) {
  verifyU7PadGeometry(footprint);
  if (!footprint.includes('(property "Value" "LPS25HBTR"')) {
    fail("U7 is not the selected ST LPS25HBTR");
  }
  if (/\(layer "?[FB]\.(?:Mask|Paste)"?\)/.test(footprint) ||
      blocks(footprint, "(fp_").some(({ text }) =>
        /\(layer "?[FB]\.Cu"?\)/.test(text))) {
    fail("U7 source has conflicting mask, paste, or copper graphics");
  }
  footprint = normalizeBottomFootprintLayer(footprint, "U7");
  footprint = footprint.replace(
    /\s*\(solder_(?:mask_margin|paste_margin(?:_ratio)?) [^()]*\)/g,
    "",
  );
  for (const pad of blocks(footprint, "(pad ").toReversed()) {
    const layers = padLayers(pad.text);
    const indent = pad.text.slice(0, layers.start).match(/\n([ \t]*)$/)?.[1] ?? "\t\t";
    const isInterrupt = pad.text.startsWith('(pad "7" ');
    const functionText = isInterrupt && blocks(pad.text, "(pinfunction ").length === 0
      ? `\n${indent}(pinfunction "INT_DRDY")` : "";
    const typeText = isInterrupt && blocks(pad.text, "(pintype ").length === 0
      ? `\n${indent}(pintype "output")` : "";
    const patched = pad.text.slice(0, layers.start) +
      `(layers B.Cu B.Mask)\n${indent}(solder_mask_margin ${u7MaskMargin})` +
      functionText + typeText + pad.text.slice(layers.end);
    footprint = footprint.slice(0, pad.start) + patched + footprint.slice(pad.end);
  }

  if (!/^\(footprint(?=\s)/.test(footprint)) {
    fail("U7 block does not start with one footprint expression");
  }
  const footprintEnd = matchingParen(footprint, 0);
  if (/\S/.test(footprint.slice(footprintEnd))) {
    fail("U7 footprint has content after its terminal close");
  }
  const terminalClose = footprintEnd - 1;
  const terminalIndent = footprint.slice(0, terminalClose).match(/\n([ \t]*)$/)?.[1] ?? "";
  const insertionStart = terminalClose - terminalIndent.length;
  const separator = footprint[insertionStart - 1] === "\n" ? "" : "\n";
  const indent = `${terminalIndent}\t`;
  // ST TN1198: one aperture per land with 80 percent land area.
  const pasteRectangles = [...expectedU7Pads].map(([number, expected]) => {
    const aperture = u7PasteAperture(number, expected);
    return [
      `${indent}(fp_rect`,
      `${indent}\t(start ${aperture.start.map(coordinate).join(" ")})`,
      `${indent}\t(end ${aperture.end.map(coordinate).join(" ")})`,
      `${indent}\t(stroke (width 0) (type default))`,
      `${indent}\t(fill yes)`,
      `${indent}\t(layer "B.Paste")`,
      `${indent}\t(uuid "${aperture.uuid}")`,
      `${indent})`,
    ].join("\n");
  }).join("\n");
  const patched =
    footprint.slice(0, insertionStart) + separator + pasteRectangles +
    `\n${terminalIndent}` + footprint.slice(terminalClose);
  return { footprint: patched, ...verifyU7Apertures(patched) };
}

function patchFiducials(board) {
  const footprints = blocks(board, "(footprint").filter(({ text }) =>
    text.includes('"tscircuit:smtpad_circle_diameter1mm"'),
  );
  if (footprints.length !== fiducialPositions.length) {
    fail(`expected ${fiducialPositions.length} fiducials, got ${footprints.length}`);
  }
  for (const [x, y] of fiducialPositions) {
    const found = footprints.filter(({ text }) => {
      const at = text.match(/\(at ([^\s)]+) ([^\s)]+)(?: ([^\s)]+))?\)/);
      if (!at) fail("fiducial has no placement");
      return close(Number(at[1]), x) && close(Number(at[2]), y) &&
        (at[3] === undefined || close(Number(at[3]), 0));
    });
    if (found.length !== 1) fail(`expected one fiducial at ${x}, ${y}`);
    const [pad] = blocks(found[0].text, "(pad ");
    if (
      blocks(found[0].text, "(pad ").length !== 1 ||
      !pad.text.startsWith('(pad "1" smd circle') ||
      !pad.text.includes("(size 1 1)") ||
      !pad.text.includes("(solder_mask_margin 0.5)") ||
      pad.text.includes("(net ") ||
      !pad.text.includes("(layers B.Cu B.Paste B.Mask)")
    ) {
      fail(`unexpected fiducial land at ${x}, ${y}`);
    }
  }
  for (const footprint of footprints.toReversed()) {
    const updated = footprint.text.replace(
      "(layers B.Cu B.Paste B.Mask)",
      "(layers B.Cu B.Mask)",
    );
    board = board.slice(0, footprint.start) + updated + board.slice(footprint.end);
  }
  return board;
}

function uniqueFootprint(board, reference) {
  const property = `(property "Reference" "${reference}"`;
  const referenceStart = board.indexOf(property);
  if (referenceStart === -1) fail(`${reference} footprint not found`);
  if (board.indexOf(property, referenceStart + property.length) !== -1) {
    fail(`more than one ${reference} footprint found`);
  }

  const start = board.lastIndexOf("(footprint", referenceStart);
  if (start === -1) fail(`${reference} footprint start not found`);
  const end = matchingParen(board, start);
  if (end <= referenceStart) {
    fail(`${reference} reference is outside footprint`);
  }

  return { start, end, text: board.slice(start, end) };
}

// GCT USB4110 Rev B4 sheet 1 has sixteen SMT lands and two 0.65 mm
// locator holes. GND lands 5 and 16 have a shortened 1.00 mm length
// for standard copper-to-NPTH clearance. Retain all sixteen paste lands.
function verifyJ1Footprint(board) {
  const j1 = uniqueFootprint(board, "J1");
  if (!j1.text.includes('(property "Value" "USB4110-GF-A"')) {
    fail("J1 is not the selected GCT USB4110 connector");
  }
  const pads = blocks(j1.text, "(pad ");
  if (pads.length !== 18) fail(`expected 16 J1 lands and two locator holes, got ${pads.length}`);
  for (let index = 0; index < 16; index += 1) {
    if (
      !pads[index].text.startsWith(`(pad "${index + 1}" smd rect`) ||
      !pads[index].text.includes("(layers B.Cu B.Paste B.Mask)")
    ) {
      fail(`J1 land ${index + 1} lacks its copper, paste, or mask`);
    }
  }
  for (const number of [5, 16]) {
    if (!pads[number - 1].text.includes("(size 1 0.6)")) {
      fail(`J1 GND land ${number} lost its hole-clearance length`);
    }
  }
  for (const hole of pads.slice(16)) {
    if (!hole.text.startsWith('(pad "" np_thru_hole circle') ||
        !hole.text.includes("(drill 0.65)")) {
      fail("J1 locator is not a 0.65 mm non-plated hole");
    }
  }
}

function rectangleOverlapArea(a, b) {
  const width = Math.max(0, Math.min(a.x + a.width / 2, b.x + b.width / 2) -
    Math.max(a.x - a.width / 2, b.x - b.width / 2));
  const height = Math.max(0, Math.min(a.y + a.height / 2, b.y + b.height / 2) -
    Math.max(a.y - a.height / 2, b.y - b.height / 2));
  return width * height;
}

function verifyU7BodyRestrictions() {
  const body = { x: 0, y: 0, width: 2.6, height: 2.6 };
  let restrictedArea = 0;
  for (const [index, rectangle] of lps25hbBodyNoCopperRects.entries()) {
    const { x, y, width, height } = rectangle;
    if (![x, y, width, height].every(Number.isFinite) ||
        width <= 0 || height <= 0 ||
        Math.abs(x) + width / 2 > body.width / 2 + 1e-9 ||
        Math.abs(y) + height / 2 > body.height / 2 + 1e-9) {
      fail(`U7 body restriction ${index + 1} exceeds the maximum body`);
    }
    if (lps25hbPads.some((pad) => rectangleOverlapArea(rectangle, pad) > 1e-9)) {
      fail(`U7 body restriction ${index + 1} blocks a pad-covered exit`);
    }
    if (lps25hbBodyNoCopperRects.slice(0, index).some(
      (other) => rectangleOverlapArea(rectangle, other) > 1e-9,
    )) {
      fail(`U7 body restriction ${index + 1} overlaps another restriction`);
    }
    restrictedArea += width * height;
  }
  const padCoveredArea = lps25hbPads.reduce(
    (area, pad) => area + rectangleOverlapArea(body, pad), 0,
  );
  if (!close(restrictedArea, body.width * body.height - padCoveredArea)) {
    fail("U7 track restrictions do not cover the body between pad exits");
  }
}

// Block bottom fill and vias under the full 2.6 mm maximum body. Segmented
// bottom track restrictions permit only the pad-covered outward exits.
function addRuleAreas(board) {
  verifyU7BodyRestrictions();
  const allLayers = '"F.Cu" "In1.Cu" "In2.Cu" "B.Cu"';
  const u7 = uniqueFootprint(board, "U7").text.match(
    /\n\s*\(at ([^\s)]+) ([^\s)]+)(?: ([^\s)]+))?\)/,
  );
  if (!u7 || !close(Number(u7[1]), 72.785) ||
      Math.abs(Number(u7[2]) - 135.576235) > 0.000001 ||
      !close(Number(u7[3] ?? 0), 0)) {
    fail("U7 body moved from its copper-restriction datum");
  }
  const centerX = Number(u7[1]);
  const centerY = Number(u7[2]);
  const bodyAreas = lps25hbBodyNoCopperRects.map(({ x, y, width, height }, index) => {
    const start = [centerX - x - width / 2, centerY - y - height / 2]
      .map(coordinate).join(" ");
    const end = [centerX - x + width / 2, centerY - y + height / 2]
      .map(coordinate).join(" ");
    return [`ST U7 body no copper ${index + 1}`, '"B.Cu"',
      start, end, "not_allowed", "not_allowed"];
  });
  const areas = [
    ["Raytac U5 antenna - no host copper", allLayers,
      "125.95 90.75", "132.4 103.25", "not_allowed", "not_allowed"],
    ["Raytac U5 feed - no host copper", '"B.Cu"',
      "124.75 97.7", "125.95 99.3", "not_allowed", "not_allowed"],
    ["Display FPC slot - copper edge clearance", allLayers,
      "91.615 85.63", "107.465 89.845", "not_allowed", "not_allowed"],
    ["ST U7 body - no fill or vias", '"B.Cu"',
      `${centerX - 1.3} ${centerY - 1.3}`,
      `${centerX + 1.3} ${centerY + 1.3}`, "allowed", "not_allowed"],
    ...bodyAreas,
    ...fiducialPositions.map(([x, y]) => [
      `Fiducial ${x} ${y} - bare copper clearance`, '"B.Cu"',
      `${x - 1.3} ${y - 1.3}`, `${x + 1.3} ${y + 1.3}`,
      "not_allowed", "not_allowed",
    ]),
  ];
  const zones = areas.map(([name, layers, start, end, tracks, copperpour]) => {
    const [x1, y1] = start.split(" ");
    const [x2, y2] = end.split(" ");
    if (board.includes(`(name "${name}")`)) {
      fail(`duplicate ${name} rule area`);
    }
    return `  (zone
    (layers ${layers})
    (uuid "${deterministicUuid(name)}")
    (name "${name}")
    (hatch edge 0.5)
    (connect_pads (clearance 0))
    (min_thickness 0.25)
    (keepout
      (tracks ${tracks})
      (vias not_allowed)
      (pads allowed)
      (copperpour ${copperpour})
      (footprints allowed)
    )
    (fill (thermal_gap 0.5) (thermal_bridge_width 0.5))
    (polygon (pts
      (xy ${x1} ${y1}) (xy ${x2} ${y1})
      (xy ${x2} ${y2}) (xy ${x1} ${y2})
    ))
  )`;
  });
  const rootClose = /\n\)\s*$/.exec(board);
  if (!rootClose) fail("KiCad board has no root close");
  return board.slice(0, rootClose.index) +
    `\n${zones.join("\n")}` + board.slice(rootClose.index);
}

// Dense generated component legends belong on fabrication layers.
// Board-level polarity and rail labels remain on the printed silk.
function moveComponentLegendsToFab(board) {
  for (const footprint of blocks(board, "(footprint").toReversed()) {
    let text = footprint.text.replace(
      /\(layer ("?)([FB])\.SilkS\1\)/g,
      '(layer "$2.Fab")',
    );
    const layer = text.match(/\n\s*\(layer "?([FB])\.Cu"?\)/)?.[1];
    if (layer === "B") {
      for (const reference of blocks(text, '(property "Reference"').toReversed()) {
        let field = reference.text;
        if (!/\(justify [^)]*\bmirror\b/.test(field)) {
          if (/\(justify /.test(field)) {
            field = field.replace(/\(justify ([^)]*)\)/, "(justify $1 mirror)");
          } else {
            const [effects] = blocks(field, "(effects");
            if (!effects) fail("bottom reference has no effects");
            field = field.slice(0, effects.end - 1) +
              "(justify mirror)" + field.slice(effects.end - 1);
          }
        }
        text = text.slice(0, reference.start) + field + text.slice(reference.end);
      }
    }
    board = board.slice(0, footprint.start) + text + board.slice(footprint.end);
  }
  return board;
}

function patchBoard(board) {
  if (blocks(board, "(via ").length !== 0) {
    fail("unrouted export contains vias");
  }
  if (blocks(board, "(segment ").length !== 0 ||
      blocks(board, "(arc ").length !== 0) {
    fail("unrouted export contains copper routes");
  }
  const u5 = uniqueFootprint(board, "U5");
  const u5Result = verifyU5Footprint(u5.text);
  let patchedBoard =
    board.slice(0, u5.start) + u5Result.footprint + board.slice(u5.end);

  const u7 = uniqueFootprint(patchedBoard, "U7");
  const u7Result = patchU7Footprint(u7.text);
  patchedBoard =
    patchedBoard.slice(0, u7.start) +
    u7Result.footprint +
    patchedBoard.slice(u7.end);
  patchedBoard = patchFiducials(patchedBoard);
  verifyJ1Footprint(patchedBoard);
  patchedBoard = addRuleAreas(patchedBoard);
  patchedBoard = moveComponentLegendsToFab(patchedBoard);
  return {
    board: patchedBoard,
    counts: {
      ...u5Result.counts,
      lps25hbMaskApertures: u7Result.maskApertures,
      lps25hbPasteApertures: u7Result.pasteApertures,
      raytacRuleAreas: 2,
      slotRuleAreas: 1,
      fiducialPasteApertures: 0,
      j1PasteApertures: 16,
      j1LocatorHoles: 2,
      fiducialRuleAreas: fiducialPositions.length,
      sensorBodyRuleAreas: 1 + lps25hbBodyNoCopperRects.length,
      vias: 0,
      fabricationReady: false,
    },
  };
}

async function exportRawBoard() {
  await new Promise((resolve, reject) => {
    const child = spawn(
      "pnpm",
      [
        "exec",
        "tsci",
        "export",
        "src/index.circuit.tsx",
        "-f",
        "kicad_pcb",
        "-o",
        rawOutput,
      ],
      { cwd: root, stdio: "inherit" },
    );
    child.once("error", reject);
    child.once("exit", (code, signal) => {
      if (code === 0) resolve();
      else reject(new Error(`tsci export failed (${signal ?? code})`));
    });
  });
}

await mkdir(path.dirname(output), { recursive: true });
try {
  await exportRawBoard();
  const result = patchBoard(await readFile(rawOutput, "utf8"));
  await writeFile(rawOutput, result.board);
  await rename(rawOutput, output);
  console.log(`Verified Raytac U5 and ST LPS25HB U7 lands and apertures in ${path.relative(root, output)}`);
  console.log(JSON.stringify(result.counts));
  console.warn("UNROUTED: source export has no vias or copper routes; it is not fabrication-ready");
} finally {
  await rm(rawOutput, { force: true });
}
