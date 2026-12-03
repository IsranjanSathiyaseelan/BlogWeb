import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import App from "./App.tsx";

// Remove credentials and profile data saved by older versions of the application.
try {
  for (const key of ["blogweb_token", "blogweb_admin_token", "blogweb_user"]) {
    localStorage.removeItem(key);
  }
} catch {
  // The app also runs when the browser blocks local storage.
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </StrictMode>,
);
