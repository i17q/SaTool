// Server-side role policy. Unknown roles fail closed; the client mirrors this only for navigation.
export const ROLES = Object.freeze(['admin', 'supervisor', 'moderator', 'trainer', 'user']);
export const hasRole = (user, allowed) => Boolean(user && allowed.includes(user.role));
const needsTwoFactor = (user) => process.env.ADMIN_REQUIRE_2FA === '1' && user?.role === 'admin' && !user.twoFactorOn;
export function requireRole(...allowed) {
  for (const r of allowed) if (!ROLES.includes(r)) throw new Error(`requireRole: unknown role "${r}"`);
  return (req, res, next) => {
    if (!hasRole(req.user, allowed)) return res.status(403).json({ error: 'forbidden' });
    if (req.user.role !== 'admin' && ['suspended', 'dismissed'].includes(req.user.staffStatus) && allowed.some((r) => r !== 'user')) return res.status(403).json({ error: 'staff_suspended' });
    if (needsTwoFactor(req.user)) return res.status(403).json({ error: 'two_factor_required' });
    return next();
  };
}
export const adminOnly = requireRole('admin');
export const staffLead = requireRole('admin', 'supervisor');
export const staffModerate = requireRole('admin', 'supervisor', 'moderator');
export const staffTrain = requireRole('admin', 'supervisor', 'trainer');
export const staffMember = requireRole('admin', 'supervisor', 'moderator', 'trainer');
