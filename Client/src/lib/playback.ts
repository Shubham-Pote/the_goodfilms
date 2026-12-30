import { useEffect, useState, type RefObject } from "react";
import { useQuery } from "@tanstack/react-query";
import { requestJson } from "./api";
import { positiveInt, saveProgress, type Playback, type Position, type Preview } from "./history";

const servers = [
  { value: "videasy", label: "VIDEASY WS" },
  { value: "vidfast", label: "VIDFAST" },
  { value: "twoEmbed", label: "2EMBED" },
] as const;

type ServerName = typeof servers[number]["value"];
type PlayerUrls = Record<ServerName, string | null>;

function sourceUrl(server: ServerName, raw: string, tv: boolean) {
  if (!URL.canParse(raw)) return null;
  const url = new URL(raw);
  if (url.protocol !== "https:") return null;
  if (server !== "videasy") return raw;

  if (url.hostname === "player.videasy.net") {
    url.hostname = "player.videasy.ws";
  }

  if (!url.pathname.startsWith("/embed/")) {
    const pathParts = url.pathname.split("/").filter(Boolean);
    if (pathParts.length > 0) {
      url.pathname = `/embed/${pathParts.join("/")}`;
    }
  }

  url.searchParams.set("color", "F4BF75");
  url.searchParams.set("overlay", "true");
  if (tv) {
    url.searchParams.set("nextEpisode", "true");
    url.searchParams.set("autoplayNextEpisode", "true");
    url.searchParams.set("episodeSelector", "true");
  }
  return url.href;
}

export function usePlayback(initial: Playback, frame: RefObject<HTMLIFrameElement | null>, preview?: Preview) {
  const { contentId, contentType, season } = initial;
  const [episode, setEpisode] = useState(initial.episode);
  const [preferred, setPreferred] = useState<ServerName>("videasy");
  const path = `/api/movies/player/${contentType}/${contentId}` +
    (contentType === "tv" ? `?s=${season}&e=${episode}` : "");
  const { data, isPending, refetch, isFetching } = useQuery({
    queryKey: ["player", path],
    queryFn: ({ signal }) => requestJson<{ servers: PlayerUrls }>(path, "Playback unavailable", { signal }),
    retry: (count, error) => count < 1 && (error instanceof TypeError || error.name === "TimeoutError"),
    refetchOnWindowFocus: false,
  });
  const options = servers.flatMap((server) => {
    const raw = data?.servers?.[server.value];
    const src = raw && sourceUrl(server.value, raw, contentType === "tv");
    return src ? [{ ...server, src }] : [];
  });
  const active = options.find((option) => option.value === preferred) ?? options[0];
  const src = active?.src;

  useEffect(() => {
    const playback = { contentId, contentType, season, episode };
    if (src) void saveProgress(playback, undefined, preview).catch(console.warn);
  }, [contentId, contentType, season, episode, preview, src]);

  useEffect(() => {
    if (!src) return;
    const origin = new URL(src).origin;
    let pending: { playback: Playback; position: Position } | undefined;
    let timer: number | undefined;
    function flush() {
      window.clearTimeout(timer);
      timer = undefined;
      if (!pending) return;
      void saveProgress(pending.playback, pending.position, preview).catch(console.warn);
      pending = undefined;
    }
    function onMessage(event: MessageEvent) {
      if (!frame.current || event.source !== frame.current.contentWindow || event.origin !== origin) return;
      let payload;
      try {
        payload = typeof event.data === "string" ? JSON.parse(event.data) : event.data;
      } catch { return; }
      if (!payload || typeof payload !== "object") return;
      const ended = payload.event === "ended";
      const progress = ended && Number.isFinite(payload.duration) && payload.duration > 0
        ? payload.duration : payload.progress;
      if (Number.isFinite(progress) && progress >= 0) {
        const playback = {
          contentId, contentType,
          season: positiveInt(payload.season, season),
          episode: positiveInt(payload.episode, episode),
        };
        if (pending && (pending.playback.episode !== playback.episode || pending.playback.season !== playback.season)) flush();
        pending = { playback, position: {
          progress,
          duration: Number.isFinite(payload.duration) && payload.duration > 0 ? payload.duration : 0,
          timestamp: Number.isFinite(payload.timestamp) ? payload.timestamp : 0,
        } };
        if (ended || payload.event === "pause" || payload.event === "nextEpisode") flush();
        else timer ??= window.setTimeout(flush, 2000);
      }
      if (payload.event === "nextEpisode" && contentType === "tv") setEpisode(episode + 1);
    }
    window.addEventListener("message", onMessage);
    window.addEventListener("pagehide", flush);
    document.addEventListener("visibilitychange", flush);
    return () => {
      window.removeEventListener("message", onMessage);
      window.removeEventListener("pagehide", flush);
      document.removeEventListener("visibilitychange", flush);
      flush();
    };
  }, [frame, src, contentId, contentType, season, episode, preview]);

  return { active, options, isPending: isPending || isFetching, setPreferred, refetch };
}
