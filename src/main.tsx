import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";
import { CountryProvider } from "./context/CountryContext.tsx";
import { ThemeProvider } from "./context/ThemeContext.tsx";
import { initAnalytics } from "./lib/analytics";
import { initMetaPixel } from "./lib/metaPixel";
import { Toaster } from "sonner";

initAnalytics();
initMetaPixel();

// Browsers fire this harmless notice when a layout change happens mid-resize; it is not a crash.
window.addEventListener("error", (e) => {
  if (typeof e.message === "string" && e.message.startsWith("ResizeObserver loop")) {
    e.stopImmediatePropagation();
    e.preventDefault();
  }
});

createRoot(document.getElementById("root")!).render(
  <ThemeProvider>
    <CountryProvider>
      <App />
      <Toaster position="top-center" richColors closeButton toastOptions={{ style: { zIndex: 10000 } }} style={{ zIndex: 10000 }} />
    </CountryProvider>
  </ThemeProvider>
);
