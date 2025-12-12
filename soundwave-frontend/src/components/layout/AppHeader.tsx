// src/components/layout/AppHeader.tsx
import {
    AppBar,
    Toolbar,
    Typography,
    Box,
    InputBase,
    alpha,
    Button,
    Stack,
    IconButton,
    useTheme,
  } from "@mui/material";
  import SearchIcon from "@mui/icons-material/Search";
  // import CloudQueueIcon from "@mui/icons-material/CloudQueue"; // ❌ no longer needed
  import MenuIcon from "@mui/icons-material/Menu";
  import AddCircleOutlineIcon from "@mui/icons-material/AddCircleOutline";
  import { Link as RouterLink, useLocation } from "react-router-dom";
  
  // 🔸 Adjust this path to match where you put your logo file
  import soundwaveLogo from "../../assets/soundwave-logo.png";
  
  const navLinks = [
    { label: "Home", to: "/" },
    { label: "Browse", to: "/browse" },
    { label: "Creators", to: "/creators" },
    { label: "Library", to: "/library" },
  ];
  
  export default function AppHeader() {
    const theme = useTheme();
    const location = useLocation();
  
    return (
      <AppBar
        position="sticky"
        elevation={0}
        sx={{
          borderBottom: "1px solid rgba(31,41,55,0.9)",
          bgcolor: "rgba(2,6,23,0.92)", // #020617 with slight transparency
          backdropFilter: "blur(20px)",
        }}
      >
        <Toolbar
          sx={{
            gap: 2,
            minHeight: 68,
            px: { xs: 2, md: 3 },
          }}
        >
          {/* Left: Logo + primary nav */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 3,
              flexShrink: 0,
            }}
          >
            {/* Logo */}
            <Box
              component={RouterLink}
              to="/"
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                textDecoration: "none",
                color: "#f9fafb",
              }}
            >
              <Box
                sx={{
                  width: 32,
                  height: 32,
                  borderRadius: "999px",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  bgcolor: "#f97316",
                  color: "#020617",
                  boxShadow: "0 0 0 1px rgba(248,250,252,0.05)",
                  overflow: "hidden",
                }}
              >
                {/* Your logo image */}
                <Box
                  component="img"
                  src={soundwaveLogo}
                  alt="SoundWave logo"
                  sx={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover", // or "contain" if logo has transparent bg
                  }}
                />
              </Box>
  
              <Typography
                variant="h4"
                sx={{
                  fontFamily: `"Dancing Script", cursive`,
                  fontWeight: 800,
                  color: "#f9fafb",
                  letterSpacing: 1,
                }}
              >
                SoundWave
              </Typography>
            </Box>
  
            {/* Desktop nav */}
            <Stack
              direction="row"
              spacing={1.5}
              sx={{
                display: { xs: "none", md: "flex" },
              }}
            >
              {navLinks.map((link) => {
                const active = location.pathname === link.to;
                return (
                  <Button
                    key={link.to}
                    component={RouterLink}
                    to={link.to}
                    size="small"
                    sx={{
                      textTransform: "none",
                      borderRadius: 999,
                      fontSize: 13,
                      px: 1.8,
                      py: 0.5,
                      color: active
                        ? "#fefce8"
                        : "rgba(209,213,219,0.85)",
                      bgcolor: active
                        ? alpha(theme.palette.primary.main, 0.18)
                        : "transparent",
                      "&:hover": {
                        bgcolor: active
                          ? alpha(theme.palette.primary.main, 0.25)
                          : "rgba(15,23,42,0.9)",
                      },
                    }}
                  >
                    {link.label}
                  </Button>
                );
              })}
            </Stack>
          </Box>
  
          {/* Center: search */}
          <Box
            sx={{
              flex: 1,
              display: "flex",
              justifyContent: "center",
              px: { xs: 1, md: 2 },
            }}
          >
            <Box
              sx={{
                flex: 1,
                maxWidth: 520,
                display: "flex",
                alignItems: "center",
                px: 2,
                py: 0.6,
                borderRadius: 999,
                bgcolor: alpha("#0f172a", 0.95),
                border: "1px solid rgba(31,41,55,0.9)",
                boxShadow: "0 0 0 1px rgba(15,23,42,0.9)",
                gap: 1,
              }}
            >
              <SearchIcon
                fontSize="small"
                sx={{ color: "rgba(156,163,175,0.9)" }}
              />
              <InputBase
                placeholder="Search tracks, artists, playlists"
                sx={{
                  ml: 0.5,
                  flex: 1,
                  fontSize: 14,
                  color: "#e5e7eb",
                  "&::placeholder": {
                    color: "rgba(148,163,184,0.85)",
                  },
                }}
              />
              {/* Reserved for future filters button */}
              <Box
                sx={{
                  display: { xs: "none", sm: "flex" },
                  alignItems: "center",
                  gap: 0.5,
                  borderRadius: 999,
                  px: 1.2,
                  py: 0.3,
                  bgcolor: "rgba(15,23,42,0.9)",
                  border: "1px solid rgba(31,41,55,0.9)",
                  fontSize: 11,
                  color: "rgba(148,163,184,0.9)",
                }}
              >
                ⌘K
              </Box>
            </Box>
          </Box>
  
          {/* Right: auth + upload */}
          <Stack
            direction="row"
            spacing={1.5}
            alignItems="center"
            sx={{ flexShrink: 0 }}
          >
            {/* Mobile menu icon (for future drawer) */}
            <IconButton
              sx={{
                display: { xs: "inline-flex", md: "none" },
                color: "rgba(209,213,219,0.9)",
              }}
            >
              <MenuIcon />
            </IconButton>
  
            {/* Desktop auth buttons */}
            <Stack
              direction="row"
              spacing={1}
              sx={{ display: { xs: "none", md: "flex" } }}
            >
              <Button
                component={RouterLink}
                to="/signin"
                size="small"
                sx={{
                  textTransform: "none",
                  borderRadius: 999,
                  fontSize: 13,
                  px: 1.8,
                  color: "rgba(209,213,219,0.9)",
                  "&:hover": {
                    bgcolor: "rgba(15,23,42,0.9)",
                  },
                }}
              >
                Sign in
              </Button>
              <Button
                component={RouterLink}
                to="/signup"
                size="small"
                sx={{
                  textTransform: "none",
                  borderRadius: 999,
                  fontSize: 13,
                  px: 1.8,
                  bgcolor: "#f97316",
                  color: "#020617",
                  "&:hover": {
                    bgcolor: "#ea580c",
                  },
                }}
              >
                Sign up
              </Button>
            </Stack>
  
            {/* Upload / Add music */}
            <Button
              component={RouterLink}
              to="/upload"
              size="small"
              startIcon={<AddCircleOutlineIcon sx={{ fontSize: 18 }} />}
              sx={{
                textTransform: "none",
                borderRadius: 999,
                fontSize: 13,
                px: { xs: 1.4, md: 1.8 },
                bgcolor: alpha(theme.palette.primary.main, 0.18),
                color: "#fed7aa",
                border: "1px solid rgba(248,113,22,0.7)",
                "&:hover": {
                  bgcolor: alpha(theme.palette.primary.main, 0.28),
                },
              }}
            >
              Upload
            </Button>
          </Stack>
        </Toolbar>
      </AppBar>
    );
  }
  