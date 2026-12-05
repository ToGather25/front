import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import "./index.css";
import App from "./App.jsx";
import { ChurchProvider } from "@/contexts/ChurchContext";
import { ToastProvider } from "@/contexts/ToastContext";

createRoot(document.getElementById("root")).render(
  <StrictMode>
    <ToastProvider>
      <ChurchProvider>
        <App />
      </ChurchProvider>
    </ToastProvider>
  </StrictMode>,
);
