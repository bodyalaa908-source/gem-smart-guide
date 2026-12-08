// Detects the real file type from magic bytes so a renamed file cannot pass as an image/audio.
const startsWith = (buf, bytes, offset = 0) => bytes.every((b, i) => buf[offset + i] === b);
const ascii = (buf, s, offset = 0) => buf.length >= offset + s.length && buf.toString('latin1', offset, offset + s.length) === s;

export function sniffImage(buf) {
  if (!buf || buf.length < 12) return null;
  if (startsWith(buf, [0xff, 0xd8, 0xff])) return { mime: 'image/jpeg', ext: 'jpg' };
  if (startsWith(buf, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])) return { mime: 'image/png', ext: 'png' };
  if (ascii(buf, 'RIFF') && ascii(buf, 'WEBP', 8)) return { mime: 'image/webp', ext: 'webp' };
  return null;
}

export function sniffAudio(buf) {
  if (!buf || buf.length < 12) return null;
  if (ascii(buf, 'ID3') || (buf[0] === 0xff && (buf[1] & 0xe0) === 0xe0)) return { mime: 'audio/mpeg', ext: 'mp3' };
  if (ascii(buf, 'RIFF') && ascii(buf, 'WAVE', 8)) return { mime: 'audio/wav', ext: 'wav' };
  if (ascii(buf, 'OggS')) return { mime: 'audio/ogg', ext: 'ogg' };
  if (ascii(buf, 'ftyp', 4)) return { mime: 'audio/mp4', ext: 'm4a' };
  return null;
}
