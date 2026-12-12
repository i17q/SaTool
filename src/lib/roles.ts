// Which admin screens each rank may open. The server is the real gate (api/roles.js);
// this only decides what the interface shows and which screens are reachable.
// Admin sees everything. Moderator: chat moderation. Trainer: their learning tracks.
const STAFF_PATHS: Record<string, string[]> = {
  moderator: ["/admin/chat"],
  trainer: ["/admin/learn", "/admin/learning"],
};

export function canOpenAdminPath(role: string | undefined, path: string): boolean {
  if (role === "admin") return true;
  const allowed = role ? STAFF_PATHS[role] ?? [] : [];
  return allowed.some((p) => path === p || path.startsWith(`${p}/`));
}

export const isStaffRole = (role: string | undefined) => role === "admin" || role === "moderator" || role === "trainer";
