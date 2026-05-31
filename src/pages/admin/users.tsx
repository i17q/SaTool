import { useEffect, useState } from "react";
import { useAuth } from "@/lib/auth";
import { useLocation } from "wouter";

export default function AdminUsers() {
  const { user, isLoading } = useAuth();
  const [, setLocation] = useLocation();

  const [users, setUsers] = useState<any[]>([]);

  const USERS_KEY = "satool_users";

  useEffect(() => {
    if (!isLoading && (!user || user.role !== "admin")) {
      setLocation("/");
    }
  }, [user, isLoading]);

  const loadUsers = () => {
    setUsers(JSON.parse(localStorage.getItem(USERS_KEY) || "[]"));
  };

  useEffect(() => {
    loadUsers();
  }, []);

  const deleteUser = (id: number) => {
    if (id === 1) return;

    const updated = users.filter(u => u.id !== id);
    localStorage.setItem(USERS_KEY, JSON.stringify(updated));
    loadUsers();
  };

  const toggleRole = (id: number) => {
    const updated = users.map(u =>
      u.id === id
        ? { ...u, role: u.role === "admin" ? "user" : "admin" }
        : u
    );

    localStorage.setItem(USERS_KEY, JSON.stringify(updated));
    loadUsers();
  };

  if (isLoading || !user || user.role !== "admin") return null;

  return (
    <div className="p-6 text-white">
      <h1 className="text-xl mb-4">Users</h1>

      <table className="w-full">
        <thead>
          <tr>
            <th>ID</th>
            <th>Username</th>
            <th>Role</th>
            <th>Points</th>
            <th>Actions</th>
          </tr>
        </thead>

        <tbody>
          {users.map(u => (
            <tr key={u.id}>
              <td>{u.id}</td>
              <td>{u.username}</td>
              <td>{u.role}</td>
              <td>{u.points}</td>

              <td>
                <button onClick={() => toggleRole(u.id)}>Role</button>
                <button onClick={() => deleteUser(u.id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
