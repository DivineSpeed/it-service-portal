/**
 * excludeSelf — remove the current user's ID from a selection list.
 */
export function excludeSelf(ids, currentUserId) {
  if (!currentUserId) return ids;
  return ids.filter((id) => id !== currentUserId);
}
