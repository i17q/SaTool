// Single source of truth for who may call which admin route.
// Four ranks only: admin, moderator, trainer, user. Anything else is treated as "user".
// Every gate fails closed: a missing user, an unknown role or a role not on the list gets 403.
export const ROLES = Object.freeze(['admin', 'moderator', 'trainer', 'user']);

export const hasRole = (user, allowed) => Boolean(user && allowed.includes(user.role));

// requireRole('admin') -> admin only; requireRole('admin', 'moderator') -> either.
export function requireRole(...allowed) {
  for (const r of allowed) if (!ROLES.includes(r)) throw new Error(`requireRole: unknown role "${r}"`);
  return (req, res, next) => (hasRole(req.user, allowed) ? next() : res.status(403).json({ error: 'forbidden' }));
}

export const adminOnly = requireRole('admin');
export const staffModerate = requireRole('admin', 'moderator');
// learning screens: moderators and admin manage, trainers read their own tracks
export const staffTrain = requireRole('admin', 'moderator', 'trainer');
