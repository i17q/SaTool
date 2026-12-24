// Frontend route visibility mirrors api/roles.js. Server checks remain authoritative.
const under = (path: string, prefix: string) => path === prefix || path.startsWith(prefix + "/");
const MODERATOR_PATHS = [
  "/admin/chat", "/admin/tickets", "/admin/users", "/admin/submissions", "/admin/weekly-event",
];
const SUPERVISOR_PATHS = [
  "/admin/learn", "/admin/learning", "/admin/specializations",
];
const TRAINER_PATHS = ["/admin/learn", "/admin/learning"];
const STAFF_HOME = new Set(["moderator", "supervisor", "trainer"]);

export function canOpenAdminPath(role: string | undefined, path: string): boolean {
  if (role === "admin") return true;
  if (path === "/admin") return Boolean(role && STAFF_HOME.has(role));
  if (role === "moderator") return MODERATOR_PATHS.some((p) => under(path, p));
  if (role === "supervisor") return SUPERVISOR_PATHS.some((p) => under(path, p));
  if (role === "trainer") return TRAINER_PATHS.some((p) => under(path, p));
  return false;
}

// Trainers may edit content only in tracks assigned to their account; the API verifies ownership.
export const isReadOnlyRole = (_role: string | undefined) => false;
export const isStaffRole = (role: string | undefined) => role === "admin" || role === "moderator" || role === "supervisor" || role === "trainer";
