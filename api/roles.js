// Single source of truth for who may call which admin route.
// Four ranks only: admin, moderator, trainer, user. Anything else is treated as "user".
// Every gate fails closed: a missing user, an unknown role or a role not on the list gets 403.
export const ROLES = Object.freeze(['admin', 'moderator', 'trainer', 'user']);

export const hasRole = (user, allowed) => Boolean(user && allowed.includes(user.role));

// requireRole('admin') -> admin only; requireRole('admin', 'moderator') -> either.
// ADMIN_REQUIRE_2FA=1 makes every admin route refuse an admin who has not turned on two-factor sign-in.
// Off by default so an admin who has not enrolled yet is not locked out at deploy time.
// The auth middleware sets req.user.twoFactorOn only when the flag is on.
const needsTwoFactor = (user) => process.env.ADMIN_REQUIRE_2FA === '1' && user?.role === 'admin' && !user.twoFactorOn;

export function requireRole(...allowed) {
  for (const r of allowed) if (!ROLES.includes(r)) throw new Error(`requireRole: unknown role "${r}"`);
  return (req, res, next) => {
    if (!hasRole(req.user, allowed)) return res.status(403).json({ error: 'forbidden' });
    if (needsTwoFactor(req.user)) return res.status(403).json({ error: 'two_factor_required' });
    return next();
  };
}

export const adminOnly = requireRole('admin');
export const staffModerate = requireRole('admin', 'moderator');
// learning screens: moderators and admin manage, trainers read their own tracks
export const staffTrain = requireRole('admin', 'moderator', 'trainer');
