// Architectural document & stamp seal icon for MY Tenancy Stamp & Deposit.
import { deflateSync, crc32 } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';

function number(n) {
  const b = Buffer.alloc(4);
  b.writeUInt32BE(n);
  return b;
}

function chunk(type, data) {
  const input = Buffer.concat([Buffer.from(type), data]);
  return Buffer.concat([number(data.length), input, number(crc32(input))]);
}

mkdirSync('icons', { recursive: true });

for (const n of [180, 192, 512]) {
  const data = Buffer.alloc((n * 3 + 1) * n);
  const bg = 0x2f5746;
  const ink = 0xf5f3ec;
  const accent = 0xd6cfc0;

  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      const nx = (x + 0.5) / n;
      const ny = (y + 0.5) / n;
      let color = bg;

      // Clean rounded-corner document silhouette
      const inDoc = nx >= 0.24 && nx <= 0.72 && ny >= 0.16 && ny <= 0.84;
      const foldCut = nx > 0.58 && ny < 0.30 && (nx - 0.58) + (0.30 - ny) > 0.14;
      const borderWidth = 0.045;
      const onOuterBorder = inDoc && !foldCut && (
        nx < 0.24 + borderWidth || nx > 0.72 - borderWidth ||
        ny < 0.16 + borderWidth || ny > 0.84 - borderWidth ||
        (nx > 0.58 - borderWidth && ny < 0.30 + borderWidth && (nx - 0.58) + (0.30 - ny) > 0.14 - borderWidth * 1.4)
      );

      // Horizontal contract text lines
      const line1 = nx >= 0.33 && nx <= 0.55 && Math.abs(ny - 0.36) < 0.022;
      const line2 = nx >= 0.33 && nx <= 0.63 && Math.abs(ny - 0.46) < 0.022;
      const line3 = nx >= 0.33 && nx <= 0.50 && Math.abs(ny - 0.56) < 0.022;

      // Circular stamp seal at bottom-right of document
      const sx = nx - 0.64;
      const sy = ny - 0.68;
      const sr = Math.hypot(sx, sy);
      const onSealRing = sr >= 0.115 && sr <= 0.155;
      const inSealClear = sr < 0.115;
      const inSealCenter = sr <= 0.055;

      if (onSealRing || inSealCenter) {
        color = ink;
      } else if (inSealClear) {
        color = bg;
      } else if (onOuterBorder || line1 || line2) {
        color = ink;
      } else if (line3) {
        color = accent;
      }

      data.writeUIntBE(color, y * (n * 3 + 1) + 1 + x * 3, 3);
    }
  }

  const png = Buffer.concat([
    Buffer.from('89504e470d0a1a0a', 'hex'),
    chunk('IHDR', Buffer.concat([number(n), number(n), Buffer.from([8, 2, 0, 0, 0])])),
    chunk('IDAT', deflateSync(data)),
    chunk('IEND', Buffer.alloc(0))
  ]);
  writeFileSync('icons/app-' + n + '.png', png);
}
