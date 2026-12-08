import { HttpError } from './errorHandler.js';

export const validate = (schemas) => (req, res, next) => {
  for (const key of ['params', 'query', 'body']) {
    if (!schemas[key]) continue;
    const r = schemas[key].safeParse(req[key] ?? {});
    if (!r.success) return next(new HttpError(400, 'Validation failed', r.error.flatten().fieldErrors));
    req[key] = r.data;
  }
  next();
};
