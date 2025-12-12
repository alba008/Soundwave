// src/pages/CreatorsPage.tsx
import { useMemo, useState, type ReactNode } from "react";
import { useQuery } from "urql";
import { TRACKS_QUERY } from "../graphql/queries";
import {
  Box,
  Typography,
  Grid,
  Card,
  CardActionArea,
  CardContent,
  Avatar,
  Chip,
  TextField,
  IconButton,
  Skeleton,
  Stack,
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import PeopleAltIcon from "@mui/icons-material/PeopleAlt";
import SearchIcon from "@mui/icons-material/Search";
import { useNavigate } from "react-router-dom";
import { usePlayer } from "../player/PlayerProvider";

type Track = {
  id: string;
  title: string;
  description?: string | null;
  genre?: string | null;
  audioFile: string;
  coverImage?: string | null;
  likesCount: number;
  commentsCount: number;
  owner: {
    id: string;
    username: string;
  };
};

type Creator = {
  id: string;
  username: string;
  totalLikes: number;
  totalComments: number;
  trackCount: number;
  genres: string[];
  coverImage?: string | null;
  representativeTrack?: Track;
  tracks: Track[];
};

// --- URL helpers (same style as HomePage) -----------------------------------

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

const getCoverSrc = (coverImage?: string | null) => {
  if (!coverImage) return undefined;
  return getMediaUrl(coverImage);
};

// Simple horizontal row (for “Rising creators”)
const HorizontalRow = ({ children }: { children: ReactNode }) => (
  <Box
    sx={{
      display: "flex",
      gap: 2,
      overflowX: "auto",
      pb: 1,
      scrollbarWidth: "none",
      "-ms-overflow-style": "none",
      "&::-webkit-scrollbar": {
        display: "none",
      },
    }}
  >
    {children}
  </Box>
);

export default function CreatorsPage() {
  const [{ data, fetching, error }] = useQuery<{ tracks: Track[] }>({
    query: TRACKS_QUERY,
  });
  const navigate = useNavigate();
  const { playPreview } = usePlayer();

  const tracks = data?.tracks ?? [];

  const [search, setSearch] = useState("");

  // Build creators from tracks
  const creators: Creator[] = useMemo(() => {
    const map = new Map<string, Creator>();

    tracks.forEach((t) => {
      const key = t.owner.id;
      const existing = map.get(key);

      if (!existing) {
        map.set(key, {
          id: t.owner.id,
          username: t.owner.username,
          totalLikes: t.likesCount ?? 0,
          totalComments: t.commentsCount ?? 0,
          trackCount: 1,
          genres: t.genre ? [t.genre] : [],
          coverImage: t.coverImage ?? null,
          representativeTrack: t,
          tracks: [t],
        });
      } else {
        existing.totalLikes += t.likesCount ?? 0;
        existing.totalComments += t.commentsCount ?? 0;
        existing.trackCount += 1;
        if (t.genre && !existing.genres.includes(t.genre)) {
          existing.genres.push(t.genre);
        }
        existing.tracks.push(t);
        if (!existing.coverImage && t.coverImage) {
          existing.coverImage = t.coverImage;
        }
        // Prefer most liked track as representative
        if (
          existing.representativeTrack &&
          (t.likesCount ?? 0) > (existing.representativeTrack.likesCount ?? 0)
        ) {
          existing.representativeTrack = t;
        }
      }
    });

    return Array.from(map.values()).sort(
      (a, b) => b.totalLikes - a.totalLikes
    );
  }, [tracks]);

  // Filter creators by search
  const filteredCreators = useMemo(() => {
    const term = search.trim().toLowerCase();
    if (!term) return creators;

    return creators.filter((c) => {
      const inName = c.username.toLowerCase().includes(term);
      const inGenres = c.genres.some((g) =>
        g.toLowerCase().includes(term)
      );
      return inName || inGenres;
    });
  }, [creators, search]);

  const featuredCreator = filteredCreators[0];
  const otherCreators = filteredCreators.slice(1, 9);
  const risingCreators = filteredCreators
    .filter((c) => c.trackCount <= 3)
    .slice(0, 8);

  const toPlayerTrack = (t: Track) => ({
    id: t.id,
    title: t.title,
    audioFile: t.audioFile,
    coverImage: t.coverImage ?? null,
    genre: t.genre,
    owner: t.owner,
  });

  const handlePlayCreator = (creator: Creator) => {
    if (!creator.representativeTrack) return;
    const representative = creator.representativeTrack;
    const candidates = creator.tracks.map(toPlayerTrack);
    playPreview(toPlayerTrack(representative), {
      candidates,
      previewFraction: 0.5,
    });
  };

  // ✅ Navigate to creator profile page
  const handleGoToCreatorPage = (creator: Creator) => {
    navigate(`/creators/${creator.id}`);
  };

  return (
    <Box
      sx={{
        py: 3,
        px: { xs: 2, md: 3 },
        bgcolor: "#050816",
        minHeight: "100vh",
      }}
    >
      {/* Header */}
      <Box
        sx={{
          mb: 3,
          display: "flex",
          flexDirection: { xs: "column", md: "row" },
          justifyContent: "space-between",
          gap: 2,
          alignItems: { xs: "flex-start", md: "center" },
        }}
      >
        <Box>
          <Typography
            variant="overline"
            sx={{
              color: "rgba(249,250,251,0.8)",
              letterSpacing: 2,
              textTransform: "uppercase",
            }}
          >
            Community
          </Typography>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
              color: "#f9fafb",
            }}
          >
            Creators
          </Typography>
          <Typography
            variant="body2"
            sx={{
              color: "rgba(229,231,235,0.8)",
              maxWidth: 520,
              mt: 0.5,
            }}
          >
            Explore the artists shaping the sound of the platform. Follow their
            uploads, playlists, and collaborations.
          </Typography>
        </Box>

        {/* Search */}
        <Box
          sx={{
            display: "flex",
            alignItems: "center",
            gap: 1,
            width: { xs: "100%", md: 320 },
          }}
        >
          <TextField
            fullWidth
            size="small"
            variant="outlined"
            placeholder="Search by creator or genre…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            InputProps={{
              sx: {
                bgcolor: "#020617",
                color: "#e5e7eb",
                borderRadius: 999,
                "& .MuiOutlinedInput-notchedOutline": {
                  borderColor: "rgba(55,65,81,0.8)",
                },
                "&:hover .MuiOutlinedInput-notchedOutline": {
                  borderColor: "#f97316",
                },
              },
              startAdornment: (
                <SearchIcon
                  sx={{ mr: 1, fontSize: 20, color: "#6b7280" }}
                />
              ),
            }}
          />
        </Box>
      </Box>

      {error && (
        <Typography color="error" sx={{ mb: 2 }}>
          Failed to load creators: {error.message}
        </Typography>
      )}

      {/* Featured creator */}
      <Box sx={{ mb: 4 }}>
        {fetching && !creators.length ? (
          <Skeleton
            variant="rectangular"
            height={220}
            sx={{ borderRadius: 3 }}
          />
        ) : !featuredCreator ? (
          <Typography sx={{ color: "#9ca3af" }}>
            Once creators start uploading tracks, you’ll see them highlighted
            here.
          </Typography>
        ) : (
          <Card
            sx={{
              borderRadius: 3,
              overflow: "hidden",
              bgcolor:
                "radial-gradient(circle at top left, #f97316 0%, #020617 45%, #0f172a 100%)",
              border: "1px solid rgba(55,65,81,0.8)",
            }}
          >
            <CardActionArea
              sx={{
                p: { xs: 2.5, md: 3 },
                display: "flex",
                flexDirection: { xs: "column", md: "row" },
                alignItems: { xs: "flex-start", md: "center" },
                gap: 3,
              }}
              onClick={() => handleGoToCreatorPage(featuredCreator)}
            >
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                  flex: 1,
                }}
              >
                <Avatar
                  src={getCoverSrc(featuredCreator.coverImage)}
                  sx={{
                    width: 72,
                    height: 72,
                    bgcolor: "#020617",
                    fontSize: 28,
                    fontWeight: 700,
                    border: "2px solid rgba(248,250,252,0.8)",
                  }}
                >
                  {featuredCreator.username.charAt(0).toUpperCase()}
                </Avatar>
                <Box sx={{ minWidth: 0 }}>
                  <Typography
                    variant="h6"
                    sx={{
                      color: "#f9fafb",
                      fontWeight: 800,
                      mb: 0.5,
                    }}
                  >
                    {featuredCreator.username}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      color: "rgba(226,232,240,0.95)",
                      mb: 1,
                    }}
                  >
                    Featured creator · {featuredCreator.trackCount}{" "}
                    {featuredCreator.trackCount === 1 ? "track" : "tracks"}
                  </Typography>
                  <Stack
                    direction="row"
                    spacing={1}
                    sx={{ flexWrap: "wrap", gap: 1 }}
                  >
                    {featuredCreator.genres.slice(0, 3).map((g) => (
                      <Chip
                        key={g}
                        label={g}
                        size="small"
                        sx={{
                          bgcolor: "rgba(15,23,42,0.9)",
                          color: "#e5e7eb",
                          fontSize: 11,
                        }}
                      />
                    ))}
                    {featuredCreator.genres.length === 0 && (
                      <Chip
                        label="Eclectic"
                        size="small"
                        sx={{
                          bgcolor: "rgba(15,23,42,0.9)",
                          color: "#e5e7eb",
                          fontSize: 11,
                        }}
                      />
                    )}
                  </Stack>
                </Box>
              </Box>

              <Box
                sx={{
                  display: "flex",
                  flexDirection: { xs: "row-reverse", md: "row" },
                  alignItems: "center",
                  gap: 2,
                  justifyContent: { xs: "space-between", md: "flex-end" },
                  width: { xs: "100%", md: "auto" },
                }}
              >
                {/* Play button — note component="div" to avoid nested <button> */}
                <IconButton
                  component="div"
                  sx={{
                    bgcolor: "#f97316",
                    "&:hover": { bgcolor: "#ea580c" },
                    color: "#020617",
                  }}
                  onClick={(e) => {
                    e.stopPropagation();
                    handlePlayCreator(featuredCreator);
                  }}
                  disabled={!featuredCreator.representativeTrack}
                >
                  <PlayArrowIcon />
                </IconButton>

                <Box
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: { xs: "flex-start", md: "flex-end" },
                    gap: 0.5,
                  }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      color: "#f9fafb",
                      display: "flex",
                      alignItems: "center",
                      gap: 0.75,
                    }}
                  >
                    <FavoriteBorderIcon sx={{ fontSize: 18 }} />
                    {featuredCreator.totalLikes.toLocaleString()} likes
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      color: "rgba(226,232,240,0.9)",
                      display: "flex",
                      alignItems: "center",
                      gap: 0.75,
                    }}
                  >
                    <PeopleAltIcon sx={{ fontSize: 18 }} />
                    {featuredCreator.totalComments.toLocaleString()} comments
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{ color: "rgba(226,232,240,0.8)" }}
                  >
                    Tap to open their creator profile
                  </Typography>
                </Box>
              </Box>
            </CardActionArea>
          </Card>
        )}
      </Box>

      {/* Layout: Top creators grid + Rising creators row */}
      <Grid container spacing={4}>
        {/* Top creators */}
        <Grid item xs={12} md={8}>
          <Box sx={{ mb: 2, display: "flex", alignItems: "center", gap: 1 }}>
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 700, color: "#e5e7eb" }}
            >
              Top creators
            </Typography>
            <Typography
              variant="caption"
              sx={{ color: "#9ca3af" }}
            >
              Ranked by total likes across their tracks.
            </Typography>
          </Box>

          {fetching && !creators.length ? (
            <Grid container spacing={2}>
              {Array.from({ length: 4 }).map((_, i) => (
                <Grid item xs={12} sm={6} key={i}>
                  <Skeleton
                    variant="rectangular"
                    height={120}
                    sx={{ borderRadius: 3 }}
                  />
                </Grid>
              ))}
            </Grid>
          ) : otherCreators.length === 0 ? (
            <Typography sx={{ color: "#9ca3af" }}>
              No additional creators match your filters yet.
            </Typography>
          ) : (
            <Grid container spacing={2.5}>
              {otherCreators.map((creator) => (
                <Grid item xs={12} sm={6} key={creator.id}>
                  <Card
                    sx={{
                      borderRadius: 3,
                      bgcolor: "#020617",
                      border: "1px solid rgba(31,41,55,0.9)",
                      "&:hover": {
                        borderColor: "#f97316",
                        bgcolor: "#030712",
                      },
                      transition: "all 0.18s ease-out",
                    }}
                  >
                    <CardActionArea
                      sx={{
                        p: 1.5,
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                      }}
                      onClick={() => handleGoToCreatorPage(creator)}
                    >
                      <Avatar
                        src={getCoverSrc(creator.coverImage)}
                        sx={{
                          width: 52,
                          height: 52,
                          bgcolor: "#111827",
                          fontWeight: 700,
                        }}
                      >
                        {creator.username.charAt(0).toUpperCase()}
                      </Avatar>
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography
                          variant="body2"
                          noWrap
                          sx={{ color: "#e5e7eb", fontWeight: 600 }}
                        >
                          {creator.username}
                        </Typography>
                        <Typography
                          variant="caption"
                          noWrap
                          sx={{ color: "#9ca3af" }}
                        >
                          {creator.trackCount}{" "}
                          {creator.trackCount === 1 ? "track" : "tracks"}
                          {creator.genres.length > 0 && " · "}
                          {creator.genres.slice(0, 2).join(", ")}
                          {creator.genres.length > 2 && " +"}
                        </Typography>
                        <Box
                          sx={{
                            mt: 0.75,
                            display: "flex",
                            gap: 1.5,
                            alignItems: "center",
                          }}
                        >
                          <Typography
                            variant="caption"
                            sx={{
                              color: "#9ca3af",
                              display: "flex",
                              alignItems: "center",
                              gap: 0.5,
                            }}
                          >
                            <FavoriteBorderIcon sx={{ fontSize: 14 }} />
                            {creator.totalLikes.toLocaleString()}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{ color: "#6b7280" }}
                          >
                            {creator.totalComments.toLocaleString()} comments
                          </Typography>
                        </Box>
                      </Box>

                      {/* Play icon – rendered as div to avoid nested buttons */}
                      <IconButton
                        component="div"
                        size="small"
                        sx={{
                          bgcolor: "#f97316",
                          "&:hover": { bgcolor: "#ea580c" },
                          color: "#020617",
                          flexShrink: 0,
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePlayCreator(creator);
                        }}
                        disabled={!creator.representativeTrack}
                      >
                        <PlayArrowIcon fontSize="small" />
                      </IconButton>
                    </CardActionArea>
                  </Card>
                </Grid>
              ))}
            </Grid>
          )}
        </Grid>

        {/* Rising creators */}
        <Grid item xs={12} md={4}>
          <Box sx={{ mb: 2 }}>
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 700, color: "#e5e7eb" }}
            >
              Rising creators
            </Typography>
            <Typography
              variant="caption"
              sx={{ color: "#9ca3af" }}
            >
              Artists with just a few tracks starting to gain traction.
            </Typography>
          </Box>

          {fetching && !creators.length ? (
            <>
              {Array.from({ length: 3 }).map((_, i) => (
                <Skeleton
                  key={i}
                  variant="rectangular"
                  height={56}
                  sx={{ borderRadius: 2, mb: 1.25 }}
                />
              ))}
            </>
          ) : risingCreators.length === 0 ? (
            <Typography sx={{ color: "#9ca3af" }}>
              New creators will appear here as they upload their first tracks.
            </Typography>
          ) : (
            <HorizontalRow>
              {risingCreators.map((creator) => (
                <Card
                  key={creator.id}
                  sx={{
                    minWidth: 200,
                    borderRadius: 3,
                    bgcolor: "#020617",
                    border: "1px solid rgba(31,41,55,0.8)",
                    flexShrink: 0,
                    cursor: "pointer",
                  }}
                  onClick={() => handleGoToCreatorPage(creator)}
                >
                  <CardContent
                    sx={{
                      display: "flex",
                      alignItems: "center",
                      gap: 1,
                      py: 1.25,
                      px: 1.5,
                    }}
                  >
                    <Avatar
                      src={getCoverSrc(creator.coverImage)}
                      sx={{
                        width: 40,
                        height: 40,
                        bgcolor: "#111827",
                        fontSize: 18,
                        fontWeight: 700,
                      }}
                    >
                      {creator.username.charAt(0).toUpperCase()}
                    </Avatar>
                    <Box sx={{ minWidth: 0 }}>
                      <Typography
                        variant="body2"
                        noWrap
                        sx={{ color: "#e5e7eb", fontWeight: 600 }}
                      >
                        {creator.username}
                      </Typography>
                      <Typography
                        variant="caption"
                        noWrap
                        sx={{ color: "#9ca3af" }}
                      >
                        {creator.trackCount}{" "}
                        {creator.trackCount === 1 ? "track" : "tracks"} ·{" "}
                        {creator.totalLikes.toLocaleString()} likes
                      </Typography>
                    </Box>
                  </CardContent>
                </Card>
              ))}
            </HorizontalRow>
          )}
        </Grid>
      </Grid>
    </Box>
  );
}
