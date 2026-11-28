import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import { AnnouncerProvider } from "./components/ui";
import { ListProvider } from "./lib/list";
import { PrefsProvider } from "./lib/prefs";
import { RouterProvider } from "./lib/router";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <PrefsProvider>
      <RouterProvider>
        <AnnouncerProvider>
          <ListProvider>
            <App />
          </ListProvider>
        </AnnouncerProvider>
      </RouterProvider>
    </PrefsProvider>
  </StrictMode>,
);
