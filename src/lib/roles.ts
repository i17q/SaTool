// Which admin screens each rank may open. The server is the real gate (api/roles.js);
// this only decides what the interface shows and which screens are reachable.
// Admin sees everything. Moderator and trainer each get their own home screen at /admin
// (matched exactly, so it does not open the rest of the admin area) plus their working screens.
// Screens only the admin may open. Moderators get every other admin screen; the server
// enforces the same split (api/roles.js), so these lists are only what the interface shows.
const ADMIN_ONLY_PATHS = [
  "/admin/categories", "/admin/roulette", "/admin/recharge-codes", "/admin/tool-restores", "/admin/invoices", "/admin/audit", "/admin/database",
  "/admin/settings", "/admin/maintenance", "/admin/reports", "/admin/stats",
];
const TRAINER_PATHS = ["/admin/learn", "/admin/learning"];
const STAFF_HOME = new Set(["moderator", "trainer"]);
const under = (path: string, p: string) => path === p || path.startsWith(`${p}/`);

export function canOpenAdminPath(role: string | undefined, path: string): boolean {
  if (role === "admin") return true;
  if (path === "/admin") return Boolean(role && STAFF_HOME.has(role));
  if (role === "moderator") return path.startsWith("/admin/") && !ADMIN_ONLY_PATHS.some((p) => under(path, p));
  if (role === "trainer") return TRAINER_PATHS.some((p) => under(path, p));
  return false;
}

// Trainers see their screens read-only: the shell disables every control inside them.
export const isReadOnlyRole = (role: string | undefined) => role === "trainer";

export const isStaffRole = (role: string | undefined) => role === "admin" || role === "moderator" || role === "trainer";
