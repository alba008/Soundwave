// src/App.tsx
import { Box } from "@mui/material";
import { Routes, Route } from "react-router-dom";
import AppHeader from "./components/layout/AppHeader";
import HomePage from "./pages/HomePage";
import TrackPage from "./pages/TrackPage";
import BrowsePage from "./pages/BrowsePage"; // 👈 import this
import { GlobalPlayerBar } from "./player/GlobalPlayerBar";
import LibraryPage from "./pages/LibraryPage"; // 👈 add this
import CreatorsPage from "./pages/CreatorsPage";
import CreatorPage from "./pages/CreatorPage";




export default function App() {
  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: "#050816",
        display: "flex",
        flexDirection: "column",
      }}
    >
      <AppHeader />

      <Box component="main" sx={{ flex: 1, px: { xs: 2, md: 3 }, pb: 8 }}>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/tracks/:id" element={<TrackPage />} />
          <Route path="/browse" element={<BrowsePage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/creators" element={<CreatorsPage />} />  {/* 👈 new */}
          <Route path="/creators/:id" element={<CreatorPage />} /> {/* 👈 new */}

          {/* add other routes here */}
        </Routes>
      </Box>

      {/* 🔊 Global persistent player */}
      <GlobalPlayerBar />
    </Box>
  );
}
