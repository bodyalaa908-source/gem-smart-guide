import multer from 'multer';
import { HttpError } from './errorHandler.js';
import { sniffImage, sniffAudio } from '../utils/sniff.js';

const AUDIO_MIMES = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav', 'audio/ogg', 'audio/mp4', 'audio/x-m4a'];

// Images: the browser-reported MIME type is unreliable (empty on some Android devices, "image/jpg", "image/pjpeg"...),
// so only the magic-byte check below decides. Audio keeps its MIME allow-list.
const make = (mimes, maxMb, label) => multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: maxMb * 1024 * 1024, files: 1 },
  fileFilter: (req, file, cb) =>
    !mimes || mimes.includes(file.mimetype) ? cb(null, true) : cb(new HttpError(400, `Unsupported ${label} format`)),
}).single('file');

const check = (sniff, label) => (req, res, next) => {
  if (!req.file) return next(new HttpError(400, `A ${label} file is required (field name: "file")`));
  const detected = sniff(req.file.buffer);
  if (!detected) return next(new HttpError(400, `File content is not a valid ${label}`));
  req.file.detected = detected;
  next();
};

export const imageUpload = [make(null, 15, 'image'), check(sniffImage, 'image')]; // 15 MB: modern phone photos are often 8-12 MB
export const audioUpload = [make(AUDIO_MIMES, 25, 'audio'), check(sniffAudio, 'audio')];
