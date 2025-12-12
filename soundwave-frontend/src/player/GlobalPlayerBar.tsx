// src/player/GlobalPlayerBar.tsx
import {
    Box,
    IconButton,
    Typography,
    Slider,
    Drawer,
    List,
    ListItemButton,
    ListItemText,
    ListItemAvatar,
    Avatar,
    Tooltip,
  } from "@mui/material";
  import PlayArrowIcon from "@mui/icons-material/PlayArrow";
  import PauseIcon from "@mui/icons-material/Pause";
  import SkipNextIcon from "@mui/icons-material/SkipNext";
  import SkipPreviousIcon from "@mui/icons-material/SkipPrevious";
  import RepeatIcon from "@mui/icons-material/Repeat";
  import RepeatOneIcon from "@mui/icons-material/RepeatOne";
  import QueueMusicIcon from "@mui/icons-material/QueueMusic";
  import { usePlayer } from "./PlayerProvider";
  import { useState } from "react";
  import { useNavigate } from "react-router-dom";
  
  const BACKEND_URL = "http://localhost:8000";
  
  const getMediaUrl = (path?: string | null) => {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://")) return path;
    if (path.startsWith("/media/")) return `${BACKEND_URL}${path}`;
    if (path.startsWith("media/")) return `${BACKEND_URL}/${path}`;
    const trimmed = path.replace(/^\/+/, "");
    return `${BACKEND_URL}/media/${trimmed}`;
  };
  
  export function GlobalPlayerBar() {
    const {
      currentTrack,
      isPlaying,
      duration,
      currentTime,
      togglePlayPause,
      playNext,
      playPrev,
      repeatMode,
      toggleRepeatMode,
      seekTo,
      queue,
      currentIndex,
      playFromQueueIndex,
    } = usePlayer();
  
    const [queueOpen, setQueueOpen] = useState(false);
    const navigate = useNavigate();
  
    if (!currentTrack) {
      return null; // no bar if nothing has ever been played
    }
  
    const handleSeek = (_: Event, value: number | number[]) => {
      if (typeof value === "number") {
        seekTo(value);
      }
    };
  
    const formatTime = (sec: number) => {
      if (!sec || !isFinite(sec)) return "0:00";
      const total = Math.floor(sec);
      const m = Math.floor(total / 60);
      const s = total % 60;
      return `${m}:${s.toString().padStart(2, "0")}`;
    };
  
    const coverSrc = getMediaUrl(currentTrack.coverImage ?? undefined);
  
    return (
      <>
        {/* Bottom bar */}
        <Box
          sx={{
            position: "fixed",
            left: 0,
            right: 0,
            bottom: 0,
            zIndex: (theme) => theme.zIndex.appBar + 1,
            bgcolor: "#020617",
            borderTop: "1px solid rgba(31,41,55,0.9)",
            px: { xs: 1.5, md: 3 },
            py: 1,
            display: "flex",
            alignItems: "center",
            gap: 2,
          }}
        >
          {/* Left: artwork + title */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 1,
              minWidth: 0,
              flexBasis: { xs: "40%", md: "30%" },
            }}
          >
            <Box
              sx={{
                width: 40,
                height: 40,
                borderRadius: 1.5,
                overflow: "hidden",
                bgcolor: "#111827",
                cursor: "pointer",
              }}
              onClick={() => navigate(`/tracks/${currentTrack.id}`)}
            >
              {coverSrc ? (
                <img
                  src={coverSrc}
                  alt={currentTrack.title}
                  style={{
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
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
                    fontSize: 10,
                    color: "#9ca3af",
                  }}
                >
                  No art
                </Box>
              )}
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography
                variant="body2"
                noWrap
                sx={{ color: "#f9fafb", fontWeight: 600 }}
              >
                {currentTrack.title}
              </Typography>
              {currentTrack.owner?.username && (
                <Typography
                  variant="caption"
                  noWrap
                  sx={{ color: "#9ca3af" }}
                >
                  {currentTrack.owner.username}
                </Typography>
              )}
            </Box>
          </Box>
  
          {/* Center: controls + slider */}
          <Box
            sx={{
              flex: 1,
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              gap: 0.5,
              mx: { xs: 0.5, md: 2 },
            }}
          >
            {/* Controls row */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 0.5,
              }}
            >
              <IconButton
                size="small"
                onClick={playPrev}
                sx={{ color: "#e5e7eb" }}
              >
                <SkipPreviousIcon />
              </IconButton>
  
              <IconButton
                onClick={togglePlayPause}
                sx={{
                  bgcolor: "#f97316",
                  "&:hover": { bgcolor: "#ea580c" },
                  color: "#020617",
                  mx: 0.5,
                }}
              >
                {isPlaying ? <PauseIcon /> : <PlayArrowIcon />}
              </IconButton>
  
              <IconButton
                size="small"
                onClick={playNext}
                sx={{ color: "#e5e7eb" }}
              >
                <SkipNextIcon />
              </IconButton>
  
              <IconButton
                size="small"
                onClick={toggleRepeatMode}
                sx={{ color: repeatMode === "off" ? "#6b7280" : "#f97316" }}
              >
                {repeatMode === "one" ? (
                  <RepeatOneIcon fontSize="small" />
                ) : (
                  <RepeatIcon fontSize="small" />
                )}
              </IconButton>
            </Box>
  
            {/* Slider row */}
            <Box
              sx={{
                display: "flex",
                alignItems: "center",
                gap: 1,
                width: "100%",
              }}
            >
              <Typography
                variant="caption"
                sx={{ color: "#9ca3af", minWidth: 40 }}
              >
                {formatTime(currentTime)}
              </Typography>
              <Slider
                size="small"
                min={0}
                max={duration || 0}
                value={Math.min(currentTime, duration || 0)}
                onChange={handleSeek}
                sx={{
                  flex: 1,
                  "& .MuiSlider-thumb": {
                    width: 8,
                    height: 8,
                  },
                  "& .MuiSlider-track": {
                    bgcolor: "#f97316",
                  },
                  "& .MuiSlider-rail": {
                    bgcolor: "#111827",
                  },
                }}
              />
              <Typography
                variant="caption"
                sx={{ color: "#9ca3af", minWidth: 40, textAlign: "right" }}
              >
                {formatTime(duration)}
              </Typography>
            </Box>
          </Box>
  
          {/* Right: queue button */}
          <Box
            sx={{
              display: "flex",
              alignItems: "center",
              gap: 0.5,
            }}
          >
            <Tooltip title="Up next">
              <IconButton
                onClick={() => setQueueOpen(true)}
                sx={{ color: "#e5e7eb" }}
              >
                <QueueMusicIcon />
              </IconButton>
            </Tooltip>
          </Box>
        </Box>
  
        {/* Up next drawer */}
        <Drawer
          anchor="right"
          open={queueOpen}
          onClose={() => setQueueOpen(false)}
          PaperProps={{
            sx: {
              width: 320,
              bgcolor: "#020617",
              color: "#e5e7eb",
              borderLeft: "1px solid rgba(31,41,55,0.9)",
            },
          }}
        >
          <Box sx={{ p: 2, borderBottom: "1px solid rgba(31,41,55,0.9)" }}>
            <Typography variant="subtitle1" sx={{ fontWeight: 700 }}>
              Up next
            </Typography>
            <Typography variant="caption" sx={{ color: "#9ca3af" }}>
              {queue.length} tracks in queue
            </Typography>
          </Box>
          <List dense disablePadding>
            {queue.map((track, idx) => {
              const active = idx === currentIndex;
              const src = getMediaUrl(track.coverImage ?? undefined);
              return (
                <ListItemButton
                  key={track.id + idx}
                  selected={active}
                  onClick={() => playFromQueueIndex(idx)}
                  sx={{
                    py: 1,
                    "&.Mui-selected": {
                      bgcolor: "rgba(15,23,42,0.95)",
                    },
                  }}
                >
                  <ListItemAvatar>
                    <Avatar
                      src={src || undefined}
                      sx={{
                        width: 32,
                        height: 32,
                        bgcolor: "#111827",
                        fontSize: 14,
                      }}
                    >
                      {track.title.charAt(0).toUpperCase()}
                    </Avatar>
                  </ListItemAvatar>
                  <ListItemText
                    primary={
                      <Typography
                        variant="body2"
                        noWrap
                        sx={{
                          color: active ? "#f97316" : "#e5e7eb",
                          fontWeight: active ? 700 : 500,
                        }}
                      >
                        {track.title}
                      </Typography>
                    }
                    secondary={
                      track.owner?.username && (
                        <Typography
                          variant="caption"
                          noWrap
                          sx={{ color: "#9ca3af" }}
                        >
                          {track.owner.username}
                        </Typography>
                      )
                    }
                  />
                </ListItemButton>
              );
            })}
          </List>
        </Drawer>
      </>
    );
  }
  