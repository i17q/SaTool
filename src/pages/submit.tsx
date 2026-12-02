import { useEffect } from "react";
import { useLocation } from "wouter";

// The old local-only submission form never reached the admin. Weekly event entries go through the server.
export default function SubmitRedirect() {
  const [, setLocation] = useLocation();
  useEffect(() => { setLocation("/", { replace: true }); }, [setLocation]);
  return null;
}
