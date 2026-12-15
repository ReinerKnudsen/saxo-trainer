// Erzeugt die PNG-Icons (192, 512, 180 px) ohne Abhängigkeiten, nur mit node:zlib.
// Motiv wie static/icon.svg: dunkler Grund, Notenkopf mit Hals in Blau.
// Aufruf: node scripts/make-icons.mjs  (Ergebnis liegt eingecheckt in static/)
import { deflateSync } from 'node:zlib';
import { writeFileSync } from 'node:fs';

const BG = [0x10, 0x18, 0x27];
const FG = [0x8f, 0xb6, 0xf4];

const crcTable = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buf) {
  let c = 0xffffffff;
  for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

/** Koordinaten in 0..1; 4x4 Supersampling für glatte Kanten. */
function inShape(x, y) {
  // Notenkopf: gedrehte Ellipse
  const cx = 0.42, cy = 0.68, a = 0.17, b = 0.12, ang = -0.35;
  const dx = x - cx, dy = y - cy;
  const u = dx * Math.cos(ang) + dy * Math.sin(ang);
  const v = -dx * Math.sin(ang) + dy * Math.cos(ang);
  if ((u / a) ** 2 + (v / b) ** 2 <= 1) return true;
  // Hals rechts am Kopf
  return x >= 0.56 && x <= 0.62 && y >= 0.2 && y <= 0.68;
}

function png(size) {
  const raw = Buffer.alloc((size * 3 + 1) * size);
  const S = 4;
  for (let py = 0; py < size; py++) {
    raw[py * (size * 3 + 1)] = 0;
    for (let px = 0; px < size; px++) {
      let hit = 0;
      for (let sy = 0; sy < S; sy++)
        for (let sx = 0; sx < S; sx++)
          if (inShape((px + (sx + 0.5) / S) / size, (py + (sy + 0.5) / S) / size)) hit++;
      const t = hit / (S * S);
      for (let c = 0; c < 3; c++)
        raw[py * (size * 3 + 1) + 1 + px * 3 + c] = Math.round(BG[c] + (FG[c] - BG[c]) * t);
    }
  }
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 2;
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', ihdr),
    chunk('IDAT', deflateSync(raw)),
    chunk('IEND', Buffer.alloc(0))
  ]);
}

writeFileSync('static/icon-192.png', png(192));
writeFileSync('static/icon-512.png', png(512));
writeFileSync('static/apple-touch-icon.png', png(180));
