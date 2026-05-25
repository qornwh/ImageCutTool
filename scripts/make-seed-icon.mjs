// Generates a 1024x1024 line-art icon for ImageCut on a transparent background:
// a photo frame (rounded rect) with a sun and mountain inside, and a pair of
// scissors crossing over it. All strokes in a single gray.
// Used as the seed for `tauri icon` to generate every required format.
import { writeFileSync } from 'node:fs';
import { deflateSync } from 'node:zlib';

const W = 1024, H = 1024;
const px = Buffer.alloc(W * H * 4); // RGBA, fully transparent by default

// ---------- Pixel ops with alpha blending ----------
function setPx(x, y, r, g, b, a = 255) {
  x = Math.floor(x); y = Math.floor(y);
  if (x < 0 || x >= W || y < 0 || y >= H) return;
  const i = (y * W + x) * 4;
  if (a >= 255) { px[i]=r; px[i+1]=g; px[i+2]=b; px[i+3]=255; return; }
  if (a <= 0) return;
  // Source-over alpha composite onto current pixel
  const da = px[i+3] / 255, sa = a / 255;
  const outA = sa + da * (1 - sa);
  if (outA <= 0) return;
  px[i]   = Math.round((r * sa + px[i]   * da * (1 - sa)) / outA);
  px[i+1] = Math.round((g * sa + px[i+1] * da * (1 - sa)) / outA);
  px[i+2] = Math.round((b * sa + px[i+2] * da * (1 - sa)) / outA);
  px[i+3] = Math.round(outA * 255);
}

function fillCircle(cx, cy, radius, r, g, b, a = 255) {
  const minX = Math.floor(cx - radius - 1), maxX = Math.ceil(cx + radius + 1);
  const minY = Math.floor(cy - radius - 1), maxY = Math.ceil(cy + radius + 1);
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const d = Math.hypot(x - cx, y - cy);
    if (d <= radius)         setPx(x, y, r, g, b, a);
    else if (d <= radius + 1) setPx(x, y, r, g, b, Math.round((radius + 1 - d) * a));
  }
}

function fillThickLine(x1, y1, x2, y2, thickness, r, g, b, a = 255) {
  const dx = x2 - x1, dy = y2 - y1;
  const steps = Math.max(1, Math.ceil(Math.hypot(dx, dy)));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    fillCircle(x1 + dx * t, y1 + dy * t, thickness / 2, r, g, b, a);
  }
}

function strokeArc(cx, cy, radius, thickness, startAng, endAng, r, g, b, a = 255) {
  const outer = radius + thickness / 2;
  const inner = radius - thickness / 2;
  // Normalize
  let sa = startAng, ea = endAng;
  while (ea < sa) ea += 2 * Math.PI;
  const minX = Math.floor(cx - outer - 1), maxX = Math.ceil(cx + outer + 1);
  const minY = Math.floor(cy - outer - 1), maxY = Math.ceil(cy + outer + 1);
  for (let y = minY; y <= maxY; y++) for (let x = minX; x <= maxX; x++) {
    const d = Math.hypot(x - cx, y - cy);
    if (d > outer + 1 || d < inner - 1) continue;
    let ang = Math.atan2(y - cy, x - cx);
    // Bring ang into [sa, sa + 2π]
    while (ang < sa) ang += 2 * Math.PI;
    if (ang > ea) continue;
    if (d <= outer && d >= inner) setPx(x, y, r, g, b, a);
    else {
      const edge = Math.min(outer + 1 - d, d - (inner - 1));
      if (edge > 0) setPx(x, y, r, g, b, Math.round(Math.min(1, edge) * a));
    }
  }
}

function strokeCircle(cx, cy, radius, thickness, r, g, b, a = 255) {
  strokeArc(cx, cy, radius, thickness, 0, 2 * Math.PI, r, g, b, a);
}

function strokeRoundedRect(x, y, w, h, radius, t, r, g, b, a = 255) {
  // Edges (avoiding the corner caps)
  fillThickLine(x + radius, y,         x + w - radius, y,         t, r, g, b, a); // top
  fillThickLine(x + radius, y + h,     x + w - radius, y + h,     t, r, g, b, a); // bottom
  fillThickLine(x,          y + radius, x,             y + h - radius, t, r, g, b, a); // left
  fillThickLine(x + w,      y + radius, x + w,         y + h - radius, t, r, g, b, a); // right
  // Corner arcs
  strokeArc(x + radius,     y + radius,     radius, t, Math.PI,        1.5 * Math.PI, r, g, b, a); // TL
  strokeArc(x + w - radius, y + radius,     radius, t, 1.5 * Math.PI,  2.0 * Math.PI, r, g, b, a); // TR
  strokeArc(x + w - radius, y + h - radius, radius, t, 0,              0.5 * Math.PI, r, g, b, a); // BR
  strokeArc(x + radius,     y + h - radius, radius, t, 0.5 * Math.PI,  1.0 * Math.PI, r, g, b, a); // BL
}

// ---------- Composition ----------
const GR = [80, 84, 96];   // primary gray for outlines
const T  = 22;             // main stroke thickness
const T2 = 18;             // inner detail stroke thickness

// Reusable scissors drawer. baseAng = direction blades point toward; openAng
// wide enough that the two rings are visibly separate.
function drawScissors(pvX, pvY, baseAng, opts = {}) {
  const openAng  = (opts.openAng  ?? 24) * Math.PI / 180;
  const bladeLen = opts.bladeLen ?? 260;
  const handleLen= opts.handleLen?? 230;
  const ringR    = opts.ringR    ?? 72;
  const tBlade   = opts.tBlade   ?? T;
  const tRing    = opts.tRing    ?? T2;
  // X-cross: blade A is colinear with handle B (both 180° apart through pivot)
  const angBladeA  = baseAng - openAng;
  const angBladeB  = baseAng + openAng;
  const angHandleA = baseAng + Math.PI + openAng; // opposite of bladeA
  const angHandleB = baseAng + Math.PI - openAng; // opposite of bladeB
  const tipA  = [pvX + bladeLen  * Math.cos(angBladeA),  pvY + bladeLen  * Math.sin(angBladeA)];
  const tipB  = [pvX + bladeLen  * Math.cos(angBladeB),  pvY + bladeLen  * Math.sin(angBladeB)];
  const ringA = [pvX + handleLen * Math.cos(angHandleA), pvY + handleLen * Math.sin(angHandleA)];
  const ringB = [pvX + handleLen * Math.cos(angHandleB), pvY + handleLen * Math.sin(angHandleB)];
  // Blades (pivot to tips)
  fillThickLine(pvX, pvY, tipA[0], tipA[1], tBlade, ...GR);
  fillThickLine(pvX, pvY, tipB[0], tipB[1], tBlade, ...GR);
  // Handle bars stop at the outer edge of each ring so the bar doesn't poke
  // through the ring's inside.
  const barAend = [pvX + (handleLen - ringR) * Math.cos(angHandleA), pvY + (handleLen - ringR) * Math.sin(angHandleA)];
  const barBend = [pvX + (handleLen - ringR) * Math.cos(angHandleB), pvY + (handleLen - ringR) * Math.sin(angHandleB)];
  fillThickLine(pvX, pvY, barAend[0], barAend[1], tBlade, ...GR);
  fillThickLine(pvX, pvY, barBend[0], barBend[1], tBlade, ...GR);
  // Rings + pivot dot
  strokeCircle(ringA[0], ringA[1], ringR, tRing, ...GR);
  strokeCircle(ringB[0], ringB[1], ringR, tRing, ...GR);
  fillCircle(pvX, pvY, 13, ...GR);
}

// 1. Photo frame
const fx = 140, fy = 250, fw = 600, fh = 500, fr = 60;
strokeRoundedRect(fx, fy, fw, fh, fr, T, ...GR);

// 2. Small mountain in the lower-right corner — single triangle outline, the
//    only "this is an image" hint inside the frame. Placed away from where
//    the scissors live.
fillThickLine(fx + 380, fy + 460, fx + 480, fy + 330, T2, ...GR);
fillThickLine(fx + 480, fy + 330, fx + 580, fy + 460, T2, ...GR);

// 3. Scissors over the frame, pivot at the visual center, blades up-right,
//    handles down-left. Tips and rings all sit clearly inside the frame.
drawScissors(440, 490, -25 * Math.PI / 180, {
  openAng: 26, bladeLen: 240, handleLen: 215, ringR: 70,
});

// ---------- Write PNG ----------
const raw = Buffer.alloc(H * (1 + W * 4));
for (let y = 0; y < H; y++) {
  raw[y * (1 + W * 4)] = 0;
  px.copy(raw, y * (1 + W * 4) + 1, y * W * 4, (y + 1) * W * 4);
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}
function crc32(buf) {
  const table = [];
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    table[n] = c >>> 0;
  }
  let crc = 0xffffffff;
  for (const b of buf) crc = table[(crc ^ b) & 0xff] ^ (crc >>> 8);
  return (crc ^ 0xffffffff) >>> 0;
}
const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(W, 0); ihdr.writeUInt32BE(H, 4);
ihdr[8]=8; ihdr[9]=6; ihdr[10]=0; ihdr[11]=0; ihdr[12]=0;
const idat = deflateSync(raw);
const png = Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', idat), chunk('IEND', Buffer.alloc(0))]);
const out = process.argv[2] || 'app-icon.png';
writeFileSync(out, png);
console.log(`wrote ${out} (${png.length.toLocaleString()} bytes)`);
