// Client-side route visibility only. Every API operation is independently gated on the server.
const ADMIN_ONLY_PATHS = [
  "/admin/points", "/admin/plans", "/admin/recharge-codes", "/admin/tool-restores", "/admin/invoices",
  "/admin/audit", "/admin/database", "/admin/settings", "/admin/maintenance", "/admin/2fa",
  "/admin/bot", "/admin/stats", "/admin/security",
];
const MODERATOR_PATHS = [
  "/admin", "/admin/chat", "/admin/tickets", "/admin/users", "/admin/submissions",
  "/admin/weekly-event", "/admin/learning",
];
const TRAINER_PATHS = ["/admin", "/admin/learn", "/admin/learning"];
const under = (path: string, p: string) => path === p || path.startsWith(`${p}/`);
export function canOpenAdminPath(role: string | undefined, path: string): boolean {
  if (role === "admin") return true;
  if (role === "supervisor") return path.startsWith("/admin/") || path === "/admin" ? !ADMIN_ONLY_PATHS.some((p) => under(path, p)) : false;
  if (role === "moderator") return MODERATOR_PATHS.some((p) => p === "/admin" ? path === p : under(path, p));
  if (role === "trainer") return TRAINER_PATHS.some((p) => p === "/admin" ? path === p : under(path, p));
  return false;
}
export const isReadOnlyRole = (_role: string | undefined) => false;
export const isStaffRole = (role: string | undefined) => ["admin", "supervisor", "moderator", "trainer"].includes(role || "");
