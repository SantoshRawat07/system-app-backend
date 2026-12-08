import { badRequest } from '../utils/ApiError.js';

export const validate = (schema, source = 'body') => (req, _res, next) => {
  const result = schema.safeParse(req[source]);
  if (!result.success) {
    const fields = {};
    for (const i of result.error.issues) fields[i.path.join('.') || '_'] = i.message;
    throw badRequest('Validation failed', fields);
  }
  Object.defineProperty(req, source, { value: result.data, writable: true, configurable: true });
  next();
};
