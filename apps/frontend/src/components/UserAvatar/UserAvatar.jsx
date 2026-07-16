/**
 * UserAvatar — custom avatar component using the design system.
 *
 * Replaces Ant Design <Avatar> everywhere in the codebase.
 * Colours are derived from the user's role via AVATAR_BG.
 *
 * Props:
 *   name      — full name string (used to compute initials)
 *   role      — ROLES constant or a Role[] set (resolved to a primary role
 *               for coloring — see resolvePrimaryRole)
 *   size      — 'sm' | 'md' | 'lg' | 'xl'  (default: 'md')
 *   className — extra CSS classes
 */

import { AVATAR_BG, initials } from '../../utils/avatar';
import { resolvePrimaryRole } from '../../constants/roles';
import './UserAvatar.css';

export default function UserAvatar({ name = '', role, size = 'md', className = '' }) {
  const bg      = AVATAR_BG[resolvePrimaryRole(role)] ?? AVATAR_BG._default;
  const letters = initials(name);
  const classes = ['user-avatar', `user-avatar--${size}`, className]
    .filter(Boolean).join(' ');

  return (
    <div className={classes} style={{ background: bg }} aria-label={name} title={name}>
      {letters}
    </div>
  );
}
