/**
 * Bridges a Zod schema into an Ant Design Form `validator` function.
 *
 * Important: always pair this with Ant Design's own `required: true` rule for
 * the empty-field check. This validator only runs format/content validation
 * on non-empty values — it deliberately skips undefined/empty strings so that
 * the required rule (not Zod) controls the "field is required" message.
 * This also ensures compatibility with Zod v4 which no longer surfaces
 * `required_error` for undefined inputs.
 *
 * Usage:
 *   rules={[
 *     { required: true, message: t('login.errors.cinRequired') },
 *     { validator: zodValidator(CinSchema) },
 *   ]}
 */
export function zodValidator(schema) {
  return async (_, value) => {
    // Empty value — let Ant Design's `required: true` rule handle this
    if (value === undefined || value === null || value === '') return;

    const result = await schema.safeParseAsync(value);
    if (!result.success) {
      throw new Error(result.error.issues[0]?.message ?? 'Invalid value');
    }
  };
}
