import { useEffect, useRef } from "react";
import { useLocation, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { ArrowLeft, Play, Server } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "../components/ui/select";
import { usePlayback } from "@/lib/playback";
import { positiveInt, type Playback } from "@/lib/history";

export function PlayerPage() {
  const { type, id } = useParams();
  const [searchParams] = useSearchParams();

  if (!id || !/^\d+$/.test(id) || (type !== "tv" && type !== "anime" && type !== "movie")) {
    return <p role="alert">Invalid playback link.</p>;
  }
  return <Player playback={{
    contentId: id, contentType: type,
    season: positiveInt(searchParams.get("s")), episode: positiveInt(searchParams.get("e")),
  }} />;
}

function Player({ playback }: { playback: Playback }) {
  const { contentType: type, contentId: id } = playback;
  const navigate = useNavigate();
  const { state } = useLocation();
  const frame = useRef<HTMLIFrameElement>(null);
  const { active, options, isPending, setPreferred, refetch } = usePlayback(playback, frame, state?.preview);
  const playerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  useEffect(() => {
    const requestFullscreen = async () => {
      if (!playerRef.current) return;
      try {
        await playerRef.current.requestFullscreen();
      } catch (err) {
        // browser may block without user gesture
      }
    };

    requestFullscreen();
  }, []);

  return (
    <div ref={playerRef} className="player-shell fixed inset-0 bg-black text-white">
      <div className="player-toolbar absolute top-2 left-2 md:top-4 md:left-4">
        <button
          onClick={() => navigate(state?.returnTo || `/title/${type}/${id}`, { replace: true })}
          className="player-control size-11 flex items-center justify-center"
          aria-label="Go back"
        >
          <ArrowLeft size={16} />
        </button>
      </div>

      <div className="player-toolbar absolute top-2 right-2 md:top-4 md:right-4 flex items-center gap-2">
        <div className="player-control flex items-center gap-2 px-1">
          <div className="pl-3 flex items-center text-zinc-300">
            <Server size={12} />
          </div>
          <Select
            value={active?.value ?? ""}
            onValueChange={(value) => {
              const option = options.find((item) => item.value === value);
              if (option) setPreferred(option.value);
            }}
            disabled={!active}
          >
            <SelectTrigger aria-label="Playback server" className="bg-transparent border-0 text-xs font-bold text-white w-28 min-h-10 cursor-pointer">
              <SelectValue placeholder="Server" />
            </SelectTrigger>
            <SelectContent portalContainer={playerRef.current} className="min-w-[7rem]">
              {options.map((option) => (
                <SelectItem
                  key={option.value}
                  value={option.value}
                  className="cursor-pointer text-xs font-semibold"
                >
                  {option.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      <div className="player-stage absolute inset-0">
        {active ? (
          <iframe
            ref={frame}
            src={active.src}
            className="absolute inset-0 w-full h-full"
            frameBorder="0"
            allowFullScreen
            allow="encrypted-media"
            title="Video Player"
          ></iframe>
        ) : (
          <div className="absolute inset-0 flex flex-col gap-4 items-center justify-center p-6 text-center text-muted-foreground" role="status">
            {!isPending && <button className="player-control px-4" onClick={() => void refetch()}>Try again</button>}
            <Play size={35} className="text-primary" aria-hidden="true" />
            <p>{!isPending ? "This playback source is unavailable." : "Loading playback sources…"}</p>
          </div>
        )}
      </div>

    </div>
  );
}
