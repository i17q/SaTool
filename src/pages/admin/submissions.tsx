import { useEffect } from "react";
import { useLocation } from "wouter";

// Entries now live on the server and are reviewed in the weekly event page.
export default function AdminSubmissionsRedirect() {
  const [, setLocation] = useLocation();
  useEffect(() => { setLocation("/admin/weekly-event", { replace: true }); }, [setLocation]);
  return null;
}
