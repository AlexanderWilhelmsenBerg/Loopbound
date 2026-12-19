import { mkdirSync, writeFileSync } from "node:fs";
import { crc32, deflateSync } from "node:zlib";
import { WIDTH, HEIGHT } from "../src/jrpg/scenery.ts";
import { drawMap } from "../src/jrpg/maps/draw.ts";

// One lossless RGB image keeps a field and its animation data in lockstep.
// Row filter 0, 8-bit RGB, no interlacing. All encoding runs in Node.
function chunk(type: string, data: Buffer) {
  const body = Buffer.concat([Buffer.from(type), data]);
  const out = Buffer.alloc(12 + data.length);
  out.writeUInt32BE(data.length);
  body.copy(out, 4);
  out.writeUInt32BE(crc32(body), out.length - 4);
  return out;
}
export function generateMaps(directory: URL) {
  mkdirSync(directory, { recursive: true });
  const header = Buffer.alloc(13);
  header.writeUInt32BE(WIDTH);
  header.writeUInt32BE(HEIGHT * 2, 4);
  header[8] = 8;
  header[9] = 2;
  const stride = WIDTH * 3 + 1;
  for (const zone of ["hollow", "watch", "ruins"] as const) {
    const { color, material } = drawMap(zone);
    const rows = Buffer.alloc(2 * HEIGHT * stride);
    for (let y = 0, i = 0; y < HEIGHT; y++)
      for (let x = 0; x < WIDTH; x++, i++) {
        const j = y * stride + 1 + x * 3;
        rows[j] = color[i] >> 16;
        rows[j + 1] = color[i] >> 8;
        rows[j + 2] = color[i];
        rows[j + HEIGHT * stride] = material[i];
      }
    writeFileSync(
      new URL(zone + ".png", directory),
      Buffer.concat([
        Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
        chunk("IHDR", header),
        chunk("IDAT", deflateSync(rows, { level: 4 })),
        chunk("IEND", Buffer.alloc(0)),
      ]),
    );
  }
}
