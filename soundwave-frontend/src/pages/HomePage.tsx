// src/pages/HomePage.tsx
import { useMemo, type ReactNode } from "react";
import { useQuery } from "urql";
import { TRACKS_QUERY } from "../graphql/queries";
import {
  Typography,
  Grid,
  Card,
  CardActionArea,
  CardContent,
  CardMedia,
  Skeleton,
  Box,
  IconButton,
  Chip,
  Stack,
  Avatar,
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import MoreVertIcon from "@mui/icons-material/MoreVert";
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

// --- URL helpers ------------------------------------------------------------

const BACKEND_URL = "http://localhost:8000"; // dev only, later move to env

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

// Simple horizontal scroller for carousels
type HorizontalRowProps = {
  children: ReactNode;
};

const HorizontalRow = ({ children }: HorizontalRowProps) => (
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

// --- Page -------------------------------------------------------------------

export default function HomePage() {
  const [{ data, fetching, error }] = useQuery<{ tracks: Track[] }>({
    query: TRACKS_QUERY,
  });
  const navigate = useNavigate();

  const tracks = data?.tracks ?? [];

  // 🔊 Global player (preview mode from home)
  const { playPreview, currentTrack, isPlaying, mode } = usePlayer();

  const toPlayerTrack = (t: Track) => ({
    id: t.id,
    title: t.title,
    audioFile: t.audioFile,
    coverImage: t.coverImage,
    genre: t.genre,
    owner: t.owner,
  });

  const startPreview = (track: Track) => {
    if (!tracks.length) return;
    playPreview(toPlayerTrack(track), {
      candidates: tracks.map(toPlayerTrack),
      previewFraction: 0.5,
    });
  };

  const handleShufflePlay = () => {
    if (!tracks.length) return;
    const random = tracks[Math.floor(Math.random() * tracks.length)];
    startPreview(random);
  };

  const isPreviewActive = mode === "preview" && isPlaying && !!currentTrack;

  // --- Derived collections for UI -----------------------------------------
  const shuffledTracks = useMemo(
    () => [...tracks].sort(() => 0.5 - Math.random()),
    [tracks]
  );

  const featuredTrack = useMemo(
    () => (tracks.length > 0 ? tracks[0] : undefined),
    [tracks]
  );

  const trendingTracks = useMemo(
    () => (tracks.length > 1 ? tracks.slice(1, 5) : []),
    [tracks]
  );

  const heroTracks = useMemo(
    () => shuffledTracks.filter((t) => t.coverImage).slice(0, 10),
    [shuffledTracks]
  );

  const topSongs = useMemo(
    () => [...tracks].sort((a, b) => b.likesCount - a.likesCount).slice(0, 10),
    [tracks]
  );

  const albumsForYou = useMemo(() => shuffledTracks.slice(0, 8), [shuffledTracks]);

  const moreOfWhatYouLike = useMemo(
    () => shuffledTracks.slice(8, 16),
    [shuffledTracks]
  );

  const topArtists = useMemo(() => {
    const map = new Map<
      string,
      { id: string; username: string; likes: number; coverImage?: string | null }
    >();

    tracks.forEach((t) => {
      const existing = map.get(t.owner.id);
      if (!existing) {
        map.set(t.owner.id, {
          id: t.owner.id,
          username: t.owner.username,
          likes: t.likesCount,
          coverImage: t.coverImage,
        });
      } else {
        existing.likes += t.likesCount;
        if (!existing.coverImage && t.coverImage) {
          existing.coverImage = t.coverImage;
        }
      }
    });

    return Array.from(map.values())
      .sort((a, b) => b.likes - a.likes)
      .slice(0, 10);
  }, [tracks]);

  return (
    <Box
      sx={{
        py: 3,
        px: { xs: 2, md: 3 },
        bgcolor: "#050816",
        minHeight: "100vh",
        pb: isPreviewActive ? 8 : 3,
      }}
    >
      {/* Hero banner with random covers */}
      <Box
        sx={{
          borderRadius: 4,
          mb: 4,
          px: { xs: 2, md: 4 },
          py: { xs: 3, md: 4 },
          position: "relative",
          overflow: "hidden",
          bgcolor:
            "radial-gradient(circle at top left, #f97316 0%, #020617 45%, #0f172a 100%)",
        }}
      >
        <Box
          sx={{
            position: "absolute",
            inset: 0,
            pointerEvents: "none",
            background:
              "radial-gradient(circle at 10% 20%, rgba(248,113,113,0.28) 0, transparent 55%), radial-gradient(circle at 80% 10%, rgba(56,189,248,0.25) 0, transparent 55%)",
            opacity: 0.7,
          }}
        />

        <Grid container spacing={3} sx={{ position: "relative", zIndex: 1 }}>
          <Grid item xs={12} md={6}>
            <Typography
              variant="overline"
              sx={{
                color: "rgba(249,250,251,0.8)",
                letterSpacing: 2,
                textTransform: "uppercase",
              }}
            >
              For you
            </Typography>
            <Typography
              variant="h4"
              sx={{
                fontWeight: 800,
                color: "#f9fafb",
                mt: 1,
                mb: 1,
              }}
            >
              Discover your next repeat track.
            </Typography>
            <Typography
              variant="body2"
              sx={{
                color: "rgba(226,232,240,0.85)",
                maxWidth: 420,
                mb: 2.5,
              }}
            >
              A personalized mix of new uploads, rising artists, and songs
              listeners are looping right now.
            </Typography>

            <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
              {/* not inside CardActionArea, so normal button is fine */}
              <IconButton
                sx={{
                  bgcolor: "#020617",
                  borderRadius: 999,
                  px: 1.5,
                  "&:hover": { bgcolor: "rgba(15,23,42,0.9)" },
                  color: "#f97316",
                }}
                onClick={handleShufflePlay}
                disabled={!tracks.length}
              >
                <PlayArrowIcon />
              </IconButton>
              <Typography
                variant="body2"
                sx={{ color: "rgba(241,245,249,0.9)" }}
              >
                Shuffle & play
                {isPreviewActive && currentTrack
                  ? ` · Previewing ${currentTrack.title}`
                  : ""}
              </Typography>
            </Box>
          </Grid>

          {/* Mosaic of random cover images */}
          <Grid item xs={12} md={6}>
            <HorizontalRow>
              {heroTracks.length === 0 && (
                <Skeleton
                  variant="rectangular"
                  width={260}
                  height={140}
                  sx={{ borderRadius: 3 }}
                />
              )}
              {heroTracks.map((track) => {
                const src = getCoverSrc(track.coverImage);
                return (
                  <Box
                    key={track.id}
                    sx={{
                      minWidth: 120,
                      height: 120,
                      borderRadius: 3,
                      overflow: "hidden",
                      position: "relative",
                      flexShrink: 0,
                      bgcolor: "#020617",
                      border: "1px solid rgba(15,23,42,0.9)",
                      cursor: "pointer",
                    }}
                    onClick={() => navigate(`/tracks/${track.id}`)}
                  >
                    {src ? (
                      <img
                        src={src}
                        alt={track.title}
                        style={{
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
                          fontSize: 11,
                          color: "#e5e7eb",
                        }}
                      >
                        No cover
                      </Box>
                    )}
                    <Box
                      sx={{
                        position: "absolute",
                        inset: "auto 0 0 0",
                        p: 0.75,
                        bgcolor:
                          "linear-gradient(to top, rgba(15,23,42,0.9), transparent)",
                      }}
                    >
                      <Typography
                        variant="caption"
                        noWrap
                        sx={{ color: "#f9fafb", fontWeight: 600 }}
                      >
                        {track.title}
                      </Typography>
                    </Box>
                  </Box>
                );
              })}
            </HorizontalRow>
          </Grid>
        </Grid>
      </Box>

      {/* Top header */}
      <Box
        sx={{
          display: "flex",
          alignItems: "baseline",
          justifyContent: "space-between",
          mb: 3,
        }}
      >
        <Box>
          <Typography
            variant="h4"
            sx={{
              fontWeight: 800,
              letterSpacing: 0.5,
              color: "#f9fafb",
            }}
          >
            Stream
          </Typography>
          <Typography
            variant="body2"
            sx={{ color: "rgba(229,231,235,0.7)", mt: 0.5 }}
          >
            Fresh uploads from emerging creators – press play & discover.
          </Typography>
        </Box>
      </Box>

      {error && (
        <Typography color="error" sx={{ mb: 2 }}>
          Failed to load tracks: {error.message}
        </Typography>
      )}

      {/* Featured + Trending */}
      <Grid container spacing={3}>
        {/* Featured track */}
        <Grid item xs={12} md={8}>
          {fetching && !featuredTrack ? (
            <Skeleton
              variant="rectangular"
              height={260}
              sx={{ borderRadius: 3 }}
            />
          ) : featuredTrack ? (
            <Card
              sx={{
                position: "relative",
                borderRadius: 3,
                overflow: "hidden",
                bgcolor: "#111827",
              }}
            >
              <CardActionArea
                onClick={() => navigate(`/tracks/${featuredTrack.id}`)}
                sx={{ display: "flex", alignItems: "stretch" }}
              >
                {/* Artwork */}
                {(() => {
                  const src = getCoverSrc(featuredTrack.coverImage);
                  return src ? (
                    <CardMedia
                      component="img"
                      image={src}
                      alt={featuredTrack.title}
                      sx={{
                        width: { xs: "40%", md: "45%" },
                        height: "100%",
                        objectFit: "cover",
                      }}
                    />
                  ) : (
                    <Box
                      sx={{
                        width: { xs: "40%", md: "45%" },
                        bgcolor: "#1f2933",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 12,
                        color: "rgba(209,213,219,0.7)",
                      }}
                    >
                      No cover image
                    </Box>
                  );
                })()}

                {/* Overlay content */}
                <CardContent
                  sx={{
                    flex: 1,
                    position: "relative",
                    bgcolor:
                      "linear-gradient(135deg, #020617 0%, #111827 40%, #020617 100%)",
                    color: "#f9fafb",
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    minHeight: 220,
                  }}
                >
                  <Box>
                    <Chip
                      label={featuredTrack.genre || "Unknown genre"}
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
                      variant="h5"
                      sx={{
                        fontWeight: 800,
                        mb: 0.5,
                        lineHeight: 1.2,
                        pr: 4,
                      }}
                    >
                      {featuredTrack.title}
                    </Typography>
                    <Typography
                      variant="body2"
                      sx={{
                        color: "rgba(209,213,219,0.9)",
                        mb: 1,
                      }}
                    >
                      {featuredTrack.owner.username}
                    </Typography>
                    {featuredTrack.description && (
                      <Typography
                        variant="body2"
                        sx={{
                          color: "rgba(148,163,184,0.95)",
                          maxHeight: 48,
                          overflow: "hidden",
                          textOverflow: "ellipsis",
                        }}
                      >
                        {featuredTrack.description}
                      </Typography>
                    )}
                  </Box>

                  {/* Hero bottom */}
                  <Box
                    sx={{
                      mt: 2,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 2,
                    }}
                  >
                    <Box sx={{ display: "flex", alignItems: "center", gap: 1 }}>
                      {/* FIX: IconButton inside CardActionArea → component="div" + stopPropagation */}
                      <IconButton
                        component="div"
                        sx={{
                          bgcolor: "#f97316",
                          "&:hover": { bgcolor: "#ea580c" },
                          color: "#020617",
                        }}
                        onClick={(e) => {
                          e.stopPropagation();
                          startPreview(featuredTrack);
                        }}
                        disabled={!tracks.length}
                      >
                        <PlayArrowIcon />
                      </IconButton>
                      <Typography
                        variant="body2"
                        sx={{ color: "rgba(209,213,219,0.9)" }}
                      >
                        Play preview
                      </Typography>
                    </Box>

                    {/* Fake waveform */}
                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "flex-end",
                        gap: 0.4,
                        flex: 1,
                        mx: 2,
                        maxWidth: 220,
                      }}
                    >
                      {Array.from({ length: 24 }).map((_, i) => (
                        <Box
                          key={i}
                          sx={{
                            width: 3,
                            borderRadius: 1,
                            height: 8 + ((i * 13) % 40),
                            bgcolor:
                              i < 6
                                ? "rgba(249,115,22,0.9)"
                                : "rgba(148,163,184,0.5)",
                          }}
                        />
                      ))}
                    </Box>

                    <Box
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1.5,
                        color: "rgba(209,213,219,0.9)",
                      }}
                    >
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                        <FavoriteBorderIcon sx={{ fontSize: 18 }} />
                        <Typography variant="caption">
                          {featuredTrack.likesCount}
                        </Typography>
                      </Box>
                      <Box sx={{ display: "flex", alignItems: "center", gap: 0.5 }}>
                        <ChatBubbleOutlineIcon sx={{ fontSize: 18 }} />
                        <Typography variant="caption">
                          {featuredTrack.commentsCount}
                        </Typography>
                      </Box>
                    </Box>
                  </Box>
                </CardContent>
              </CardActionArea>
            </Card>
          ) : (
            <Typography sx={{ color: "#9ca3af" }}>
              No tracks have been uploaded yet.
            </Typography>
          )}
        </Grid>

        {/* Trending sidebar */}
        <Grid item xs={12} md={4}>
          <Box
            sx={{
              borderRadius: 3,
              bgcolor: "#020617",
              border: "1px solid rgba(55,65,81,0.7)",
              p: 2,
            }}
          >
            <Typography
              variant="subtitle1"
              sx={{ fontWeight: 700, color: "#e5e7eb", mb: 1.5 }}
            >
              Trending on Stream
            </Typography>

            {fetching && trendingTracks.length === 0 ? (
              <>
                {Array.from({ length: 4 }).map((_, i) => (
                  <Skeleton
                    key={i}
                    variant="rectangular"
                    height={52}
                    sx={{ borderRadius: 2, mb: 1 }}
                  />
                ))}
              </>
            ) : trendingTracks.length === 0 ? (
              <Typography variant="body2" sx={{ color: "#9ca3af" }}>
                New tracks will appear here as they gain plays and likes.
              </Typography>
            ) : (
              <Stack spacing={1.5}>
                {trendingTracks.map((track) => {
                  const src = getCoverSrc(track.coverImage);
                  return (
                    <Box
                      key={track.id}
                      sx={{
                        display: "flex",
                        alignItems: "center",
                        gap: 1,
                        cursor: "pointer",
                        "&:hover": {
                          bgcolor: "rgba(31,41,55,0.8)",
                        },
                        p: 1,
                        borderRadius: 2,
                      }}
                      onClick={() => navigate(`/tracks/${track.id}`)}
                    >
                      <Box
                        sx={{
                          width: 44,
                          height: 44,
                          borderRadius: 1,
                          overflow: "hidden",
                          bgcolor: "#1f2933",
                          flexShrink: 0,
                        }}
                      >
                        {src ? (
                          <img
                            src={src}
                            alt={track.title}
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
                      <Box sx={{ minWidth: 0, flex: 1 }}>
                        <Typography
                          variant="body2"
                          noWrap
                          sx={{ color: "#e5e7eb", fontWeight: 600 }}
                        >
                          {track.title}
                        </Typography>
                        <Typography
                          variant="caption"
                          noWrap
                          sx={{ color: "#9ca3af" }}
                        >
                          {track.owner.username}
                        </Typography>
                      </Box>
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          alignItems: "flex-end",
                          gap: 0.5,
                        }}
                      >
                        <Typography
                          variant="caption"
                          sx={{ color: "#9ca3af", display: "flex", gap: 0.5 }}
                        >
                          <FavoriteBorderIcon sx={{ fontSize: 14 }} />
                          {track.likesCount}
                        </Typography>
                        <Typography
                          variant="caption"
                          sx={{ color: "#6b7280", display: "flex", gap: 0.5 }}
                        >
                          <ChatBubbleOutlineIcon sx={{ fontSize: 14 }} />
                          {track.commentsCount}
                        </Typography>
                      </Box>
                    </Box>
                  );
                })}
              </Stack>
            )}
          </Box>
        </Grid>
      </Grid>

      {/* Latest uploads */}
      <Box sx={{ mt: 4 }}>
        <Typography
          variant="subtitle1"
          sx={{
            fontWeight: 700,
            mb: 2,
            color: "#e5e7eb",
          }}
        >
          Latest uploads
        </Typography>

        {fetching && tracks.length === 0 ? (
          <Box
            sx={{
              display: "flex",
              flexWrap: { xs: "nowrap", md: "wrap" },
              gap: 1.5,
              overflowX: { xs: "auto", md: "visible" },
              scrollbarWidth: "none",
              "-ms-overflow-style": "none",
              "&::-webkit-scrollbar": {
                display: "none",
              },
            }}
          >
            {Array.from({ length: 4 }).map((_, i) => (
              <Box
                key={i}
                sx={{
                  flex: {
                    xs: "0 0 85%",
                    sm: "0 0 70%",
                    md: "0 0 calc(50% - 12px)",
                  },
                }}
              >
                <Skeleton
                  variant="rectangular"
                  height={80}
                  sx={{ borderRadius: 2 }}
                />
              </Box>
            ))}
          </Box>
        ) : (
          <Box
            sx={{
              display: "flex",
              flexWrap: { xs: "nowrap", md: "wrap" },
              gap: 1.5,
              overflowX: { xs: "auto", md: "visible" },
              pb: { xs: 1, md: 0 },
              scrollbarWidth: "none",
              "-ms-overflow-style": "none",
              "&::-webkit-scrollbar": {
                display: "none",
              },
            }}
          >
            {tracks.map((track) => {
              const src = getCoverSrc(track.coverImage);
              return (
                <Box
                  key={track.id}
                  sx={{
                    flex: {
                      xs: "0 0 85%",
                      sm: "0 0 70%",
                      md: "0 0 calc(50% - 12px)",
                    },
                  }}
                >
                  <Card
                    sx={{
                      borderRadius: 2,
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
                        display: "flex",
                        alignItems: "stretch",
                        p: 1,
                        gap: 1.5,
                      }}
                      onClick={() => navigate(`/tracks/${track.id}`)}
                    >
                      {/* Artwork */}
                      <Box
                        sx={{
                          width: 72,
                          height: 72,
                          borderRadius: 1.5,
                          overflow: "hidden",
                          bgcolor: "#111827",
                          flexShrink: 0,
                        }}
                      >
                        {src ? (
                          <img
                            src={src}
                            alt={track.title}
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
                              fontSize: 11,
                              color: "#9ca3af",
                            }}
                          >
                            No art
                          </Box>
                        )}
                      </Box>

                      {/* Middle */}
                      <Box
                        sx={{
                          flex: 1,
                          minWidth: 0,
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "center",
                          gap: 0.5,
                        }}
                      >
                        <Typography
                          variant="body1"
                          noWrap
                          sx={{ color: "#e5e7eb", fontWeight: 600 }}
                        >
                          {track.title}
                        </Typography>
                        <Typography
                          variant="body2"
                          noWrap
                          sx={{ color: "#9ca3af" }}
                        >
                          {track.owner.username} • {track.genre || "Uncategorized"}
                        </Typography>

                        <Box
                          sx={{
                            mt: 0.5,
                            display: "flex",
                            alignItems: "center",
                            gap: 1,
                          }}
                        >
                          <Box
                            sx={{
                              display: "flex",
                              alignItems: "flex-end",
                              gap: 0.3,
                              flex: 1,
                              maxWidth: 280,
                            }}
                          >
                            {Array.from({ length: 32 }).map((_, i) => (
                              <Box
                                key={i}
                                sx={{
                                  width: 2.5,
                                  borderRadius: 1,
                                  height: 6 + ((i * 11) % 30),
                                  bgcolor: "rgba(148,163,184,0.7)",
                                }}
                              />
                            ))}
                          </Box>
                        </Box>
                      </Box>

                      {/* Right side */}
                      <Box
                        sx={{
                          display: "flex",
                          flexDirection: "column",
                          justifyContent: "space-between",
                          alignItems: "flex-end",
                          minWidth: 72,
                          py: 0.5,
                          gap: 0.5,
                        }}
                        onClick={(e) => e.stopPropagation()}
                      >
                        <Box
                          sx={{
                            display: "flex",
                            alignItems: "center",
                            gap: 0.5,
                          }}
                        >
                          {/* FIX: IconButtons inside CardActionArea → component="div" + stopPropagation */}
                          <IconButton
                            component="div"
                            size="small"
                            sx={{
                              bgcolor: "#f97316",
                              "&:hover": { bgcolor: "#ea580c" },
                              color: "#020617",
                            }}
                            onClick={(e) => {
                              e.stopPropagation();
                              startPreview(track);
                            }}
                          >
                            <PlayArrowIcon fontSize="small" />
                          </IconButton>
                          <IconButton
                            component="div"
                            size="small"
                            sx={{ color: "#9ca3af" }}
                            onClick={(e) => {
                              e.stopPropagation();
                              // open menu / options here later
                            }}
                          >
                            <MoreVertIcon fontSize="small" />
                          </IconButton>
                        </Box>

                        <Box
                          sx={{
                            display: "flex",
                            flexDirection: "column",
                            alignItems: "flex-end",
                            gap: 0.3,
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
                            {track.likesCount}
                          </Typography>
                          <Typography
                            variant="caption"
                            sx={{
                              color: "#6b7280",
                              display: "flex",
                              alignItems: "center",
                              gap: 0.5,
                            }}
                          >
                            <ChatBubbleOutlineIcon sx={{ fontSize: 14 }} />
                            {track.commentsCount}
                          </Typography>
                        </Box>
                      </Box>
                    </CardActionArea>
                  </Card>
                </Box>
              );
            })}
          </Box>
        )}
      </Box>

      {/* Extra sections: Albums, More of what you like, Top songs, Top artists */}
      <Box sx={{ mt: 5 }}>
        {/* Albums for you */}
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="subtitle1"
            sx={{
              fontWeight: 700,
              mb: 1,
              color: "#e5e7eb",
            }}
          >
            Albums for you
          </Typography>
          <Typography variant="body2" sx={{ color: "#9ca3af", mb: 2 }}>
            Deep dives into artists you keep coming back to.
          </Typography>
          <HorizontalRow>
            {albumsForYou.map((track) => {
              const src = getCoverSrc(track.coverImage);
              return (
                <Card
                  key={track.id}
                  sx={{
                    width: 160,
                    borderRadius: 3,
                    bgcolor: "#020617",
                    border: "1px solid rgba(31,41,55,0.8)",
                    flexShrink: 0,
                    cursor: "pointer",
                  }}
                  onClick={() => navigate(`/tracks/${track.id}`)}
                >
                  <Box
                    sx={{
                      width: "100%",
                      height: 140,
                      borderRadius: "24px",
                      overflow: "hidden",
                      bgcolor: "#111827",
                    }}
                  >
                    {src ? (
                      <img
                        src={src}
                        alt={track.title}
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
                          fontSize: 11,
                          color: "#9ca3af",
                        }}
                      >
                        No cover
                      </Box>
                    )}
                  </Box>
                  <CardContent sx={{ px: 1.5, pb: 1.5 }}>
                    <Typography
                      variant="body2"
                      noWrap
                      sx={{ color: "#e5e7eb", fontWeight: 600 }}
                    >
                      {track.title}
                    </Typography>
                    <Typography
                      variant="caption"
                      noWrap
                      sx={{ color: "#9ca3af" }}
                    >
                      {track.owner.username}
                    </Typography>
                  </CardContent>
                </Card>
              );
            })}
          </HorizontalRow>
        </Box>

        {/* More of what you like */}
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="subtitle1"
            sx={{
              fontWeight: 700,
              mb: 1,
              color: "#e5e7eb",
            }}
          >
            More of what you like
          </Typography>
          <Typography variant="body2" sx={{ color: "#9ca3af", mb: 2 }}>
            Similar sounds, new discoveries.
          </Typography>
          <HorizontalRow>
            {moreOfWhatYouLike.map((track) => (
              <Card
                key={track.id}
                sx={{
                  minWidth: 220,
                  borderRadius: 3,
                  bgcolor: "#020617",
                  border: "1px solid rgba(31,41,55,0.8)",
                  flexShrink: 0,
                  cursor: "pointer",
                }}
                onClick={() => navigate(`/tracks/${track.id}`)}
              >
                <CardContent
                  sx={{ display: "flex", gap: 1.5, alignItems: "center" }}
                >
                  <Box
                    sx={{
                      width: 52,
                      height: 52,
                      borderRadius: 2,
                      overflow: "hidden",
                      bgcolor: "#111827",
                      flexShrink: 0,
                    }}
                  >
                    {getCoverSrc(track.coverImage) ? (
                      <img
                        src={getCoverSrc(track.coverImage)!}
                        alt={track.title}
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
                          fontSize: 11,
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
                      sx={{ color: "#e5e7eb", fontWeight: 600 }}
                    >
                      {track.title}
                    </Typography>
                    <Typography
                      variant="caption"
                      noWrap
                      sx={{ color: "#9ca3af" }}
                    >
                      {track.owner.username} · {track.genre || "Uncategorized"}
                    </Typography>
                  </Box>
                </CardContent>
              </Card>
            ))}
          </HorizontalRow>
        </Box>

        {/* Top songs */}
        <Box sx={{ mb: 4 }}>
          <Typography
            variant="subtitle1"
            sx={{
              fontWeight: 700,
              mb: 1,
              color: "#e5e7eb",
            }}
          >
            Top songs
          </Typography>
          <Typography variant="body2" sx={{ color: "#9ca3af", mb: 2 }}>
            Most loved on the platform right now.
          </Typography>
          <HorizontalRow>
            {topSongs.map((track, index) => (
              <Card
                key={track.id}
                sx={{
                  minWidth: 220,
                  borderRadius: 3,
                  bgcolor: "#020617",
                  border: "1px solid rgba(31,41,55,0.8)",
                  flexShrink: 0,
                  cursor: "pointer",
                }}
                onClick={() => navigate(`/tracks/${track.id}`)}
              >
                <CardContent
                  sx={{ display: "flex", alignItems: "center", gap: 1.5 }}
                >
                  <Typography
                    variant="body2"
                    sx={{
                      color: "#6b7280",
                      fontWeight: 700,
                      width: 20,
                      textAlign: "right",
                    }}
                  >
                    {index + 1}
                  </Typography>
                  <Box sx={{ minWidth: 0, flex: 1 }}>
                    <Typography
                      variant="body2"
                      noWrap
                      sx={{ color: "#e5e7eb", fontWeight: 600 }}
                    >
                      {track.title}
                    </Typography>
                    <Typography
                      variant="caption"
                      noWrap
                      sx={{ color: "#9ca3af" }}
                    >
                      {track.owner.username}
                    </Typography>
                  </Box>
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
                    {track.likesCount}
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </HorizontalRow>
        </Box>

        {/* Top artists */}
        <Box sx={{ mb: 6 }}>
          <Typography
            variant="subtitle1"
            sx={{
              fontWeight: 700,
              mb: 1,
              color: "#e5e7eb",
            }}
          >
            Top artists
          </Typography>
          <Typography variant="body2" sx={{ color: "#9ca3af", mb: 2 }}>
            Creators driving the most love and plays.
          </Typography>
          <HorizontalRow>
            {topArtists.map((artist) => (
              <Card
                key={artist.id}
                sx={{
                  width: 160,
                  borderRadius: 999,
                  bgcolor: "#020617",
                  border: "1px solid rgba(31,41,55,0.8)",
                  flexShrink: 0,
                }}
              >
                <CardContent
                  sx={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    gap: 1,
                  }}
                >
                  <Avatar
                    src={getCoverSrc(artist.coverImage)}
                    sx={{
                      width: 64,
                      height: 64,
                      bgcolor: "#111827",
                      fontSize: 22,
                      fontWeight: 700,
                    }}
                  >
                    {artist.username.charAt(0).toUpperCase()}
                  </Avatar>
                  <Typography
                    variant="body2"
                    noWrap
                    sx={{ color: "#e5e7eb", fontWeight: 600 }}
                  >
                    {artist.username}
                  </Typography>
                  <Typography
                    variant="caption"
                    sx={{
                      color: "#9ca3af",
                    }}
                  >
                    {artist.likes.toLocaleString()} likes
                  </Typography>
                </CardContent>
              </Card>
            ))}
          </HorizontalRow>
        </Box>
      </Box>
    </Box>
  );
}
