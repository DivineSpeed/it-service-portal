import { createError } from './errors.js';

/** Throws a 404 with the given message/code when entity is nullish; otherwise returns it. */
export function assertFound(entity, message, code) {
  if (!entity) {
    throw createError(404, message, code);
  }
  return entity;
}
