// src/player/PlayerProvider.tsx
import React, {
    createContext,
    useContext,
    useEffect,
    useRef,
    useState,
  } from "react";
  import { GlobalPlayerBar } from "./GlobalPlayerBar";
  
  export type PlayerTrack = {
    id: string;
    title: string;
    audioFile: string; // raw path from backend, e.g. "tracks/foo.m4a"
    coverImage?: string | null;
    genre?: string | null;
    owner?: { id: string; username: string };
  };
  
  type PlayerMode = "idle" | "preview" | "full";
  type RepeatMode = "off" | "one" | "all";
  
  type PlayerContextValue = {
    mode: PlayerMode;
    queue: PlayerTrack[];
    currentTrack: PlayerTrack | null;
    currentIndex: number;
    isPlaying: boolean;
    currentTime: number;
    duration: number;
    repeatMode: RepeatMode;
  
    playPreview: (
      track: PlayerTrack,
      opts?: { candidates?: PlayerTrack[]; previewFraction?: number }
    ) => void;
    playFull: (track: PlayerTrack, queue?: PlayerTrack[]) => void;
    togglePlayPause: () => void;
    playNext: () => void;
    playPrev: () => void;
    addToQueue: (track: PlayerTrack) => void;
    playNextAfterCurrent: (track: PlayerTrack) => void;
    toggleRepeatMode: () => void;
    seekTo: (seconds: number) => void;
    playFromQueueIndex: (index: number) => void;
  };
  
  const PlayerContext = createContext<PlayerContextValue | null>(null);
  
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
  
  export function PlayerProvider({ children }: { children: React.ReactNode }) {
    const audioRef = useRef<HTMLAudioElement | null>(null);
  
    const [queue, setQueue] = useState<PlayerTrack[]>([]);
    const [currentIndex, setCurrentIndex] = useState<number>(-1);
    const [mode, setMode] = useState<PlayerMode>("idle");
    const [previewFraction, setPreviewFraction] = useState<number | null>(null);
    const [isPlaying, setIsPlaying] = useState(false);
    const [currentTime, setCurrentTime] = useState(0);
    const [duration, setDuration] = useState(0);
    const [repeatMode, setRepeatMode] = useState<RepeatMode>("off");
  
    const currentTrack = currentIndex >= 0 ? queue[currentIndex] : null;
  
    // Load audio when currentTrack changes
    useEffect(() => {
      const audio = audioRef.current;
      if (!audio || !currentTrack) return;
  
      audio.src = getMediaUrl(currentTrack.audioFile);
      audio.currentTime = 0;
      audio
        .play()
        .then(() => setIsPlaying(true))
        .catch(() => setIsPlaying(false));
    }, [currentTrack?.id]);
  
    // Wire timeupdate, ended, play, pause events
    useEffect(() => {
      const audio = audioRef.current;
      if (!audio) return;
  
      const handleTimeUpdate = () => {
        setCurrentTime(audio.currentTime);
        setDuration(audio.duration || 0);
  
        if (mode === "preview" && previewFraction && audio.duration > 0) {
          const limit = audio.duration * previewFraction;
          if (audio.currentTime >= limit) {
            if (queue.length > 1 && currentTrack) {
              const others = queue.filter((t) => t.id !== currentTrack.id);
              if (others.length) {
                const next =
                  others[Math.floor(Math.random() * others.length)];
                const newQueue = [
                  next,
                  ...others.filter((t) => t.id !== next.id),
                ];
                setQueue(newQueue);
                setCurrentIndex(0);
                return;
              }
            }
            audio.pause();
            setIsPlaying(false);
          }
        }
      };
  
      const handleEnded = () => {
        if (mode === "preview") {
          setIsPlaying(false);
          return;
        }
  
        if (repeatMode === "one") {
          audio.currentTime = 0;
          audio.play().catch(() => undefined);
          return;
        }
  
        if (queue.length === 0) {
          setIsPlaying(false);
          setMode("idle");
          return;
        }
  
        if (currentIndex < queue.length - 1) {
          setCurrentIndex((i) => i + 1);
        } else if (repeatMode === "all") {
          setCurrentIndex(0);
        } else {
          setIsPlaying(false);
        }
      };
  
      const handlePlay = () => setIsPlaying(true);
      const handlePause = () => setIsPlaying(false);
  
      audio.addEventListener("timeupdate", handleTimeUpdate);
      audio.addEventListener("ended", handleEnded);
      audio.addEventListener("play", handlePlay);
      audio.addEventListener("pause", handlePause);
  
      return () => {
        audio.removeEventListener("timeupdate", handleTimeUpdate);
        audio.removeEventListener("ended", handleEnded);
        audio.removeEventListener("play", handlePlay);
        audio.removeEventListener("pause", handlePause);
      };
    }, [mode, previewFraction, queue, currentIndex, repeatMode, currentTrack?.id]);
  
    // --- API methods ----------------------------------------------------------
  
    const playPreview = (
      track: PlayerTrack,
      opts?: { candidates?: PlayerTrack[]; previewFraction?: number }
    ) => {
      setMode("preview");
      setPreviewFraction(opts?.previewFraction ?? 0.5);
      const pool =
        opts?.candidates && opts.candidates.length ? opts.candidates : [track];
      setQueue(pool);
      const idx = pool.findIndex((t) => t.id === track.id);
      setCurrentIndex(idx >= 0 ? idx : 0);
    };
  
    const playFull = (track: PlayerTrack, q?: PlayerTrack[]) => {
      setMode("full");
      setPreviewFraction(null);
      if (q && q.length) {
        setQueue(q);
        const idx = q.findIndex((t) => t.id === track.id);
        setCurrentIndex(idx >= 0 ? idx : 0);
      } else {
        setQueue([track]);
        setCurrentIndex(0);
      }
    };
  
    const togglePlayPause = () => {
      const audio = audioRef.current;
      if (!audio) return;
      if (audio.paused) {
        audio.play().catch(() => undefined);
      } else {
        audio.pause();
      }
    };
  
    const playNext = () => {
      if (queue.length === 0) return;
      if (currentIndex < queue.length - 1) {
        setCurrentIndex((i) => i + 1);
      } else if (repeatMode === "all") {
        setCurrentIndex(0);
      }
    };
  
    const playPrev = () => {
      if (queue.length === 0) return;
      if (currentIndex > 0) {
        setCurrentIndex((i) => i - 1);
      }
    };
  
    const addToQueue = (track: PlayerTrack) => {
      setQueue((q) => [...q, track]);
    };
  
    const playNextAfterCurrent = (track: PlayerTrack) => {
      setQueue((q) => {
        if (!currentTrack) return [...q, track];
        const idx = q.findIndex((t) => t.id === currentTrack.id);
        if (idx === -1) return [...q, track];
        const newQ = [...q];
        newQ.splice(idx + 1, 0, track);
        return newQ;
      });
    };
  
    const toggleRepeatMode = () => {
      setRepeatMode((m) =>
        m === "off" ? "one" : m === "one" ? "all" : "off"
      );
    };
  
    const seekTo = (seconds: number) => {
      const audio = audioRef.current;
      if (!audio || !isFinite(seconds)) return;
      const clamped = Math.max(0, Math.min(seconds, audio.duration || seconds));
      audio.currentTime = clamped;
    };
  
    const playFromQueueIndex = (index: number) => {
      if (index < 0 || index >= queue.length) return;
      setMode("full");
      setPreviewFraction(null);
      setCurrentIndex(index);
    };
  
    const value: PlayerContextValue = {
      mode,
      queue,
      currentTrack,
      currentIndex,
      isPlaying,
      currentTime,
      duration,
      repeatMode,
      playPreview,
      playFull,
      togglePlayPause,
      playNext,
      playPrev,
      addToQueue,
      playNextAfterCurrent,
      toggleRepeatMode,
      seekTo,
      playFromQueueIndex,
    };
  
    return (
      <PlayerContext.Provider value={value}>
        {children}
        {/* Single hidden audio element for the whole app */}
        <audio ref={audioRef} />
        {/* Global bar always lives here */}
        <GlobalPlayerBar />
      </PlayerContext.Provider>
    );
  }
  
  export const usePlayer = () => {
    const ctx = useContext(PlayerContext);
    if (!ctx) {
      throw new Error("usePlayer must be used within PlayerProvider");
    }
    return ctx;
  };
  