// src/pages/CreatorPage.tsx
import { useMemo } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { useQuery } from "urql";
import { CREATOR_TRACKS_QUERY } from "../graphql/queries";
import {
  Box,
  Typography,
  Card,
  CardActionArea,
  CardContent,
  Avatar,
  Chip,
  Grid,
  IconButton,
  Skeleton,
} from "@mui/material";
import PlayArrowIcon from "@mui/icons-material/PlayArrow";
import FavoriteBorderIcon from "@mui/icons-material/FavoriteBorder";
import ChatBubbleOutlineIcon from "@mui/icons-material/ChatBubbleOutline";
import ArrowBackIosNewIcon from "@mui/icons-material/ArrowBackIosNew";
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

export default function CreatorPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [{ data, fetching, error }] = useQuery<{ tracksByUser: Track[] }>({
    query: CREATOR_TRACKS_QUERY,
    variables: { userId: id },
    pause: !id,
  });

  const { playPreview } = usePlayer();

  if (!id) {
    return (
      <Box sx={{ p: 3, color: "#e5e7eb" }}>
        Invalid creator ID.
      </Box>
    );
  }

  const tracks = data?.tracksByUser ?? [];

  const creatorInfo = useMemo(() => {
    if (!tracks.length) return null;

    const username = tracks[0].owner.username;
    const coverImage =
      tracks.find((t) => t.coverImage)?.coverImage ?? null;

    const totalLikes = tracks.reduce(
      (acc, t) => acc + (t.likesCount ?? 0),
      0
    );
    const totalComments = tracks.reduce(
      (acc, t) => acc + (t.commentsCount ?? 0),
      0
    );
    const genresSet = new Set<string>();
    tracks.forEach((t) => {
      if (t.genre) genresSet.add(t.genre);
    });

    const mostLoved = [...tracks].sort(
      (a, b) => (b.likesCount ?? 0) - (a.likesCount ?? 0)
    )[0];

    return {
      username,
      coverImage,
      totalLikes,
      totalComments,
      trackCount: tracks.length,
      genres: Array.from(genresSet),
      mostLovedTrack: mostLoved,
    };
  }, [tracks]);

  const toPlayerTrack = (t: Track) => ({
    id: t.id,
    title: t.title,
    audioFile: t.audioFile,
    coverImage: t.coverImage ?? null,
    genre: t.genre,
    owner: t.owner,
  });

  const handlePlayMostLoved = () => {
    if (!creatorInfo?.mostLovedTrack) return;
    const representative = creatorInfo.mostLovedTrack;
    const candidates = tracks.map(toPlayerTrack);
    playPreview(toPlayerTrack(representative), {
      candidates,
      previewFraction: 0.5,
    });
  };

  const handlePlayTrack = (track: Track) => {
    const candidates = tracks.map(toPlayerTrack);
    playPreview(toPlayerTrack(track), {
      candidates,
      previewFraction: 0.5,
    });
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
      {/* Back + header */}
      <Box
        sx={{
          mb: 3,
          display: "flex",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 2,
        }}
      >
        <Box sx={{ display: "flex", alignItems: "center", gap: 1.5 }}>
          <IconButton
            sx={{
              color: "#e5e7eb",
              border: "1px solid rgba(75,85,99,0.9)",
            }}
            onClick={() => navigate(-1)}
          >
            <ArrowBackIosNewIcon sx={{ fontSize: 16 }} />
          </IconButton>
          <Box>
            <Typography
              variant="overline"
              sx={{
                color: "rgba(249,250,251,0.8)",
                letterSpacing: 2,
                textTransform: "uppercase",
              }}
            >
              Creator
            </Typography>
            <Typography
              variant="h5"
              sx={{
                fontWeight: 800,
                color: "#f9fafb",
              }}
            >
              {creatorInfo?.username || "Unknown artist"}
            </Typography>
          </Box>
        </Box>
      </Box>

      {/* Hero */}
      <Box sx={{ mb: 4 }}>
        {fetching && !data ? (
          <Skeleton
            variant="rectangular"
            height={220}
            sx={{ borderRadius: 3 }}
          />
        ) : !creatorInfo ? (
          <Card
            sx={{
              borderRadius: 3,
              bgcolor: "#020617",
              border: "1px solid rgba(55,65,81,0.8)",
            }}
          >
            <CardContent sx={{ p: 3 }}>
              <Typography sx={{ color: "#9ca3af" }}>
                This creator hasn’t uploaded any public tracks yet.
              </Typography>
            </CardContent>
          </Card>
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
            <CardContent
              sx={{
                p: { xs: 2.5, md: 3 },
                display: "flex",
                flexDirection: { xs: "column", md: "row" },
                gap: 3,
                alignItems: { xs: "flex-start", md: "center" },
              }}
            >
              {/* Avatar + info */}
              <Box
                sx={{
                  display: "flex",
                  alignItems: "center",
                  gap: 2,
                  flex: 1,
                }}
              >
                <Avatar
                  src={getCoverSrc(creatorInfo.coverImage)}
                  sx={{
                    width: 80,
                    height: 80,
                    bgcolor: "#020617",
                    fontSize: 30,
                    fontWeight: 700,
                    border: "2px solid rgba(248,250,252,0.8)",
                  }}
                >
                  {creatorInfo.username.charAt(0).toUpperCase()}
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
                    {creatorInfo.username}
                  </Typography>
                  <Typography
                    variant="body2"
                    sx={{
                      color: "rgba(226,232,240,0.95)",
                    }}
                  >
                    {creatorInfo.trackCount}{" "}
                    {creatorInfo.trackCount === 1 ? "track" : "tracks"} ·{" "}
                    {creatorInfo.totalLikes.toLocaleString()} likes ·{" "}
                    {creatorInfo.totalComments.toLocaleString()} comments
                  </Typography>
                  <Box sx={{ mt: 1, display: "flex", gap: 1, flexWrap: "wrap" }}>
                    {(creatorInfo.genres.length
                      ? creatorInfo.genres
                      : ["Eclectic"]
                    ).slice(0, 3).map((g) => (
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
                  </Box>
                </Box>
              </Box>

              {/* Right: play most loved */}
              <Box
                sx={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: { xs: "flex-start", md: "flex-end" },
                  gap: 1,
                  minWidth: { xs: "100%", md: 220 },
                }}
              >
                <Box
                  sx={{
                    display: "flex",
                    alignItems: "center",
                    gap: 1,
                  }}
                >
                  {/* Important: use component="div" to avoid nested buttons
                      when placed inside clickable areas. Here it’s safe but
                      we keep the pattern consistent. */}
                  <IconButton
                    component="div"
                    sx={{
                      bgcolor: "#f97316",
                      "&:hover": { bgcolor: "#ea580c" },
                      color: "#020617",
                    }}
                    onClick={handlePlayMostLoved}
                    disabled={!creatorInfo.mostLovedTrack}
                  >
                    <PlayArrowIcon />
                  </IconButton>
                  <Box>
                    <Typography
                      variant="body2"
                      sx={{ color: "#f9fafb", fontWeight: 600 }}
                    >
                      Play popular
                    </Typography>
                    <Typography
                      variant="caption"
                      sx={{ color: "rgba(226,232,240,0.85)" }}
                    >
                      Start from their most loved track
                    </Typography>
                  </Box>
                </Box>

                {creatorInfo.mostLovedTrack && (
                  <Typography
                    variant="caption"
                    sx={{
                      color: "rgba(226,232,240,0.9)",
                      mt: 0.5,
                    }}
                  >
                    Most loved:{" "}
                    <Box
                      component="span"
                      sx={{ fontWeight: 600, color: "#fef3c7" }}
                    >
                      {creatorInfo.mostLovedTrack.title}
                    </Box>
                  </Typography>
                )}
              </Box>
            </CardContent>
          </Card>
        )}
      </Box>

      {/* Tracks list */}
      <Box sx={{ mb: 2 }}>
        <Typography
          variant="subtitle1"
          sx={{
            fontWeight: 700,
            color: "#e5e7eb",
            mb: 1,
          }}
        >
          All tracks
        </Typography>
        <Typography variant="caption" sx={{ color: "#9ca3af" }}>
          Public uploads from this creator.
        </Typography>
      </Box>

      {fetching && !data ? (
        <Grid container spacing={2.5}>
          {Array.from({ length: 4 }).map((_, i) => (
            <Grid item xs={12} key={i}>
              <Skeleton
                variant="rectangular"
                height={80}
                sx={{ borderRadius: 2 }}
              />
            </Grid>
          ))}
        </Grid>
      ) : tracks.length === 0 ? (
        <Typography sx={{ color: "#9ca3af", mt: 2 }}>
          No public tracks yet.
        </Typography>
      ) : (
        <Grid container spacing={2.5}>
          {tracks.map((track) => {
            const src = getCoverSrc(track.coverImage);
            return (
              <Grid item xs={12} key={track.id}>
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
                        width: 64,
                        height: 64,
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

                    {/* Info */}
                    <Box
                      sx={{
                        flex: 1,
                        minWidth: 0,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                        gap: 0.25,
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
                        {track.genre || "Uncategorized"}
                      </Typography>
                      <Box
                        sx={{
                          mt: 0.5,
                          display: "flex",
                          alignItems: "center",
                          gap: 1.25,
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

                    {/* Right actions */}
                    <Box
                      sx={{
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "center",
                        alignItems: "flex-end",
                        minWidth: 56,
                      }}
                      onClick={(e) => e.stopPropagation()}
                    >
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
                          handlePlayTrack(track);
                        }}
                      >
                        <PlayArrowIcon fontSize="small" />
                      </IconButton>
                    </Box>
                  </CardActionArea>
                </Card>
              </Grid>
            );
          })}
        </Grid>
      )}
    </Box>
  );
}
