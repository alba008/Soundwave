// src/pages/LibraryPage.tsx
import { useMemo, useState } from "react";
import {
  Box,
  Typography,
  Stack,
  Card,
  CardContent,
  CardMedia,
  Avatar,
  Chip,
  IconButton,
  Button,
  Divider,
  Grid,
  Tabs,
  Tab,
  Tooltip,
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  TextField,
  FormControlLabel,
  Switch,
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import MoreVertIcon from "@mui/icons-material/MoreVert";
import FavoriteIcon from "@mui/icons-material/Favorite";
import QueueMusicIcon from "@mui/icons-material/QueueMusic";
import LibraryMusicIcon from "@mui/icons-material/LibraryMusic";
import HistoryIcon from "@mui/icons-material/History";
import ShuffleIcon from "@mui/icons-material/Shuffle";
import PlaylistRemoveIcon from "@mui/icons-material/PlaylistRemove";

import { useQuery, useMutation } from "urql";
import { LIBRARY_QUERY } from "../graphql/queries";
import {
  CREATE_PLAYLIST_MUTATION,
  UNLIKE_TRACK_MUTATION,
} from "../graphql/mutations";
import {
  usePlayer,
  type PlayerTrack as PlayerTrackType,
} from "../player/PlayerProvider";

const PAGE_BG = "#020617";
const CARD_BG = "#020617";
const CARD_BORDER = "rgba(31,41,55,0.9)";
const TEXT_MAIN = "#e5e7eb";
const TEXT_MUTED = "#9ca3af";
const TEXT_SOFT = "#6b7280";
const ACCENT = "#f97316";
const CHIP_BG = "rgba(15,23,42,1)";
const CHIP_BORDER = "rgba(148,163,184,0.4)";

type Playlist = {
  id: string;
  name: string;
  description?: string | null;
  coverImage?: string | null;
  trackCount: number;
  durationLabel: string;
  isPublic?: boolean | null;
};

type LibraryTrack = {
  id: string;
  title: string;
  genre?: string | null;
  audioFile: string;
  coverImage?: string | null;
  owner: {
    id: string;
    username: string;
  };
  playsCount?: number | null;
  likedAt?: string | null; // for likedTracks
  lastPlayedAt?: string | null; // for history
};

type LibraryData = {
  myPlaylists: Playlist[];
  likedTracks: LibraryTrack[];
  listeningHistory: LibraryTrack[];
};

const BACKEND_URL = "http://localhost:8000";

// from TrackPage logic
const getMediaUrl = (path: string) => {
  if (!path) return "";
  if (path.startsWith("http://") || path.startsWith("https://")) return path;
  if (path.startsWith("/media/")) return `${BACKEND_URL}${path}`;
  if (path.startsWith("media/")) return `${BACKEND_URL}/${path}`;
  const trimmed = path.replace(/^\/+/, "");
  return `${BACKEND_URL}/media/${trimmed}`;
};

const getCoverSrc = (coverImage?: string | null) =>
  coverImage ? getMediaUrl(coverImage) : undefined;

/* -------- Player helpers -------- */

const makePlayerTrack = (track: LibraryTrack): PlayerTrackType => ({
  id: track.id,
  title: track.title,
  audioFile: track.audioFile,
  coverImage: track.coverImage ?? null,
  genre: track.genre,
  owner: track.owner,
});

const playAllTracks = (
  tracks: LibraryTrack[],
  opts: { shuffle?: boolean },
  player: {
    playFull: (t: PlayerTrackType) => void;
    addToQueue: (t: PlayerTrackType) => void;
  }
) => {
  if (!tracks || tracks.length === 0) return;

  const list = [...tracks];
  if (opts.shuffle) {
    // Fisher–Yates
    for (let i = list.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [list[i], list[j]] = [list[j], list[i]];
    }
  }

  const [first, ...rest] = list;
  player.playFull(makePlayerTrack(first));
  rest.forEach((t) => player.addToQueue(makePlayerTrack(t)));
};

/* -------- Playlist Card -------- */

function PlaylistCard({ playlist }: { playlist: Playlist }) {
  const cover = getCoverSrc(playlist.coverImage);

  return (
    <Card
      sx={{
        bgcolor: CARD_BG,
        borderRadius: 3,
        border: `1px solid ${CARD_BORDER}`,
        overflow: "hidden",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        position: "relative",
        transition: "transform 0.15s ease, box-shadow 0.15s ease",
        "&:hover": {
          transform: "translateY(-2px)",
          boxShadow: "0 18px 45px rgba(15,23,42,0.9)",
          borderColor: "rgba(249,115,22,0.5)",
        },
      }}
    >
      {/* Cover */}
      <Box sx={{ position: "relative", cursor: "pointer" }}>
        {cover ? (
          <CardMedia
            component="img"
            image={cover}
            alt={playlist.name}
            sx={{ height: 150, objectFit: "cover" }}
          />
        ) : (
          <Box
            sx={{
              height: 150,
              bgcolor: "#020617",
              backgroundImage:
                "radial-gradient(circle at top left, #f97316 0, transparent 55%), radial-gradient(circle at bottom right, #4b5563 0, transparent 60%)",
            }}
          />
        )}

        {/* Play badge (visual) */}
        <Box
          sx={{
            position: "absolute",
            bottom: 12,
            right: 12,
            width: 40,
            height: 40,
            borderRadius: "999px",
            bgcolor: "rgba(15,23,42,0.9)",
            border: "1px solid rgba(148,163,184,0.7)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <PlayArrowIcon sx={{ color: "#f9fafb", fontSize: 26 }} />
        </Box>
      </Box>

      {/* Content */}
      <CardContent
        sx={{
          flex: 1,
          display: "flex",
          flexDirection: "column",
          gap: 0.75,
          px: 1.75,
          py: 1.5,
        }}
      >
        <Typography
          noWrap
          sx={{ color: TEXT_MAIN, fontWeight: 600, fontSize: 14 }}
        >
          {playlist.name}
        </Typography>
        {playlist.description && (
          <Typography
            sx={{
              color: TEXT_MUTED,
              fontSize: 12,
              overflow: "hidden",
              textOverflow: "ellipsis",
              display: "-webkit-box",
              WebkitLineClamp: 2,
              WebkitBoxOrient: "vertical",
            }}
          >
            {playlist.description}
          </Typography>
        )}

        <Stack
          direction="row"
          alignItems="center"
          justifyContent="space-between"
          sx={{ mt: 0.5 }}
        >
          <Typography sx={{ fontSize: 11, color: TEXT_SOFT }}>
            {playlist.trackCount} tracks · {playlist.durationLabel}
          </Typography>

          {playlist.isPublic && (
            <Chip
              label="Public"
              size="small"
              sx={{
                height: 20,
                borderRadius: 999,
                bgcolor: CHIP_BG,
                border: `1px solid ${CHIP_BORDER}`,
                color: TEXT_SOFT,
                fontSize: 10,
              }}
            />
          )}
        </Stack>
      </CardContent>
    </Card>
  );
}

/* -------- Track row (used for liked + history) -------- */

function TrackRow({
  track,
  onPlay,
  onUnlike,
  showUnlike,
}: {
  track: LibraryTrack;
  onPlay: () => void;
  onUnlike?: () => void;
  showUnlike?: boolean;
}) {
  const cover = getCoverSrc(track.coverImage);

  return (
    <Box
      sx={{
        display: "flex",
        alignItems: "center",
        gap: 1.5,
        px: 1.5,
        py: 1,
        borderRadius: 2,
        bgcolor: "rgba(15,23,42,0.6)",
        border: "1px solid rgba(31,41,55,0.9)",
        "&:hover": {
          borderColor: "rgba(249,115,22,0.6)",
          bgcolor: "rgba(15,23,42,0.9)",
        },
        cursor: "pointer",
      }}
      onClick={onPlay}
    >
      {/* Cover / avatar */}
      <Box
        sx={{
          width: 44,
          height: 44,
          borderRadius: 1.5,
          bgcolor: "#020617",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          overflow: "hidden",
          flexShrink: 0,
          position: "relative",
        }}
      >
        {cover ? (
          <CardMedia
            component="img"
            image={cover}
            alt={track.title}
            sx={{ width: "100%", height: "100%", objectFit: "cover" }}
          />
        ) : (
          <Avatar
            sx={{
              width: 32,
              height: 32,
              bgcolor: "rgba(249,115,22,0.15)",
              color: "#fed7aa",
              fontSize: 14,
            }}
          >
            {track.title.charAt(0).toUpperCase()}
          </Avatar>
        )}

        {/* Tiny play circle (visual only – click handled on parent) */}
        <Box
          sx={{
            position: "absolute",
            bottom: 4,
            right: 4,
            width: 18,
            height: 18,
            borderRadius: "999px",
            bgcolor: "rgba(15,23,42,0.95)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
          }}
        >
          <PlayArrowIcon sx={{ color: "#f9fafb", fontSize: 14 }} />
        </Box>
      </Box>

      {/* Text */}
      <Box sx={{ flex: 1, minWidth: 0 }}>
        <Typography
          noWrap
          sx={{ color: TEXT_MAIN, fontSize: 14, fontWeight: 500 }}
        >
          {track.title}
        </Typography>
        <Typography
          noWrap
          sx={{ color: TEXT_MUTED, fontSize: 12, mt: 0.2 }}
        >
          {track.owner.username} {track.genre && "· " + track.genre}
        </Typography>
      </Box>

      {/* Meta + actions */}
      <Stack
        direction="row"
        alignItems="center"
        gap={2}
        sx={{ minWidth: 150, justifyContent: "flex-end" }}
      >
        {track.playsCount != null && (
          <Typography sx={{ fontSize: 11, color: TEXT_SOFT }}>
            {track.playsCount.toLocaleString()} plays
          </Typography>
        )}

        {track.likedAt && (
          <Typography sx={{ fontSize: 11, color: TEXT_SOFT }}>
            {track.likedAt}
          </Typography>
        )}

        {track.lastPlayedAt && (
          <Typography sx={{ fontSize: 11, color: TEXT_SOFT }}>
            {track.lastPlayedAt}
          </Typography>
        )}

        {showUnlike && onUnlike && (
          <Tooltip title="Remove from liked">
            <IconButton
              size="small"
              onClick={(e) => {
                e.stopPropagation();
                onUnlike();
              }}
            >
              <PlaylistRemoveIcon
                sx={{ fontSize: 18, color: TEXT_SOFT }}
              />
            </IconButton>
          </Tooltip>
        )}

        <Tooltip title="More options">
          <IconButton
            size="small"
            onClick={(e) => e.stopPropagation()}
          >
            <MoreVertIcon sx={{ fontSize: 18, color: TEXT_SOFT }} />
          </IconButton>
        </Tooltip>
      </Stack>
    </Box>
  );
}

/* -------- Grouping helpers for History -------- */

type HistoryGroupKey = "today" | "yesterday" | "week" | "older";

const groupHistory = (tracks: LibraryTrack[]): Record<HistoryGroupKey, LibraryTrack[]> => {
  const now = new Date();
  const dayMs = 24 * 60 * 60 * 1000;

  const groups: Record<HistoryGroupKey, LibraryTrack[]> = {
    today: [],
    yesterday: [],
    week: [],
    older: [],
  };

  tracks.forEach((t) => {
    if (!t.lastPlayedAt) {
      groups.older.push(t);
      return;
    }
    const d = new Date(t.lastPlayedAt);
    const diffDays = Math.floor(
      (now.getTime() - d.getTime()) / dayMs
    );
    if (diffDays <= 0) groups.today.push(t);
    else if (diffDays === 1) groups.yesterday.push(t);
    else if (diffDays < 7) groups.week.push(t);
    else groups.older.push(t);
  });

  return groups;
};

/* -------- Main Library Page -------- */

export default function LibraryPage() {
  const [tab, setTab] = useState<
    "overview" | "playlists" | "liked" | "history"
  >("overview");

  const {
    playFull,
    addToQueue,
  } = usePlayer();

  const [{ data, fetching, error }, reexecuteQuery] = useQuery<{
    library: LibraryData;
  }>({
    query: LIBRARY_QUERY,
    requestPolicy: "cache-and-network",
  });

  const [, createPlaylist] = useMutation(CREATE_PLAYLIST_MUTATION);
  const [, unlikeTrack] = useMutation(UNLIKE_TRACK_MUTATION);

  const handleTabChange = (_: React.SyntheticEvent, value: string) => {
    setTab(value as any);
  };

  const library = (data as any)?.myPlaylists
    ? (data as any as LibraryData)
    : (data?.library as LibraryData | undefined);

  const myPlaylists = library?.myPlaylists ?? [];
  const likedTracks = library?.likedTracks ?? [];
  const listeningHistory = library?.listeningHistory ?? [];

  const playerApi = { playFull, addToQueue };

  /* ---- New playlist dialog ---- */

  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newName, setNewName] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [isPublic, setIsPublic] = useState(true);

  const handleCreatePlaylist = async () => {
    if (!newName.trim()) return;
    const variables = {
      name: newName.trim(),
      description: newDescription.trim() || null,
      isPublic,
    };
    const result = await createPlaylist(variables);
    if (!result.error) {
      setIsDialogOpen(false);
      setNewName("");
      setNewDescription("");
      // refresh library
      reexecuteQuery({ requestPolicy: "network-only" });
    }
  };

  const handleUnlike = async (trackId: string) => {
    const result = await unlikeTrack({ trackId });
    if (!result.error) {
      reexecuteQuery({ requestPolicy: "network-only" });
    }
  };

  const historyGrouped = useMemo(
    () => groupHistory(listeningHistory),
    [listeningHistory]
  );

  const renderHistorySection = (
    label: string,
    tracks: LibraryTrack[]
  ) => {
    if (tracks.length === 0) return null;
    return (
      <Box sx={{ mb: 2.5 }}>
        <Typography
          sx={{
            color: TEXT_MAIN,
            fontWeight: 600,
            fontSize: 13,
            mb: 1,
          }}
        >
          {label}
        </Typography>
        <Stack spacing={1.2}>
          {tracks.map((t) => (
            <TrackRow
              key={t.id}
              track={t}
              onPlay={() =>
                playFull(makePlayerTrack(t))
              }
            />
          ))}
        </Stack>
      </Box>
    );
  };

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
      {/* Header */}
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
          <Stack direction="row" spacing={1} alignItems="center">
            <LibraryMusicIcon sx={{ fontSize: 22, color: "#f97316" }} />
            <Typography
              variant="h4"
              sx={{
                fontWeight: 700,
                letterSpacing: 0.4,
                color: "#f9fafb",
              }}
            >
              Your Library
            </Typography>
          </Stack>

          <Typography sx={{ mt: 0.8, color: TEXT_MUTED, maxWidth: 520 }}>
            All your playlists, liked tracks, and listening history in one
            place. Curate your sound the way you like it.
          </Typography>
        </Box>

        <Stack direction="row" spacing={1.5}>
          <Button
            startIcon={<QueueMusicIcon />}
            variant="outlined"
            onClick={() => setIsDialogOpen(true)}
            sx={{
              borderRadius: 999,
              textTransform: "none",
              fontWeight: 500,
              fontSize: 13,
              borderColor: "rgba(148,163,184,0.7)",
              color: TEXT_MAIN,
              bgcolor: "#020617",
              "&:hover": {
                borderColor: ACCENT,
                bgcolor: "rgba(15,23,42,1)",
              },
            }}
          >
            New playlist
          </Button>
          <Button
            startIcon={<FavoriteIcon />}
            variant="contained"
            sx={{
              borderRadius: 999,
              textTransform: "none",
              fontWeight: 600,
              fontSize: 13,
              background:
                "linear-gradient(135deg, rgba(249,115,22,1), rgba(252,211,77,1))",
              color: "#020617",
              "&:hover": {
                background:
                  "linear-gradient(135deg, rgba(251,146,60,1), rgba(254,240,138,1))",
              },
            }}
            onClick={() => setTab("liked")}
          >
            Liked tracks
          </Button>
        </Stack>
      </Box>

      {/* Tabs */}
      <Box sx={{ mb: 3, borderBottom: "1px solid rgba(31,41,55,0.9)" }}>
        <Tabs
          value={tab}
          onChange={handleTabChange}
          variant="scrollable"
          scrollButtons="auto"
          sx={{
            minHeight: 40,
            "& .MuiTab-root": {
              textTransform: "none",
              fontSize: 13,
              color: TEXT_MUTED,
              minHeight: 40,
            },
            "& .Mui-selected": {
              color: "#f9fafb !important",
            },
            "& .MuiTabs-indicator": {
              backgroundColor: ACCENT,
              height: 2,
            },
          }}
        >
          <Tab
            label={
              <Stack direction="row" alignItems="center" spacing={0.7}>
                <LibraryMusicIcon sx={{ fontSize: 16 }} />
                <span>Overview</span>
              </Stack>
            }
            value="overview"
          />
          <Tab
            label={
              <Stack direction="row" alignItems="center" spacing={0.7}>
                <QueueMusicIcon sx={{ fontSize: 16 }} />
                <span>Playlists</span>
              </Stack>
            }
            value="playlists"
          />
          <Tab
            label={
              <Stack direction="row" alignItems="center" spacing={0.7}>
                <FavoriteIcon sx={{ fontSize: 16 }} />
                <span>Liked tracks</span>
              </Stack>
            }
            value="liked"
          />
          <Tab
            label={
              <Stack direction="row" alignItems="center" spacing={0.7}>
                <HistoryIcon sx={{ fontSize: 16 }} />
                <span>History</span>
              </Stack>
            }
            value="history"
          />
        </Tabs>
      </Box>

      {/* Loading / error */}
      {fetching && !data && (
        <Typography sx={{ color: TEXT_MUTED, fontSize: 13 }}>
          Loading your library...
        </Typography>
      )}

      {error && (
        <Typography sx={{ color: "#fecaca", fontSize: 13, mb: 2 }}>
          Failed to load your library: {error.message}
        </Typography>
      )}

      {!fetching && !error && !library && (
        <Typography sx={{ color: TEXT_MUTED, fontSize: 13 }}>
          No library data available yet.
        </Typography>
      )}

      {library && (
        <>
          {/* OVERVIEW */}
          {tab === "overview" && (
            <Stack spacing={4}>
              {/* Top row: playlists + quick stats */}
              <Grid container spacing={3}>
                <Grid item xs={12} md={8}>
                  <Typography
                    variant="subtitle1"
                    sx={{ color: TEXT_MAIN, fontWeight: 600, mb: 1 }}
                  >
                    Pinned playlists
                  </Typography>
                  {myPlaylists.length === 0 ? (
                    <Typography sx={{ color: TEXT_MUTED, fontSize: 13 }}>
                      You haven&apos;t created any playlists yet.
                    </Typography>
                  ) : (
                    <Grid container spacing={2}>
                      {myPlaylists.slice(0, 4).map((pl) => (
                        <Grid key={pl.id} item xs={12} sm={6}>
                          <PlaylistCard playlist={pl} />
                        </Grid>
                      ))}
                    </Grid>
                  )}
                </Grid>

                <Grid item xs={12} md={4}>
                  <Typography
                    variant="subtitle1"
                    sx={{ color: TEXT_MAIN, fontWeight: 600, mb: 1 }}
                  >
                    Quick stats
                  </Typography>
                  <Card
                    sx={{
                      bgcolor: CARD_BG,
                      borderRadius: 3,
                      border: `1px solid ${CARD_BORDER}`,
                      p: 2,
                    }}
                  >
                    <Stack spacing={1.5}>
                      <Stack direction="row" justifyContent="space-between">
                        <Typography sx={{ color: TEXT_MUTED, fontSize: 13 }}>
                          Playlists
                        </Typography>
                        <Typography
                          sx={{ color: TEXT_MAIN, fontWeight: 600 }}
                        >
                          {myPlaylists.length}
                        </Typography>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between">
                        <Typography sx={{ color: TEXT_MUTED, fontSize: 13 }}>
                          Liked tracks
                        </Typography>
                        <Typography
                          sx={{ color: TEXT_MAIN, fontWeight: 600 }}
                        >
                          {likedTracks.length}
                        </Typography>
                      </Stack>
                      <Stack direction="row" justifyContent="space-between">
                        <Typography sx={{ color: TEXT_MUTED, fontSize: 13 }}>
                          Recently played
                        </Typography>
                        <Typography
                          sx={{ color: TEXT_MAIN, fontWeight: 600 }}
                        >
                          {listeningHistory.length}
                        </Typography>
                      </Stack>
                    </Stack>

                    <Divider
                      sx={{ my: 2, borderColor: "rgba(31,41,55,0.9)" }}
                    />

                    <Typography sx={{ color: TEXT_SOFT, fontSize: 11 }}>
                      Tip: you can pin your favorite playlists or build
                      auto-queues from your liked tracks.
                    </Typography>
                  </Card>
                </Grid>
              </Grid>

              {/* Liked tracks preview */}
              <Box>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  mb={1.5}
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <FavoriteIcon sx={{ fontSize: 18, color: "#f97316" }} />
                    <Typography
                      variant="subtitle1"
                      sx={{ color: TEXT_MAIN, fontWeight: 600 }}
                    >
                      Liked tracks
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={1}>
                    <Button
                      size="small"
                      startIcon={<PlayArrowIcon />}
                      sx={{
                        textTransform: "none",
                        fontSize: 12,
                        color: "#f97316",
                      }}
                      onClick={() =>
                        playAllTracks(likedTracks, { shuffle: false }, playerApi)
                      }
                    >
                      Play all
                    </Button>
                    <Button
                      size="small"
                      startIcon={<ShuffleIcon />}
                      sx={{
                        textTransform: "none",
                        fontSize: 12,
                        color: "#f97316",
                      }}
                      onClick={() =>
                        playAllTracks(likedTracks, { shuffle: true }, playerApi)
                      }
                    >
                      Shuffle
                    </Button>
                    <Button
                      size="small"
                      sx={{
                        textTransform: "none",
                        fontSize: 12,
                        color: "#f97316",
                      }}
                      onClick={() => setTab("liked")}
                    >
                      View all
                    </Button>
                  </Stack>
                </Stack>

                <Stack spacing={1.2}>
                  {likedTracks.slice(0, 5).map((t) => (
                    <TrackRow
                      key={t.id}
                      track={t}
                      onPlay={() => playFull(makePlayerTrack(t))}
                      showUnlike
                      onUnlike={() => handleUnlike(t.id)}
                    />
                  ))}
                  {likedTracks.length === 0 && (
                    <Typography sx={{ color: TEXT_MUTED, fontSize: 13 }}>
                      When you like tracks, they&apos;ll show up here.
                    </Typography>
                  )}
                </Stack>
              </Box>

              {/* History preview */}
              <Box>
                <Stack
                  direction="row"
                  alignItems="center"
                  justifyContent="space-between"
                  mb={1.5}
                >
                  <Stack direction="row" spacing={1} alignItems="center">
                    <HistoryIcon sx={{ fontSize: 18, color: "#f97316" }} />
                    <Typography
                      variant="subtitle1"
                      sx={{ color: TEXT_MAIN, fontWeight: 600 }}
                    >
                      Listening history
                    </Typography>
                  </Stack>
                  <Stack direction="row" spacing={1}>
                    <Button
                      size="small"
                      startIcon={<PlayArrowIcon />}
                      sx={{
                        textTransform: "none",
                        fontSize: 12,
                        color: "#f97316",
                      }}
                      onClick={() =>
                        playAllTracks(
                          listeningHistory,
                          { shuffle: false },
                          playerApi
                        )
                      }
                    >
                      Play all
                    </Button>
                    <Button
                      size="small"
                      startIcon={<ShuffleIcon />}
                      sx={{
                        textTransform: "none",
                        fontSize: 12,
                        color: "#f97316",
                      }}
                      onClick={() =>
                        playAllTracks(
                          listeningHistory,
                          { shuffle: true },
                          playerApi
                        )
                      }
                    >
                      Shuffle
                    </Button>
                    <Button
                      size="small"
                      sx={{
                        textTransform: "none",
                        fontSize: 12,
                        color: "#f97316",
                      }}
                      onClick={() => setTab("history")}
                    >
                      View all
                    </Button>
                  </Stack>
                </Stack>

                <Stack spacing={1.2}>
                  {listeningHistory.slice(0, 5).map((t) => (
                    <TrackRow
                      key={t.id}
                      track={t}
                      onPlay={() => playFull(makePlayerTrack(t))}
                    />
                  ))}
                  {listeningHistory.length === 0 && (
                    <Typography sx={{ color: TEXT_MUTED, fontSize: 13 }}>
                      Your listening history will show up here.
                    </Typography>
                  )}
                </Stack>
              </Box>
            </Stack>
          )}

          {/* PLAYLISTS TAB */}
          {tab === "playlists" && (
            <Box>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                mb={1.5}
              >
                <Typography
                  variant="subtitle1"
                  sx={{ color: TEXT_MAIN, fontWeight: 600 }}
                >
                  All playlists
                </Typography>
                <Stack direction="row" spacing={1}>
                  {/* Could add Play all / Shuffle across all playlists later */}
                </Stack>
              </Stack>

              {myPlaylists.length === 0 ? (
                <Typography sx={{ color: TEXT_MUTED, fontSize: 13 }}>
                  No playlists yet. Create your first playlist to get started.
                </Typography>
              ) : (
                <Grid container spacing={2.5}>
                  {myPlaylists.map((pl) => (
                    <Grid key={pl.id} item xs={12} sm={6} md={4} lg={3}>
                      <PlaylistCard playlist={pl} />
                    </Grid>
                  ))}
                </Grid>
              )}
            </Box>
          )}

          {/* LIKED TAB */}
          {tab === "liked" && (
            <Box>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                mb={1.5}
              >
                <Typography
                  variant="subtitle1"
                  sx={{ color: TEXT_MAIN, fontWeight: 600 }}
                >
                  All liked tracks
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Button
                    size="small"
                    startIcon={<PlayArrowIcon />}
                    sx={{
                      textTransform: "none",
                      fontSize: 12,
                      color: "#f97316",
                    }}
                    onClick={() =>
                      playAllTracks(
                        likedTracks,
                        { shuffle: false },
                        playerApi
                      )
                    }
                  >
                    Play all
                  </Button>
                  <Button
                    size="small"
                    startIcon={<ShuffleIcon />}
                    sx={{
                      textTransform: "none",
                      fontSize: 12,
                      color: "#f97316",
                    }}
                    onClick={() =>
                      playAllTracks(
                        likedTracks,
                        { shuffle: true },
                        playerApi
                      )
                    }
                  >
                    Shuffle
                  </Button>
                </Stack>
              </Stack>

              {likedTracks.length === 0 ? (
                <Typography sx={{ color: TEXT_MUTED, fontSize: 13 }}>
                  When you like tracks, they&apos;ll show up here.
                </Typography>
              ) : (
                <Stack spacing={1.2}>
                  {likedTracks.map((t) => (
                    <TrackRow
                      key={t.id}
                      track={t}
                      onPlay={() => playFull(makePlayerTrack(t))}
                      showUnlike
                      onUnlike={() => handleUnlike(t.id)}
                    />
                  ))}
                </Stack>
              )}
            </Box>
          )}

          {/* HISTORY TAB */}
          {tab === "history" && (
            <Box>
              <Stack
                direction="row"
                alignItems="center"
                justifyContent="space-between"
                mb={1.5}
              >
                <Typography
                  variant="subtitle1"
                  sx={{ color: TEXT_MAIN, fontWeight: 600 }}
                >
                  Listening history
                </Typography>
                <Stack direction="row" spacing={1}>
                  <Button
                    size="small"
                    startIcon={<PlayArrowIcon />}
                    sx={{
                      textTransform: "none",
                      fontSize: 12,
                      color: "#f97316",
                    }}
                    onClick={() =>
                      playAllTracks(
                        listeningHistory,
                        { shuffle: false },
                        playerApi
                      )
                    }
                  >
                    Play all
                  </Button>
                  <Button
                    size="small"
                    startIcon={<ShuffleIcon />}
                    sx={{
                      textTransform: "none",
                      fontSize: 12,
                      color: "#f97316",
                    }}
                    onClick={() =>
                      playAllTracks(
                        listeningHistory,
                        { shuffle: true },
                        playerApi
                      )
                    }
                  >
                    Shuffle
                  </Button>
                </Stack>
              </Stack>

              {listeningHistory.length === 0 ? (
                <Typography sx={{ color: TEXT_MUTED, fontSize: 13 }}>
                  Your listening history will show up here.
                </Typography>
              ) : (
                <>
                  {renderHistorySection(
                    "Today",
                    historyGrouped.today
                  )}
                  {renderHistorySection(
                    "Yesterday",
                    historyGrouped.yesterday
                  )}
                  {renderHistorySection(
                    "This week",
                    historyGrouped.week
                  )}
                  {renderHistorySection(
                    "Earlier",
                    historyGrouped.older
                  )}
                </>
              )}
            </Box>
          )}
        </>
      )}

      {/* New playlist dialog */}
      <Dialog
        open={isDialogOpen}
        onClose={() => setIsDialogOpen(false)}
        fullWidth
        maxWidth="sm"
      >
        <DialogTitle>Create a new playlist</DialogTitle>
        <DialogContent dividers>
          <Stack spacing={2} sx={{ mt: 1 }}>
            <TextField
              label="Playlist name"
              fullWidth
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              autoFocus
            />
            <TextField
              label="Description"
              fullWidth
              multiline
              minRows={2}
              value={newDescription}
              onChange={(e) => setNewDescription(e.target.value)}
            />
            <FormControlLabel
              control={
                <Switch
                  checked={isPublic}
                  onChange={(e) => setIsPublic(e.target.checked)}
                />
              }
              label="Public playlist"
            />
          </Stack>
        </DialogContent>
        <DialogActions>
          <Button onClick={() => setIsDialogOpen(false)}>Cancel</Button>
          <Button
            onClick={handleCreatePlaylist}
            disabled={!newName.trim()}
            variant="contained"
          >
            Create
          </Button>
        </DialogActions>
      </Dialog>
    </Box>
  );
}
