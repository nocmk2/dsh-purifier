/**
 * Zero-dependency lossless PNG encoder from bottom-up WebGL RGBA buffers.
 * Uses libuv-pooled zlib level-1 deflate + exact IEEE CRC32 so 2880x1800 frames
 * encode cleanly in ~150-300ms instead of Chrome's ~7.3s single-threaded toBlob().
 */

import fs from 'node:fs/promises';
import zlib from 'node:zlib';
import { promisify } from 'node:util';

const deflateAsync = promisify(zlib.deflate);

const CRC_TABLE = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
  }
  CRC_TABLE[n] = c >>> 0;
}

function crc32(buf, start = 0, end = buf.length) {
  let c = 0xffffffff;
  for (let i = start; i < end; i++) {
    c = CRC_TABLE[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function makeChunk(typeStr, data) {
  const typeBuf = Buffer.from(typeStr, 'ascii');
  const len = data.length;
  const out = Buffer.allocUnsafe(12 + len);
  out.writeUInt32BE(len, 0);
  typeBuf.copy(out, 4);
  if (len > 0) data.copy(out, 8);
  const crc = crc32(out, 4, 8 + len);
  out.writeUInt32BE(crc, 8 + len);
  return out;
}

const PNG_SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);

export async function writeRgbaBottomUpAsPng(rgbaBuf, width, height, outPath) {
  const rowBytes = width * 4;
  const stride = 1 + rowBytes;
  const scanlines = Buffer.allocUnsafe(height * stride);

  for (let y = 0; y < height; y++) {
    const srcRowStart = (height - 1 - y) * rowBytes;
    const dstRowStart = y * stride;
    scanlines[dstRowStart] = 0; // filter None
    rgbaBuf.copy(scanlines, dstRowStart + 1, srcRowStart, srcRowStart + rowBytes);
  }

  const compressed = await deflateAsync(scanlines, { level: 1 });

  const ihdr = Buffer.allocUnsafe(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8; // bit depth
  ihdr[9] = 6; // color type RGBA
  ihdr[10] = 0; // compression
  ihdr[11] = 0; // filter
  ihdr[12] = 0; // interlace

  const pngBuf = Buffer.concat([
    PNG_SIG,
    makeChunk('IHDR', ihdr),
    makeChunk('IDAT', compressed),
    makeChunk('IEND', Buffer.alloc(0)),
  ]);

  await fs.writeFile(outPath, pngBuf);
  return pngBuf.length;
}
