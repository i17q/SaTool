import { createRoot } from "react-dom/client";
import App from "./App";
import "./index.css";
import "./design/tokens.css";
import "./design/brand-overrides.css";

createRoot(document.getElementById("root")!).render(<App />);