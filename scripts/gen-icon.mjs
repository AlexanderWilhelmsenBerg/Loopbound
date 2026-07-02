#!/usr/bin/env node
// Generates src-tauri/app-icon.png (1024x1024): a pixel-art rendition of the
// amulet, scaled up. Minimal dependency-free PNG encoder (RGBA + zlib).
// Run `npm run icon:gen`, then `npm run desktop:icons` to produce the full
// Tauri icon set (.ico/.icns/pngs).
import { deflateSync } from "node:zlib";
import { writeFileSync, mkdirSync } from "node:fs";

const ART = [
  "................",
  ".....CCCCCC.....",
  "....C......C....",
  "....C......C....",
  "...GGGGGGGGGG...",
  "..GGSSSSSSSSGG..",
  ".GGSSAAAAAASSGG.",
  ".GSSAAAWWAAASSG.",
  ".GSSAAWWWWAASSG.",
  ".GSSAAAWWAAASSG.",
  ".GGSSAAAAAASSGG.",
  "..GGSSSSSSSSGG..",
  "...GGGGGGGGGG...",
  "....GGGGGGGG....",
  "................",
  "................",
];

const PALETTE = {
  ".": [20, 18, 31, 255], // bg
  C: [138, 122, 69, 255], // cord
  G: [201, 168, 76, 255], // gold setting
  S: [90, 80, 120, 255], // stone rim
  A: [58, 50, 82, 255], // stone
  W: [232, 227, 244, 255], // glint
};

const SIZE = 1024;
const SCALE = SIZE / ART.length;

const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1));
for (let y = 0; y < SIZE; y++) {
  const rowStart = y * (SIZE * 4 + 1);
  raw[rowStart] = 0; // filter: none
  for (let x = 0; x < SIZE; x++) {
    const ch = ART[Math.floor(y / SCALE)][Math.floor(x / SCALE)];
    const [r, g, b, a] = PALETTE[ch] ?? PALETTE["."];
    const i = rowStart + 1 + x * 4;
    raw[i] = r; raw[i + 1] = g; raw[i + 2] = b; raw[i + 3] = a;
  }
}

const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
const crc32 = (buf) => {
  let c = 0xffffffff;
  for (const byte of buf) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
};

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, "ascii"), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([len, body, crc]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0);
ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk("IHDR", ihdr),
  chunk("IDAT", deflateSync(raw, { level: 9 })),
  chunk("IEND", Buffer.alloc(0)),
]);

mkdirSync("src-tauri", { recursive: true });
writeFileSync("src-tauri/app-icon.png", png);
console.log(`✓ wrote src-tauri/app-icon.png (${SIZE}x${SIZE}, ${png.length} bytes)`);
