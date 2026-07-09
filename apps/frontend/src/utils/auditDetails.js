/**
 * formatAuditDetails — render localized audit log detail text.
 *
 * New entries store JSON: { k: detailsKey, p: params }.
 * Legacy entries fall back to the raw English string.
 */

function tryParseStructured(details) {
  if (!details || details[0] !== '{') return null;
  try {
    const parsed = JSON.parse(details);
    return parsed?.k ? parsed : null;
  } catch {
    return null;
  }
}

function roleLabel(t, role) {
  return t(`roles.${role}`, { defaultValue: role });
}

export function formatAuditDetails(entry, t) {
  const structured = tryParseStructured(entry.details);
  if (!structured) return entry.details ?? '';

  const { k, p } = structured;

  switch (k) {
    case 'roleChanged':
      return t('audit.details.roleChanged', {
        name: p.name,
        from: roleLabel(t, p.from),
        to:   roleLabel(t, p.to),
      });
    default:
      return t(`audit.details.${k}`, {
        ...p,
        defaultValue: entry.details,
      });
  }
}
