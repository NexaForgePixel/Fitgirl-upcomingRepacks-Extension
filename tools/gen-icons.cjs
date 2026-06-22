/**
 * Generates the extension icons (icons/icon16.png, icon48.png, icon128.png)
 * with zero dependencies: a red rounded square with a white "play" triangle.
 *
 * Run:  node tools/gen-icons.cjs
 */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const OUT = path.join(__dirname, '..', 'icons');

const CRC_TABLE = (() => {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
})();

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}

function chunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(Buffer.concat([typeBuf, data])), 0);
  return Buffer.concat([len, typeBuf, data, crc]);
}

function encodePng(size, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // colour type RGBA
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0; // filter: none
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, y * stride + stride);
  }
  const idat = zlib.deflateSync(raw, { level: 9 });
  return Buffer.concat([
    sig,
    chunk('IHDR', ihdr),
    chunk('IDAT', idat),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

function makeIcon(size) {
  const rgba = Buffer.alloc(size * size * 4);
  const radius = size * 0.2;
  const bg = [229, 9, 20]; // YouTube-ish red
  const fg = [255, 255, 255];

  const x0 = size * 0.4;
  const x1 = size * 0.66;
  const yTop = size * 0.34;
  const yBot = size * 0.66;
  const cy = size * 0.5;
  const slopeTop = (cy - yTop) / (x1 - x0);
  const slopeBot = (cy - yBot) / (x1 - x0);

  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const i = (y * size + x) * 4;
      const px = x + 0.5;
      const py = y + 0.5;

      // rounded corners -> transparent outside the radius
      let outside = false;
      for (const ccx of [radius, size - radius]) {
        for (const ccy of [radius, size - radius]) {
          const inRegion =
            (ccx === radius ? px < radius : px > size - radius) &&
            (ccy === radius ? py < radius : py > size - radius);
          if (inRegion && Math.hypot(px - ccx, py - ccy) > radius) outside = true;
        }
      }
      if (outside) {
        rgba[i + 3] = 0;
        continue;
      }

      let col = bg;
      if (px >= x0 && px <= x1) {
        const yT = yTop + slopeTop * (px - x0);
        const yB = yBot + slopeBot * (px - x0);
        if (py >= yT && py <= yB) col = fg;
      }
      rgba[i] = col[0];
      rgba[i + 1] = col[1];
      rgba[i + 2] = col[2];
      rgba[i + 3] = 255;
    }
  }
  return encodePng(size, rgba);
}

fs.mkdirSync(OUT, { recursive: true });
for (const size of [16, 48, 128]) {
  fs.writeFileSync(path.join(OUT, `icon${size}.png`), makeIcon(size));
  console.log('wrote icons/icon' + size + '.png');
}
