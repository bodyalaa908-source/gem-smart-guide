import { ZodError } from 'zod';

export class HttpError extends Error {
  constructor(status, message, details) {
    super(message);
    this.status = status;
    this.details = details;
  }
}

export const notFound = (req, res) => res.status(404).json({ error: 'Not Found', path: req.originalUrl });

// eslint-disable-next-line no-unused-vars
export const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message;
  let details = err.details;

  if (err instanceof ZodError) { status = 400; message = 'Validation failed'; details = err.flatten().fieldErrors; }
  else if (err.type === 'entity.parse.failed') { status = 400; message = 'Invalid JSON body'; }
  else if (err.code === 'LIMIT_FILE_SIZE') { status = 413; message = 'File is too large'; }
  else if (err.name === 'MulterError') { status = 400; }
  else if (err.code === '23505') { status = 409; message = 'A record with the same unique value already exists'; }
  else if (err.code === '23503') { status = 409; message = 'Operation conflicts with a related record'; }
  else if (err.code === '22P02') { status = 400; message = 'Invalid identifier'; }

  if (status >= 500) { console.error(err); if (!(err instanceof HttpError)) { message = 'Internal Server Error'; details = undefined; } } // deliberate HttpErrors (e.g. storage failure) keep their message
  res.status(status).json({ error: message, ...(details && { details }) });
};
