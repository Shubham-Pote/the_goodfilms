import { memo, useEffect, useRef } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { Link } from "react-router-dom";
import { Film } from "lucide-react";
import { TMDB_IMG, posterSources, prefetchTitle, type CatalogItem } from "@/lib/tmdb";

export const PosterLink = memo(function PosterLink({ item, mediaType = "movie", children }: { children?: React.ReactNode; item: CatalogItem; mediaType?: string }) {
  const title = item.title || item.name || "Untitled";
  const year = (item.release_date || item.first_air_date)?.slice(0, 4);
  const type = item.media_type || mediaType;

  const client = useQueryClient();
  const timer = useRef<number | undefined>(undefined);
  function cancel() {
    window.clearTimeout(timer.current);
  }
  useEffect(() => cancel, []);

  function prepare() {
    cancel();
    const network = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
    if (!navigator.onLine || network?.saveData || network?.effectiveType?.includes("2g") || network?.effectiveType === "3g") return;
    timer.current = window.setTimeout(() => void prefetchTitle(client, type, item.id), 500);
  }

  return (
    <Link to={`/title/${type}/${item.id}`} className="poster-link"
      onPointerEnter={(event) => { if (event.pointerType === "mouse") prepare(); }}
      onPointerLeave={cancel} onFocus={prepare} onBlur={cancel}>
      <div className="poster-art">
        <Film size={24} aria-hidden="true" />
        {item.poster_path && <img src={`${TMDB_IMG}/w342${item.poster_path}`} srcSet={posterSources(item.poster_path)} sizes="auto, (max-width: 680px) 39vw, 17vw" alt="" loading="lazy" decoding="async"
          onError={(event) => { event.currentTarget.hidden = true; }} />}
      </div>
      <span className="poster-title">{title}</span>
      {children ?? <span className="poster-meta">{type === "movie" ? "Film" : "Series"}{year && ` · ${year}`}</span>}
    </Link>
  );
});
