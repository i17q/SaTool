// Server-side source of truth for SaTool ranks. Unknown ranks fail closed.
export const ROLES = Object.freeze(['admin', 'moderator', 'supervisor', 'trainer', 'user']);
export const STAFF_ROLES = Object.freeze(['admin', 'moderator', 'supervisor', 'trainer']);
export const hasRole = (user, allowed) => Boolean(user && allowed.includes(user.role));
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
// Moderation lane: community, member safety, support triage, and event review.
export const staffModerate = requireRole('admin', 'moderator');
// Supervision lane: learning quality, task assignment and staff oversight.
export const staffSupervisor = requireRole('admin', 'supervisor');
// Learning lane: supervisors manage all content; trainers manage only their assigned tracks.
export const staffTrain = requireRole('admin', 'supervisor', 'trainer');
export const anyStaff = requireRole(...STAFF_ROLES);
