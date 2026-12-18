import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c ^= buf[i];
    for (let k = 0; k < 8; k++) {
      c = (c >>> 1) ^ (c & 1 ? 0xedb88320 : 0);
    }
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(type, data) {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  const combined = Buffer.concat([typeBuf, data]);
  crcBuf.writeUInt32BE(crc32(combined), 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

function renderPianoIconPng(size) {
  const raw = Buffer.alloc((size * 4 + 1) * size);
  const cornerR = size * 0.21;

  for (let y = 0; y < size; y++) {
    const rowStart = y * (size * 4 + 1);
    raw[rowStart] = 0;
    for (let x = 0; x < size; x++) {
      const idx = rowStart + 1 + x * 4;
      // Rounded square mask
      let dx = 0;
      let dy = 0;
      if (x < cornerR) dx = cornerR - x;
      else if (x > size - 1 - cornerR) dx = x - (size - 1 - cornerR);
      if (y < cornerR) dy = cornerR - y;
      else if (y > size - 1 - cornerR) dy = y - (size - 1 - cornerR);

      if (dx * dx + dy * dy > cornerR * cornerR) {
        raw[idx] = 0;
        raw[idx + 1] = 0;
        raw[idx + 2] = 0;
        raw[idx + 3] = 0;
        continue;
      }

      // Background teal gradient (#0f766e -> #115e59)
      const t = (x + y) / (2 * size);
      let r = Math.round(15 + (17 - 15) * t);
      let g = Math.round(118 + (94 - 118) * t);
      let b = Math.round(110 + (89 - 110) * t);

      const nx = x / size;
      const ny = y / size;

      // White piano bed
      if (nx >= 0.15 && nx <= 0.85 && ny >= 0.25 && ny <= 0.75) {
        r = 248;
        g = 250;
        b = 252;
        if (ny <= 0.33) {
          r = 15;
          g = 23;
          b = 42;
        } else {
          // Dividers between 4 white keys
          const keyStep = (0.85 - 0.15) / 4;
          for (let k = 1; k < 4; k++) {
            const lx = 0.15 + k * keyStep;
            if (Math.abs(nx - lx) < 0.006) {
              r = 203;
              g = 213;
              b = 225;
            }
          }
          // 3 black keys
          const blackCenters = [0.325, 0.5, 0.675];
          if (ny >= 0.33 && ny <= 0.57) {
            for (const bc of blackCenters) {
              if (Math.abs(nx - bc) < 0.055) {
                r = 30;
                g = 41;
                b = 59;
              }
            }
          }
          // Colored chord tone dots at bottom of white keys
          const dots = [
            { cx: 0.2375, cy: 0.66, color: [29, 78, 216] },
            { cx: 0.4125, cy: 0.66, color: [13, 148, 136] },
            { cx: 0.5875, cy: 0.66, color: [100, 116, 139] },
            { cx: 0.7625, cy: 0.66, color: [124, 58, 237] },
          ];
          for (const dot of dots) {
            const dist = Math.hypot(nx - dot.cx, ny - dot.cy);
            if (dist < 0.036) {
              [r, g, b] = dot.color;
            }
          }
        }
      }

      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0);
  ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // RGBA
  ihdr[10] = 0;
  ihdr[11] = 0;
  ihdr[12] = 0;

  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', idat),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);
}

const publicDir = path.resolve('public');
fs.mkdirSync(publicDir, { recursive: true });
fs.writeFileSync(path.join(publicDir, 'pwa-192x192.png'), renderPianoIconPng(192));
fs.writeFileSync(path.join(publicDir, 'pwa-512x512.png'), renderPianoIconPng(512));
fs.writeFileSync(path.join(publicDir, 'apple-touch-icon.png'), renderPianoIconPng(180));
console.log('Generated PNG icons successfully.');
