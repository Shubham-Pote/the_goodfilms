import { useState } from "react";
import { Link } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { Ellipsis, Info, Play, Share2, Star } from "lucide-react";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "./ui/sheet";
import { PosterLink } from "./PosterLink";
import { completed, historyQuery, titlePreview } from "@/lib/history";
import { TMDB_IMG, type CatalogItem } from "@/lib/tmdb";

function PosterActions({ item, type, playable }: { item: CatalogItem; type: string; playable: boolean }) {
  const title = item.title || item.name || "Untitled";
  const path = `/title/${type}/${item.id}`;
  const { data: history = [] } = useQuery(historyQuery);
  const resume = history.find(entry => entry.contentId === String(item.id) && entry.contentType === type && entry.progress && !completed(entry));
  const episode = type === "tv" ? `?s=${resume?.season || 1}&e=${resume?.episode || 1}` : "";
  const [message, setMessage] = useState("");

  async function share() {
    const url = new URL(path, location.origin).href;
    try {
      if (navigator.share) return await navigator.share({ title, url });
      await navigator.clipboard.writeText(url);
      setMessage("Link copied");
    } catch (error) {
      if (!(error instanceof Error && error.name === "AbortError")) setMessage(url);
    }
  }

  return (
    <>
      <div className="action-heading">
        {item.poster_path && <img alt="" src={`${TMDB_IMG}/w185${item.poster_path}`} onError={e => { e.currentTarget.hidden = true; }} />}
        <div>
          <SheetTitle>{title}</SheetTitle>
          <p>{[type === "tv" ? "Series" : "Film", (item.release_date || item.first_air_date)?.slice(0, 4), item.vote_average ? item.vote_average.toFixed(1) + "/10" : ""].filter(Boolean).join(" \u00b7 ")}</p>
        </div>
      </div>
      {playable && <Link to={`/play/${type}/${item.id}${episode}`} state={{ returnTo: location.pathname + location.search, preview: titlePreview(item) }}>
        <Play fill="currentColor" />{resume ? type === "tv" ? `Resume S${resume.season} E${resume.episode}` : "Resume" : type === "tv" ? "Play first episode" : "Watch now"}
      </Link>}
      <Link to={path}><Info />{type === "tv" ? "Details and episodes" : "Movie details"}</Link>
      <button onClick={share}><Share2 />Share</button>
      {message && <p role="status">{message}</p>}
    </>
  );
}

export function CatalogPoster({ item, mediaType = "movie", playable = true, children }: {
  item: CatalogItem;
  mediaType?: string;
  playable?: boolean;
  children?: React.ReactNode;
}) {
  const type = item.media_type || mediaType;
  const title = item.title || item.name;
  return (
    <div className="home-poster">
      <PosterLink item={item} mediaType={mediaType}>{children}</PosterLink>
      <Sheet>
        <SheetTrigger className="card-more" aria-label={`Actions for ${title}`}><Ellipsis /></SheetTrigger>
        <SheetContent side="bottom" className="poster-actions" aria-describedby={undefined}>
          <PosterActions item={item} type={type} playable={playable} />
        </SheetContent>
      </Sheet>
      {!children && !!item.vote_average && <span className="card-score"><Star size={12} fill="currentColor" />{item.vote_average.toFixed(1)}</span>}
      {playable && type === "movie" && (
        <Link className="quick-play" aria-label={`Play ${title}`} to={`/play/movie/${item.id}`}
          state={{ returnTo: location.pathname + location.search, preview: titlePreview(item) }}>
          <Play size={18} fill="currentColor" />
        </Link>
      )}
    </div>
  );
}
