import { StrictMode, useEffect, useState } from "react";
import { createRoot } from "react-dom/client";
import "./styles.css";
import { PatientApp } from "./patient/PatientApp";
import { CareConsole } from "./care/CareConsole";
import { Home } from "./Home";
import { DemoView } from "./DemoView";

/** Tiny path router: /, /patient, /care, /demo */
export function navigate(path: string) {
  history.pushState(null, "", path);
  window.dispatchEvent(new PopStateEvent("popstate"));
}

function App() {
  const [path, setPath] = useState(location.pathname);
  useEffect(() => {
    const on = () => setPath(location.pathname);
    window.addEventListener("popstate", on);
    return () => window.removeEventListener("popstate", on);
  }, []);
  if (path.startsWith("/patient")) return <PatientApp />;
  if (path.startsWith("/care")) return <CareConsole />;
  if (path.startsWith("/demo")) return <DemoView />;
  return <Home />;
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
