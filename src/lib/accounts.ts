// Usernames used on this device, so the login page can offer them. Passwords and tokens are never stored here.
const KEY = "satool_known_accounts";
export interface KnownAccount { username: string; displayName?: string; lastUsed: number }

export function readAccounts(): KnownAccount[] {
  try {
    const v = JSON.parse(localStorage.getItem(KEY) || "[]");
    return Array.isArray(v) ? v.filter((a) => a && typeof a.username === "string").sort((a, b) => b.lastUsed - a.lastUsed).slice(0, 6) : [];
  } catch { return []; }
}
export function rememberAccount(username: string, displayName?: string) {
  try {
    const rest = readAccounts().filter((a) => a.username.toLowerCase() !== username.toLowerCase());
    localStorage.setItem(KEY, JSON.stringify([{ username, displayName, lastUsed: Date.now() }, ...rest].slice(0, 6)));
  } catch { /* storage unavailable */ }
}
export function forgetAccount(username: string) {
  try { localStorage.setItem(KEY, JSON.stringify(readAccounts().filter((a) => a.username !== username))); } catch { /* ignore */ }
}
