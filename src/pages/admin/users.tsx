import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api } from "@/lib/api";
import { useLocation } from "wouter";

interface AdminUser {
  id: number;
  username: string;
  displayName: string;
  email: string;
  role: string;
  points: number;
}

export default function AdminUsers() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();
  const [users, setUsers] = useState<AdminUser[]>([]);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) setLocation("/");
  }, [user, isLoading, setLocation]);

  const loadUsers = async () => {
    try {
      const r = await api<{ users: AdminUser[] }>("GET", "/api/admin/users");
      setUsers(r.users);
      setError("");
    } catch {
      setError("تعذر تحميل المستخدمين");
    }
  };

  useEffect(() => {
    if (!isLoading && user?.role === "admin") loadUsers();
  }, [isLoading, user?.role]);

  const deleteUser = async (id: number) => {
    if (id === user?.id) return;
    if (!window.confirm("حذف هذا المستخدم نهائياً؟")) return;
    try { await api("DELETE", `/api/admin/users/${id}`); } catch { setError("تعذر الحذف"); }
    loadUsers();
  };

  const toggleRole = async (u: AdminUser, role: string) => {
    try {
      await api("PATCH", `/api/admin/users/${u.id}`, { role });
    } catch {
      setError("تعذر تغيير الدور (لا يمكن إزالة آخر أدمن)");
    }
    loadUsers();
  };

  if (isLoading || !user || user.role !== "admin") return null;

  return (
    <div className="p-6 text-white">
      <h1 className="text-xl mb-4">Users</h1>
      {error && <p className="text-red-400 mb-3">{error}</p>}
      <table className="w-full">
        <thead>
          <tr>
            <th>ID</th>
            <th>Username</th>
            <th>Email</th>
            <th>Role</th>
            <th>Points</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>
          {users.map((u) => (
            <tr key={u.id}>
              <td>{u.id}</td>
              <td>{u.username}</td>
              <td>{u.email}</td>
              <td>{u.role}</td>
              <td>{u.points}</td>
              <td>
                <select value={u.role} onChange={(e) => toggleRole(u, e.target.value)} className="bg-background border border-border rounded px-1">
                  <option value="user">عضو</option>
                  <option value="trainer">مدرب</option>
                  <option value="moderator">مشرف</option>
                  <option value="admin">إدارة</option>
                </select>{" "}
                <button onClick={() => deleteUser(u.id)} disabled={u.id === user.id}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
