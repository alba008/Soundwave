// src/pages/TrackPage.tsx
import { useState } from "react";
import { useParams } from "react-router-dom";
import { useQuery } from "urql";
import { TRACK_QUERY } from "../graphql/queries";
import {
  Box,
  Typography,
  Card,
  CardContent,
  Skeleton,
  Chip,
  IconButton,
  Menu,
  MenuItem,
  ListItemIcon,
  ListItemText,
  Slider,
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import PauseIcon from "@mui/icons-material/Pause";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import CloudQueueIcon from "@mui/icons-material/CloudQueue";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import PlaylistAddIcon from "@mui/icons-material/PlaylistAdd";
import QueueMusicIcon from "@mui/icons-material/QueueMusic";
import ShareIcon from "@mui/icons-material/Share";
import FlagIcon from "@mui/icons-material/Flag";
import {
  usePlayer,
  type PlayerTrack as PlayerTrackType,
} from "../player/PlayerProvider";

type Track = {
  id: string;
  title: string;
  description?: string | null;
  genre?: string | null;
  audioFile: string;
  coverImage?: string | null;
  owner: {
    id: string;
    username: string;
  };
};

const BACKEND_URL = "http://localhost:8000";

const getMediaUrl = (path: string) => {
  if (!path) return "";

  if (path.startsWith("http://") || path.startsWith("https://")) {
    return path;
  }
  if (path.startsWith("/media/")) {
    return `${BACKEND_URL}${path}`;
  }
  if (path.startsWith("media/")) {
    return `${BACKEND_URL}/${path}`;
  }
  const trimmed = path.replace(/^\/+/, "");
  return `${BACKEND_URL}/media/${trimmed}`;
};

const getCoverSrc = (coverImage?: string | null) =>
  coverImage ? getMediaUrl(coverImage) : undefined;

export default function TrackPage() {
  const { id } = useParams();
  const [{ data, fetching, error }] = useQuery<{ track: Track | null }>({
    query: TRACK_QUERY,
    variables: { id },
    pause: !id,
  });

  const {
    playFull,
    currentTrack,
    isPlaying,
    addToQueue,
    playNextAfterCurrent,
    currentTime,
    duration,
    togglePlayPause,
    seekTo,
  } = usePlayer();

  const [menuAnchorEl, setMenuAnchorEl] = useState<null | HTMLElement>(null);
  const isMenuOpen = Boolean(menuAnchorEl);

  if (!id) {
    return <Typography sx={{ color: "#e5e7eb" }}>Invalid track ID</Typography>;
  }

  if (fetching) {
    return (
      <Card
        sx={{
          borderRadius: 3,
          bgcolor: "#020617",
          border: "1px solid rgba(31,41,55,0.9)",
        }}
      >
        <CardContent>
          <Skeleton
            variant="rectangular"
            height={260}
            sx={{ mb: 2, borderRadius: 2 }}
          />
          <Skeleton width="60%" />
          <Skeleton width="40%" />
        </CardContent>
      </Card>
    );
  }

  if (error) {
    return (
      <Typography color="error">
        Failed to load track: {error.message}
      </Typography>
    );
  }

  const track = data?.track;

  if (!track) {
    return <Typography sx={{ color: "#e5e7eb" }}>Track not found.</Typography>;
  }

  const coverSrc = getCoverSrc(track.coverImage);

  const albumTitle =
    track.genre && track.genre.trim().length > 0
      ? `${track.genre} Collection`
      : "Singles";
  const popularityTagline = "One of the most replayed tracks this week.";

  // IMPORTANT: use raw paths here (like HomePage)
  const playerTrack: PlayerTrackType = {
    id: track.id,
    title: track.title,
    audioFile: track.audioFile,          // raw, Provider will resolve
    coverImage: track.coverImage ?? null, // raw path or null
    genre: track.genre,
    owner: track.owner,
  };

  const isThisTrack = currentTrack && currentTrack.id === track.id;
  const isThisPlaying = isThisTrack && isPlaying;

  const effectiveCurrentTime = isThisTrack ? currentTime : 0;
  const effectiveDuration = isThisTrack ? duration : 0;

  const handlePlayClick = () => {
    if (isThisTrack) {
      togglePlayPause();
    } else {
      playFull(playerTrack);
    }
  };

  const handleSeekChange = (_: Event, value: number | number[]) => {
    if (!isThisTrack) return;
    if (typeof value === "number") {
      seekTo(value);
    }
  };

  const handleOpenMenu = (event: React.MouseEvent<HTMLElement>) => {
    setMenuAnchorEl(event.currentTarget);
  };

  const handleCloseMenu = () => {
    setMenuAnchorEl(null);
  };

  const handleCopyLink = async () => {
    const url = `${window.location.origin}/tracks/${track.id}`;
    try {
      await navigator.clipboard.writeText(url);
      console.log("Copied track link:", url);
    } catch {
      console.log("Unable to copy link");
    }
    handleCloseMenu();
  };

  const handleAddToQueue = () => {
    addToQueue(playerTrack);
    handleCloseMenu();
  };

  const handlePlayNext = () => {
    playNextAfterCurrent(playerTrack);
    handleCloseMenu();
  };

  const handleAddToPlaylist = () => {
    console.log("Add to playlist (stub) for track:", track.id);
    handleCloseMenu();
  };

  const handleReport = () => {
    console.log("Report track (stub) for track:", track.id);
    handleCloseMenu();
  };

  const formatTime = (sec: number) => {
    if (!sec || !isFinite(sec)) return "0:00";
    const minutes = Math.floor(sec / 60);
    const seconds = Math.floor(sec % 60)
      .toString()
      .padStart(2, "0");
    return `${minutes}:${seconds}`;
  };

  return (
    <Box
      sx={{
        py: 3,
        px: { xs: 2, md: 3 },
        bgcolor: "#050816",
      }}
    >
      {/* Top context / breadcrumb-ish */}
      <Box sx={{ mb: 2, display: "flex", alignItems: "center", gap: 1 }}>
        <CloudQueueIcon sx={{ fontSize: 18, color: "#f97316" }} />
        <Typography variant="body2" sx={{ color: "rgba(156,163,175,0.9)" }}>
          {isThisPlaying ? "Now playing" : "Track"}
        </Typography>
      </Box>

      <Card
        sx={{
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          borderRadius: 3,
          overflow: "hidden",
          bgcolor: "#020617",
          border: "1px solid rgba(31,41,55,0.9)",
        }}
      >
        {/* Artwork */}
        <Box
          sx={{
            width: { xs: "100%", md: 320 },
            height: { xs: 260, md: 320 },
            flexShrink: 0,
            position: "relative",
            bgcolor: "#0f172a",
          }}
        >
          {coverSrc ? (
            <Box
              component="img"
              src={coverSrc}
              alt={track.title}
              sx={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                display: "block",
              }}
            />
          ) : (
            <Box
              sx={{
                width: "100%",
                height: "100%",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#9ca3af",
                fontSize: 13,
              }}
            >
              No cover image
            </Box>
          )}
          {/* Glow overlay */}
          <Box
            sx={{
              position: "absolute",
              inset: 0,
              pointerEvents: "none",
              background:
                "radial-gradient(circle at 10% 10%, rgba(249,115,22,0.35) 0, transparent 50%)",
              mixBlendMode: "screen",
            }}
          />
        </Box>

        {/* Content */}
        <CardContent
          sx={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            p: { xs: 2.5, md: 3 },
            gap: 2,
          }}
        >
          {/* Title + artist + genre + album */}
          <Box>
            <Chip
              label={track.genre || "Unknown genre"}
              size="small"
              sx={{
                bgcolor: "rgba(31,41,55,0.85)",
                color: "#e5e7eb",
                mb: 1.5,
                textTransform: "uppercase",
                fontSize: 10,
                letterSpacing: 0.8,
              }}
            />
            <Typography
              variant="h4"
              sx={{
                fontWeight: 800,
                color: "#f9fafb",
                mb: 0.5,
                lineHeight: 1.15,
              }}
            >
              {track.title}
            </Typography>
            <Typography
              variant="subtitle1"
              sx={{
                color: "rgba(156,163,175,0.95)",
              }}
            >
              by{" "}
              <Box component="span" sx={{ color: "#e5e7eb", fontWeight: 600 }}>
                {track.owner.username}
              </Box>
            </Typography>

            {/* Album + popularity */}
            <Box sx={{ mt: 1.5, display: "flex", flexWrap: "wrap", gap: 1 }}>
              <Chip
                label={`From album · ${albumTitle}`}
                size="small"
                sx={{
                  bgcolor: "rgba(15,23,42,0.9)",
                  color: "#e5e7eb",
                  fontSize: 11,
                }}
              />
              <Chip
                label="Popular right now"
                size="small"
                sx={{
                  bgcolor: "rgba(249,115,22,0.15)",
                  color: "#fed7aa",
                  border: "1px solid rgba(249,115,22,0.7)",
                  fontSize: 11,
                }}
              />
            </Box>

            <Typography
              variant="body2"
              sx={{
                color: "#9ca3af",
                mt: 0.5,
              }}
            >
              {popularityTagline}
            </Typography>
          </Box>

          {/* Player + actions */}
          <Box
            sx={{
              bgcolor: "#020617",
              borderRadius: 2,
              border: "1px solid rgba(31,41,55,0.9)",
              px: 2,
              py: 1.5,
              display: "flex",
              flexDirection: "column",
              gap: 1.5,
            }}
          >
            {/* Play + waveform + menu */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1.5,
              }}
            >
              <IconButton
                sx={{
                  bgcolor: "#f97316",
                  "&:hover": { bgcolor: "#ea580c" },
                  color: "#020617",
                }}
                onClick={handlePlayClick}
              >
                {isThisPlaying ? <PauseIcon /> : <PlayArrowIcon />}
              </IconButton>

              <Box
                sx={{
                  flex: 1,
                  display: "flex",
                  alignItems: "flex-end",
                  gap: 0.35,
                  maxWidth: 420,
                }}
              >
                {Array.from({ length: 40 }).map((_, i) => (
                  <Box
                    key={i}
                    sx={{
                      width: 3,
                      borderRadius: 1,
                      height: 6 + ((i * 9) % 32),
                      bgcolor:
                        i < 10
                          ? "rgba(249,115,22,0.9)"
                          : "rgba(148,163,184,0.75)",
                    }}
                  />
                ))}
              </Box>

              <IconButton
                sx={{ color: "#9ca3af" }}
                onClick={handleOpenMenu}
              >
                <MoreVertIcon />
              </IconButton>
            </Box>

            {/* REAL progress bar */}
            <Box
              sx={{
                mt: 0.5,
                display: "flex",
                alignItems: "center",
                gap: 1,
              }}
            >
              <Typography
                variant="caption"
                sx={{ color: "#9ca3af", minWidth: 40 }}
              >
                {formatTime(effectiveCurrentTime)}
              </Typography>
              <Slider
                size="small"
                min={0}
                max={effectiveDuration || 0}
                value={Math.min(
                  effectiveCurrentTime,
                  effectiveDuration || 0
                )}
                onChange={handleSeekChange}
                sx={{
                  flex: 1,
                  "& .MuiSlider-track": {
                    color: "#f97316",
                  },
                  "& .MuiSlider-rail": {
                    color: "rgba(31,41,55,0.9)",
                  },
                  "& .MuiSlider-thumb": {
                    color: "#f97316",
                    width: 10,
                    height: 10,
                  },
                }}
              />
              <Typography
                variant="caption"
                sx={{ color: "#9ca3af", minWidth: 40, textAlign: "right" }}
              >
                {formatTime(effectiveDuration)}
              </Typography>
            </Box>

            {/* Social / meta row */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                flexWrap: "wrap",
                gap: 1,
              }}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 1.5,
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 0.5,
                    color: "#e5e7eb",
                    fontSize: 13,
                  }}
                >
                  <FavoriteBorderIcon sx={{ fontSize: 18 }} />
                  <Typography variant="body2" sx={{ color: "#e5e7eb" }}>
                    Like
                  </Typography>
                </Box>
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 0.5,
                    color: "#e5e7eb",
                    fontSize: 13,
                  }}
                >
                  <ChatBubbleOutlineIcon sx={{ fontSize: 18 }} />
                  <Typography variant="body2" sx={{ color: "#e5e7eb" }}>
                    Comment
                  </Typography>
                </Box>
              </Box>

              <Typography variant="caption" sx={{ color: "#6b7280" }}>
                Uploaded by {track.owner.username}
              </Typography>
            </Box>
          </Box>

          {/* Description */}
          {track.description && (
            <Box sx={{ mt: 1 }}>
              <Typography
                variant="subtitle2"
                sx={{ color: "#e5e7eb", mb: 0.5 }}
              >
                About this track
              </Typography>
              <Typography
                variant="body2"
                sx={{
                  color: "#9ca3af",
                  whiteSpace: "pre-line",
                }}
              >
                {track.description}
              </Typography>
            </Box>
          )}
        </CardContent>
      </Card>

      {/* More options menu */}
      <Menu
        anchorEl={menuAnchorEl}
        open={isMenuOpen}
        onClose={handleCloseMenu}
        PaperProps={{
          sx: {
            bgcolor: "#020617",
            color: "#e5e7eb",
            border: "1px solid rgba(31,41,55,0.9)",
          },
        }}
      >
        <MenuItem onClick={handleAddToQueue}>
          <ListItemIcon>
            <QueueMusicIcon sx={{ color: "#f97316", fontSize: 20 }} />
          </ListItemIcon>
          <ListItemText primary="Add to queue" />
        </MenuItem>
        <MenuItem onClick={handlePlayNext}>
          <ListItemIcon>
            <QueueMusicIcon sx={{ color: "#f97316", fontSize: 20 }} />
          </ListItemIcon>
          <ListItemText primary="Play next" />
        </MenuItem>
        <MenuItem onClick={handleAddToPlaylist}>
          <ListItemIcon>
            <PlaylistAddIcon sx={{ color: "#f97316", fontSize: 20 }} />
          </ListItemIcon>
          <ListItemText primary="Add to playlist" />
        </MenuItem>
        <MenuItem onClick={handleCopyLink}>
          <ListItemIcon>
            <ShareIcon sx={{ color: "#f97316", fontSize: 20 }} />
          </ListItemIcon>
          <ListItemText primary="Copy track link" />
        </MenuItem>
        <MenuItem onClick={handleReport}>
          <ListItemIcon>
            <FlagIcon sx={{ color: "#f97316", fontSize: 20 }} />
          </ListItemIcon>
          <ListItemText primary="Report track" />
        </MenuItem>
      </Menu>
    </Box>
  );
}
