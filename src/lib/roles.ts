// UI visibility only. Every protected action is also checked by the API.
const TOP = new Set(["admin", "super_admin"]);
const STAFF = new Set(["admin", "super_admin", "moderator", "supervisor", "trainer"]);
const under = (path: string, p: string) => path === p || path.startsWith(`${p}/`);

const MODERATOR_PATHS = ["/admin/chat", "/admin/tickets", "/admin/users", "/admin/submissions", "/admin/workspace"];
const SUPERVISOR_PATHS = ["/admin/workspace", "/admin/learning", "/admin/reports"];
const TRAINER_PATHS = ["/admin/workspace", "/admin/learn", "/admin/learning"];

export function canOpenAdminPath(role: string | undefined, path: string): boolean {
  if (role && TOP.has(role)) return true;
  if (!role || !STAFF.has(role)) return false;
  if (path === "/admin") return true;
  const paths = role === "moderator" ? MODERATOR_PATHS : role === "supervisor" ? SUPERVISOR_PATHS : TRAINER_PATHS;
  return paths.some((p) => under(path, p));
}

export const isReadOnlyRole = (_role: string | undefined) => false;
export const isStaffRole = (role: string | undefined) => Boolean(role && STAFF.has(role));
