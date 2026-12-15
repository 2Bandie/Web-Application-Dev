import "@fontsource-variable/nunito";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { AuthProvider } from "./auth";
import { ErrorBoundary } from "./ErrorBoundary";
import "./style.css";
import { Offline } from "./Offline";
const offline =
  (import.meta.env.PROD && !import.meta.env.VITE_BACKEND_URL) ||
  new URLSearchParams(location.search).has("offline");
if (offline && import.meta.env.PROD && "serviceWorker" in navigator) {
  navigator.serviceWorker
    .register(import.meta.env.BASE_URL + "sw.js")
    .catch(console.warn);
}
createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <ErrorBoundary>
      {offline ? (
        <Offline />
      ) : (
        <AuthProvider>
          <App />
        </AuthProvider>
      )}
    </ErrorBoundary>
  </StrictMode>,
);
