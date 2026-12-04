import QRCode from 'qrcode';
import type { QrMatrix } from './suite-data';

/**
 * A real, scannable QR code as one SVG path, built on the server so the page ships no image for it. Neighbouring dark
 * modules in a row merge into one rectangle, which keeps the path short.
 */
export function qrMatrix(text: string): QrMatrix {
  const { modules } = QRCode.create(text, { errorCorrectionLevel: 'M' });
  const { size, data } = modules;
  let path = '';
  for (let y = 0; y < size; y++) {
    let x = 0;
    while (x < size) {
      if (!data[y * size + x]) {
        x++;
        continue;
      }
      let run = 1;
      while (x + run < size && data[y * size + x + run]) run++;
      path += `M${x} ${y}h${run}v1h-${run}z`;
      x += run;
    }
  }
  return { size, path };
}
