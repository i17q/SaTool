// Server-side role gates. Every route fails closed for unknown roles.
export const ROLES = Object.freeze(['super_admin', 'admin', 'moderator', 'supervisor', 'trainer', 'user']);
export const hasRole = (user, allowed) => Boolean(user && allowed.includes(user.role));
const topAdmins = ['super_admin', 'admin'];

const needsTwoFactor = (user) => process.env.ADMIN_REQUIRE_2FA === '1' && topAdmins.includes(user?.role) && !user.twoFactorOn;

export function requireRole(...allowed) {
  for (const r of allowed) if (!ROLES.includes(r)) throw new Error(`requireRole: unknown role "${r}"`);
  return (req, res, next) => {
    if (!hasRole(req.user, allowed)) return res.status(403).json({ error: 'forbidden' });
    if (needsTwoFactor(req.user)) return res.status(403).json({ error: 'two_factor_required' });
    return next();
  };
}

export const adminOnly = requireRole('super_admin', 'admin');
export const staffModerate = requireRole('super_admin', 'admin', 'moderator');
export const staffSupervise = requireRole('super_admin', 'admin', 'supervisor');
export const staffTrain = requireRole('super_admin', 'admin', 'moderator', 'supervisor', 'trainer');
export const staffContent = requireRole('super_admin', 'admin', 'moderator', 'trainer');
export const staffAny = requireRole('super_admin', 'admin', 'moderator', 'supervisor', 'trainer');
export const staffPerformance = requireRole('super_admin', 'admin', 'moderator', 'supervisor');
