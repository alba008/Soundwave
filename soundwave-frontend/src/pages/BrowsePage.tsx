import { useMemo, useState } from "react";
import { useQuery } from "urql";
import { useNavigate } from "react-router-dom";
import {
  Box,
  Grid,
  Card,
  CardContent,
  Typography,
  Chip,
  Skeleton,
  TextField,
  Stack,
  Button,
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import MoreVertIcon from "@mui/icons-material/MoreVert";

import { TRACKS_QUERY } from "../graphql/queries";
import {
  usePlayer,
  type PlayerTrack as PlayerTrackType,
} from "../player/PlayerProvider";

/* ---------- Types must match backend & TrackPage ---------- */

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
  likesCount?: number | null;
  commentsCount?: number | null;
  playsCount?: number | null;
  createdAt?: string | null;
};

/* ---------- SAME MEDIA HELPERS AS TrackPage ---------- */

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

/* ---------- UI tokens ---------- */

const PAGE_BG = "#020617";
const CARD_BG = "#020617";
const CARD_BORDER = "rgba(31,41,55,0.9)";
const TEXT_MAIN = "#e5e7eb";
const TEXT_MUTED = "#9ca3af";
const TEXT_SOFT = "#6b7280";
const ACCENT = "#f97316";
const ACCENT_SOFT = "rgba(249,115,22,0.12)";
const CHIP_BG = "rgba(15,23,42,1)";
const CHIP_BORDER = "rgba(148,163,184,0.4)";

function formatDurationFromSeconds(totalSeconds?: number | null): string {
  if (!totalSeconds || totalSeconds <= 0) return "—";
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

/* ---------- Component ---------- */

export default function BrowsePage() {
  const navigate = useNavigate();
  const { playFull, currentTrack, isPlaying, togglePlayPause } = usePlayer();

  const [{ data, fetching, error }] = useQuery<{ tracks: Track[] }>({
    query: TRACKS_QUERY,
  });

  const [search, setSearch] = useState("");
  const [selectedGenre, setSelectedGenre] = useState<string | null>(null);

  const tracks = data?.tracks ?? [];

  /* ---------- Filters ---------- */

  const genres = useMemo(() => {
    const set = new Set<string>();
    tracks.forEach((t) => {
      if (t.genre) set.add(t.genre);
    });
    return Array.from(set).sort();
  }, [tracks]);

  const filteredTracks = useMemo(() => {
    const q = search.trim().toLowerCase();
    return tracks.filter((track) => {
      const matchesSearch =
        !q ||
        track.title.toLowerCase().includes(q) ||
        track.owner.username.toLowerCase().includes(q);
      const matchesGenre =
        !selectedGenre ||
        (track.genre ?? "").toLowerCase() === selectedGenre.toLowerCase();
      return matchesSearch && matchesGenre;
    });
  }, [tracks, search, selectedGenre]);

  /* ---------- Sections ---------- */

  const trendingTracks = useMemo(() => {
    const safePlays = (t: Track) => t.playsCount ?? 0;
    const safeLikes = (t: Track) => t.likesCount ?? 0;
    const arr = [...filteredTracks];
    arr.sort((a, b) => {
      const dp = safePlays(b) - safePlays(a);
      if (dp !== 0) return dp;
      return safeLikes(b) - safeLikes(a);
    });
    return arr.slice(0, 12);
  }, [filteredTracks]);

  const newestTracks = useMemo(() => {
    const safeDate = (t: Track) =>
      t.createdAt ? new Date(t.createdAt).getTime() : 0;
    const arr = [...filteredTracks];
    arr.sort((a, b) => safeDate(b) - safeDate(a));
    return arr.slice(0, 12);
  }, [filteredTracks]);

  const favoriteGenreTracks = useMemo(() => {
    if (filteredTracks.length === 0) return [];

    // Count genres
    const counts = new Map<string, number>();
    filteredTracks.forEach((t) => {
      const g = (t.genre ?? "").trim();
      if (!g) return;
      counts.set(g, (counts.get(g) ?? 0) + 1);
    });

    const sortedGenres = Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([g]) => g);

    if (sortedGenres.length === 0) return [];

    const favoriteSet = new Set(sortedGenres.slice(0, 2)); // top 2 genres
    const selected = filteredTracks.filter((t) =>
      t.genre ? favoriteSet.has(t.genre) : false
    );

    // Remove duplicates and cap size
    const seen = new Set<string>();
    const unique: Track[] = [];
    for (const t of selected) {
      if (!seen.has(t.id)) {
        seen.add(t.id);
        unique.push(t);
      }
      if (unique.length >= 12) break;
    }
    return unique;
  }, [filteredTracks]);

  /* ---------- Player helpers ---------- */

  const makePlayerTrack = (track: Track): PlayerTrackType => ({
    id: track.id,
    title: track.title,
    audioFile: track.audioFile, // raw path – Provider resolves it
    coverImage: track.coverImage ?? null,
    genre: track.genre,
    owner: track.owner,
  });

  const handlePlayClick = (track: Track) => {
    const isThisTrack = currentTrack && currentTrack.id === track.id;
    if (isThisTrack) {
      togglePlayPause();
    } else {
      playFull(makePlayerTrack(track));
    }
  };

  /* ---------- Shared render helpers ---------- */

  const renderSkeletonGrid = () => (
    <Grid container spacing={2.5} mt={0.5}>
      {Array.from({ length: 8 }).map((_, idx) => (
        <Grid item xs={12} sm={6} md={4} lg={3} key={idx}>
          <Card
            sx={{
              bgcolor: CARD_BG,
              borderRadius: 3,
              border: `1px solid ${CARD_BORDER}`,
            }}
          >
            <Skeleton
              variant="rectangular"
              height={170}
              sx={{ borderRadius: 0 }}
            />
            <CardContent>
              <Skeleton width="80%" />
              <Skeleton width="60%" sx={{ mt: 1 }} />
              <Skeleton width="40%" sx={{ mt: 1.5 }} />
            </CardContent>
          </Card>
        </Grid>
      ))}
    </Grid>
  );

  const renderEmptyState = () => (
    <Box
      sx={{
        mt: 8,
        borderRadius: 4,
        border: "1px dashed rgba(148,163,184,0.5)",
        bgcolor: "rgba(15,23,42,0.7)",
        p: 6,
        textAlign: "center",
      }}
    >
      <Typography
        variant="h5"
        sx={{ color: TEXT_MAIN, fontWeight: 600, mb: 1 }}
      >
        No tracks here yet
      </Typography>
      <Typography sx={{ color: TEXT_MUTED, maxWidth: 480, mx: "auto", mb: 3 }}>
        Your browse feed will come alive as artists start uploading.
        For now, you can head back home or upload your first track.
      </Typography>

      <Stack
        direction="row"
        spacing={2}
        justifyContent="center"
        flexWrap="wrap"
      >
        <Button
          onClick={() => navigate("/")}
          variant="contained"
          sx={{
            borderRadius: 999,
            textTransform: "none",
            fontWeight: 600,
            fontSize: 14,
            px: 3,
            py: 0.9,
            background:
              "linear-gradient(135deg, rgba(249,115,22,1), rgba(251,191,36,1))",
            color: "#020617",
            "&:hover": {
              background:
                "linear-gradient(135deg, rgba(251,146,60,1), rgba(252,211,77,1))",
            },
          }}
        >
          Back to Home
        </Button>

        <Button
          onClick={() => navigate("/upload")}
          variant="outlined"
          sx={{
            borderRadius: 999,
            textTransform: "none",
            fontWeight: 500,
            fontSize: 14,
            px: 3,
            py: 0.9,
            borderColor: CARD_BORDER,
            color: TEXT_MAIN,
            bgcolor: "#020617",
            "&:hover": {
              borderColor: ACCENT,
              bgcolor: "rgba(15,23,42,1)",
            },
          }}
        >
          Upload your first track
        </Button>
      </Stack>
    </Box>
  );

  const TrackCard = (track: Track) => {
    const isThisTrack = currentTrack && currentTrack.id === track.id;
    const isThisPlaying = isThisTrack && isPlaying;
    const coverSrc = getCoverSrc(track.coverImage);

    return (
      <Card
        sx={{
          bgcolor: CARD_BG,
          borderRadius: 3,
          border: `1px solid ${
            isThisTrack ? "rgba(249,115,22,0.7)" : CARD_BORDER
          }`,
          overflow: "hidden",
          display: "flex",
          flexDirection: "column",
          height: "100%",
          position: "relative",
          transition:
            "transform 0.15s ease, box-shadow 0.15s ease, border-color 0.15s ease",
          boxShadow: isThisTrack
            ? "0 18px 45px rgba(249,115,22,0.25)"
            : "none",
          "&:hover": {
            transform: "translateY(-2px)",
            boxShadow: "0 18px 45px rgba(15,23,42,0.9)",
            borderColor: "rgba(249,115,22,0.5)",
          },
        }}
      >
        {/* Cover + big play button */}
        <Box
          sx={{ position: "relative", cursor: "pointer" }}
          onClick={() => handlePlayClick(track)}
        >
          {coverSrc ? (
            <Box
              component="img"
              src={coverSrc}
              alt={track.title}
              sx={{
                width: "100%",
                height: 170,
                objectFit: "cover",
                display: "block",
              }}
            />
          ) : (
            <Box
              sx={{
                width: "100%",
                height: 170,
                bgcolor: "#020617",
                backgroundImage:
                  "radial-gradient(circle at top left, #f97316 0, transparent 60%), radial-gradient(circle at bottom right, #4b5563 0, transparent 60%)",
              }}
            />
          )}

          {/* Play / pause circle (NOT a button element) */}
          <Box
            sx={{
              position: "absolute",
              bottom: 12,
              right: 12,
              width: 42,
              height: 42,
              borderRadius: "999px",
              bgcolor: isThisPlaying
                ? "rgba(249,115,22,1)"
                : "rgba(15,23,42,0.9)",
              border: "1px solid rgba(148,163,184,0.7)",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              transition: "background-color 0.2s ease, transform 0.15s ease",
              transform: isThisPlaying ? "scale(1.02)" : "scale(1)",
            }}
          >
            <PlayArrowIcon
              sx={{
                color: "#f9fafb",
                fontSize: 26,
              }}
            />
          </Box>
        </Box>

        {/* Text content */}
        <CardContent
          sx={{
            px: 1.75,
            py: 1.5,
            display: "flex",
            flexDirection: "column",
            gap: 0.5,
            cursor: "pointer",
          }}
          onClick={() => navigate(`/tracks/${track.id}`)}
        >
          <Typography
            noWrap
            sx={{
              fontWeight: 600,
              fontSize: 14,
              color: TEXT_MAIN,
            }}
          >
            {track.title}
          </Typography>

          <Typography
            noWrap
            sx={{
              fontSize: 12,
              color: TEXT_MUTED,
            }}
          >
            {track.owner.username}
          </Typography>

          <Stack
            direction="row"
            spacing={1}
            alignItems="center"
            sx={{ mt: 0.5 }}
          >
            {track.genre && (
              <Chip
                label={track.genre}
                size="small"
                sx={{
                  height: 22,
                  borderRadius: 999,
                  bgcolor: CHIP_BG,
                  border: `1px solid ${CHIP_BORDER}`,
                  color: TEXT_SOFT,
                  fontSize: 11,
                }}
              />
            )}
            <Typography
              sx={{
                ml: "auto",
                fontSize: 11,
                color: TEXT_SOFT,
              }}
            >
              {formatDurationFromSeconds(undefined)}
            </Typography>
          </Stack>
        </CardContent>

        {/* Footer stats */}
        <Box
          sx={{
            px: 1.5,
            py: 1,
            borderTop: `1px solid rgba(31,41,55,0.9)`,
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
          }}
        >
          <Stack direction="row" spacing={1.5} alignItems="center">
            <Stack direction="row" spacing={0.5} alignItems="center">
              <FavoriteBorderIcon sx={{ fontSize: 16, color: TEXT_SOFT }} />
              <Typography sx={{ fontSize: 11, color: TEXT_SOFT }}>
                {track.likesCount ?? 0}
              </Typography>
            </Stack>

            <Stack direction="row" spacing={0.5} alignItems="center">
              <ChatBubbleOutlineIcon sx={{ fontSize: 15, color: TEXT_SOFT }} />
              <Typography sx={{ fontSize: 11, color: TEXT_SOFT }}>
                {track.commentsCount ?? 0}
              </Typography>
            </Stack>

            <Typography
              sx={{
                fontSize: 11,
                color: TEXT_SOFT,
              }}
            >
              {track.playsCount ?? 0} plays
            </Typography>
          </Stack>

          <MoreVertIcon sx={{ fontSize: 18, color: TEXT_SOFT }} />
        </Box>
      </Card>
    );
  };

  /* ---------- Main render ---------- */

  return (
    <Box
      sx={{
        minHeight: "100vh",
        bgcolor: PAGE_BG,
        color: TEXT_MAIN,
        px: { xs: 2.5, md: 4 },
        py: { xs: 2.5, md: 4 },
      }}
    >
      {/* Header + search/genre filters */}
      <Box
        sx={{
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          justifyContent: "space-between",
          alignItems: { xs: "flex-start", md: "center" },
          gap: 2,
          mb: 3,
        }}
      >
        <Box>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 700,
              letterSpacing: 0.4,
              color: "#f9fafb",
            }}
          >
            Browse
          </Typography>
          <Typography sx={{ mt: 0.8, color: TEXT_MUTED, maxWidth: 520 }}>
            Explore new drops, trending sounds, and hidden gems from independent
            artists across the platform.
          </Typography>
        </Box>

        <TextField
          size="small"
          placeholder="Search by track or artist…"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          InputProps={{
            sx: {
              borderRadius: 999,
              bgcolor: "rgba(15,23,42,0.9)",
              color: TEXT_MAIN,
              "& .MuiOutlinedInput-notchedOutline": {
                borderColor: "rgba(148, 163, 184, 0.45)",
              },
              "&:hover .MuiOutlinedInput-notchedOutline": {
                borderColor: "rgba(249,115,22,0.8)",
              },
            },
          }}
          sx={{
            minWidth: { xs: "100%", md: 320 },
          }}
        />
      </Box>

      {/* Genre filters */}
      {genres.length > 0 && (
        <Stack
          direction="row"
          spacing={1}
          flexWrap="wrap"
          sx={{ mb: 3, rowGap: 1 }}
        >
          <Chip
            label="All"
            onClick={() => setSelectedGenre(null)}
            variant={selectedGenre === null ? "filled" : "outlined"}
            sx={{
              borderRadius: 999,
              bgcolor: selectedGenre === null ? ACCENT_SOFT : CHIP_BG,
              borderColor: selectedGenre === null ? ACCENT : CHIP_BORDER,
              color: selectedGenre === null ? "#fed7aa" : TEXT_MUTED,
              fontSize: 12,
            }}
          />
          {genres.map((genre) => {
            const active =
              selectedGenre?.toLowerCase() === genre.toLowerCase();
            return (
              <Chip
                key={genre}
                label={genre}
                onClick={() =>
                  setSelectedGenre(active ? null : genre)
                }
                variant={active ? "filled" : "outlined"}
                sx={{
                  borderRadius: 999,
                  bgcolor: active ? ACCENT_SOFT : CHIP_BG,
                  borderColor: active ? ACCENT : CHIP_BORDER,
                  color: active ? "#fed7aa" : TEXT_MUTED,
                  fontSize: 12,
                }}
              />
            );
          })}
        </Stack>
      )}

      {/* Error */}
      {error && !fetching && (
        <Box
          sx={{
            borderRadius: 3,
            border: "1px solid rgba(248,113,113,0.5)",
            bgcolor: "rgba(30,64,175,0.25)",
            p: 2.5,
            mb: 3,
          }}
        >
          <Typography sx={{ color: "#fecaca", fontWeight: 500 }}>
            Failed to load tracks.
          </Typography>
          <Typography sx={{ color: "#fee2e2", fontSize: 13, mt: 0.5 }}>
            {error.message}
          </Typography>
        </Box>
      )}

      {/* Loading */}
      {fetching && !data && renderSkeletonGrid()}

      {/* Empty */}
      {!fetching &&
        !error &&
        filteredTracks.length === 0 &&
        renderEmptyState()}

      {/* Sections */}
      {!fetching && !error && filteredTracks.length > 0 && (
        <Box sx={{ display: "flex", flexDirection: "column", gap: 4 }}>
          {/* Trending */}
          {trendingTracks.length > 0 && (
            <Box>
              <Typography
                variant="h6"
                sx={{
                  color: "#f9fafb",
                  fontWeight: 600,
                  mb: 1,
                }}
              >
                Trending
              </Typography>
              <Typography
                variant="body2"
                sx={{ color: TEXT_MUTED, mb: 2 }}
              >
                Most played and most loved tracks right now.
              </Typography>

              <Grid container spacing={2.5}>
                {trendingTracks.map((track) => (
                  <Grid key={track.id} item xs={12} sm={6} md={4} lg={3}>
                    {TrackCard(track)}
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}

          {/* New & hot */}
          {newestTracks.length > 0 && (
            <Box>
              <Typography
                variant="h6"
                sx={{
                  color: "#f9fafb",
                  fontWeight: 600,
                  mb: 1,
                }}
              >
                New & hot
              </Typography>
              <Typography
                variant="body2"
                sx={{ color: TEXT_MUTED, mb: 2 }}
              >
                Fresh uploads you might want to catch early.
              </Typography>

              <Grid container spacing={2.5}>
                {newestTracks.map((track) => (
                  <Grid key={track.id} item xs={12} sm={6} md={4} lg={3}>
                    {TrackCard(track)}
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}

          {/* From your favorite genres */}
          {favoriteGenreTracks.length > 0 && (
            <Box>
              <Typography
                variant="h6"
                sx={{
                  color: "#f9fafb",
                  fontWeight: 600,
                  mb: 1,
                }}
              >
                From your favorite genres
              </Typography>
              <Typography
                variant="body2"
                sx={{ color: TEXT_MUTED, mb: 2 }}
              >
                Pulled from the genres you see the most here.
              </Typography>

              <Grid container spacing={2.5}>
                {favoriteGenreTracks.map((track) => (
                  <Grid key={track.id} item xs={12} sm={6} md={4} lg={3}>
                    {TrackCard(track)}
                  </Grid>
                ))}
              </Grid>
            </Box>
          )}
        </Box>
      )}
    </Box>
  );
}
