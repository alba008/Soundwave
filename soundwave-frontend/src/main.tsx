// src/main.tsx or src/index.tsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import { CssBaseline, ThemeProvider, createTheme } from "@mui/material";
import { Provider as UrqlProvider } from "urql";
import App from "./App";
import client from "./graphql/client";
import { PlayerProvider } from "./player/PlayerProvider";

const theme = createTheme({
  palette: {
    mode: "light",
    primary: { main: "#ff5500" }, // soundcloud-ish orange
    background: {
      default: "#050816", // match pages
      paper: "#020617",
    },
    text: {
      primary: "#f9fafb",
      secondary: "#9ca3af",
    },
  },
  shape: {
    borderRadius: 12,
  },
  typography: {
    fontFamily:
      '"Inter", system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif',
  },
});

ReactDOM.createRoot(document.getElementById("root") as HTMLElement).render(
  <React.StrictMode>
    <ThemeProvider theme={theme}>
      <CssBaseline />
      <UrqlProvider value={client}>
        <BrowserRouter>
          {/* ⬇️ Wrap everything in the global player */}
          <PlayerProvider>
            <App />
          </PlayerProvider>
        </BrowserRouter>
      </UrqlProvider>
    </ThemeProvider>
  </React.StrictMode>
);
