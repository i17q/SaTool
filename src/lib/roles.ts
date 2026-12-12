// Which admin screens each rank may open. The server is the real gate (api/roles.js);
// this only decides what the interface shows and which screens are reachable.
// Admin sees everything. Moderator and trainer each get their own home screen at /admin
// (matched exactly, so it does not open the rest of the admin area) plus their working screens.
const STAFF_PATHS: Record<string, string[]> = {
  moderator: ["/admin/chat"],
  trainer: ["/admin/learn", "/admin/learning"],
};
const STAFF_HOME = new Set(["moderator", "trainer"]);

export function canOpenAdminPath(role: string | undefined, path: string): boolean {
  if (role === "admin") return true;
  if (path === "/admin") return Boolean(role && STAFF_HOME.has(role));
  const allowed = role ? STAFF_PATHS[role] ?? [] : [];
  return allowed.some((p) => path === p || path.startsWith(`${p}/`));
}

export const isStaffRole = (role: string | undefined) => role === "admin" || role === "moderator" || role === "trainer";
