import { z } from 'zod';

/**
 * Internal factory — avoids repeating the same validation logic for body, query, and params.
 * @param {string} source    - which req property to validate: 'body' | 'query' | 'params'
 * @param {string} errorMsg  - top-level error message on failure
 */
function makeValidator(source, errorMsg) {
  return (schema) => async (req, res, next) => {
    const result = await schema.safeParseAsync(req[source]);
    if (result.success) {
      req[source] = result.data; // replace with coerced/trimmed values
      return next();
    }

    const fields = result.error.issues.map((e) => ({
      field:   e.path.join('.') || source,
      message: e.message,
    }));

    return res.status(400).json({
      success: false,
      error: { message: errorMsg, fields },
    });
  };
}

/**
 * Validates req.body against a Zod schema.
 * Usage: router.post('/login', validate(LoginSchema), handler)
 */
export const validate = makeValidator('body', 'Validation failed');

/**
 * Validates req.query against a Zod schema.
 * Use z.coerce.number() for numeric params (page, limit…).
 * Usage: router.get('/users', validateQuery(ListQuerySchema), handler)
 */
export const validateQuery = makeValidator('query', 'Invalid query parameters');

/**
 * Validates req.params against a Zod schema.
 * Usage: router.get('/users/:id', validateParams(z.object({ id: z.string().uuid() })), handler)
 */
export const validateParams = makeValidator('params', 'Invalid URL parameters');
