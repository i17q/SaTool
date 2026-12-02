import { useEffect } from "react";
import { useLocation } from "wouter";

// The old tools page edited a list nothing read. Platform tools are managed in the upload page.
export default function AdminToolsRedirect() {
  const [, setLocation] = useLocation();
  useEffect(() => { setLocation("/admin/upload-tool", { replace: true }); }, [setLocation]);
  return null;
}
