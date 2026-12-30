import { useDailyProgramme } from "@/lib/programme";
import { useLayoutEffect, useRef, useState } from "react";
import { Link, useLocation, useSearchParams } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";
import { ArrowUpRight, SlidersHorizontal, X } from "lucide-react";
import { MovieRow } from "@/components/Shelf";
import { Footer } from "@/components/Footer";
import { Sheet, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { TMDB_IMG, useCollection } from "@/lib/tmdb";

export const GENRES = [
  ["28", "Action"], ["12", "Adventure"], ["16", "Animation"], ["35", "Comedy"],
  ["80", "Crime"], ["99", "Documentary"], ["18", "Drama"], ["10751", "Family"],
  ["14", "Fantasy"], ["36", "History"], ["27", "Horror"], ["10402", "Music"],
  ["9648", "Mystery"], ["10749", "Romance"], ["878", "Sci-Fi"], ["53", "Thriller"],
  ["10770", "TV Movie"], ["10752", "War"], ["37", "Western"],
].map(([id, name]) => ({ id: id!, name: name! }));

const languages = [
  ["en", "English"], ["hi", "Hindi"], ["mr", "Marathi"], ["ta", "Tamil"],
  ["te", "Telugu"], ["ml", "Malayalam"], ["kn", "Kannada"], ["bn", "Bengali"],
  ["pa", "Punjabi"], ["gu", "Gujarati"], ["ja", "Japanese"], ["ko", "Korean"],
  ["fr", "French"], ["es", "Spanish"], ["it", "Italian"], ["de", "German"],
  ["zh", "Mandarin"], ["yue", "Cantonese"], ["pt", "Portuguese"], ["ar", "Arabic"],
].map(([id, name]) => ({ id: id!, name: name! }));

export const TV_CATEGORIES = [
  { title: "Popular TV shows", endpoint: "/tv/popular", mediaType: "tv" },
  { title: "Top rated", endpoint: "/tv/top_rated", mediaType: "tv" },
  { title: "Airing today", endpoint: "/tv/airing_today", mediaType: "tv" },
  { title: "On the air", endpoint: "/tv/on_the_air", mediaType: "tv" },
  { title: "Crime", endpoint: "/discover/tv?with_genres=80", mediaType: "tv" },
  { title: "Drama", endpoint: "/discover/tv?with_genres=18", mediaType: "tv" },
  { title: "Comedy", endpoint: "/discover/tv?with_genres=35", mediaType: "tv" },
  { title: "Sci-Fi & fantasy", endpoint: "/discover/tv?with_genres=10765", mediaType: "tv" },
  { title: "Mystery", endpoint: "/discover/tv?with_genres=9648", mediaType: "tv" },
];

export const ANIME_CATEGORIES = [
  { title: "Popular anime", endpoint: "/discover/tv?with_genres=16&with_original_language=ja", mediaType: "tv" },
  { title: "Top rated", endpoint: "/discover/tv?with_genres=16&with_original_language=ja&sort_by=vote_average.desc&vote_count.gte=100", mediaType: "tv" },
  { title: "Anime movies", endpoint: "/discover/movie?with_genres=16&with_original_language=ja", mediaType: "movie" },
  { title: "Action & adventure", endpoint: "/discover/tv?with_genres=16,10759&with_original_language=ja", mediaType: "tv" },
  { title: "Sci-Fi & fantasy", endpoint: "/discover/tv?with_genres=16,10765&with_original_language=ja", mediaType: "tv" },
  { title: "Comedy", endpoint: "/discover/tv?with_genres=16,35&with_original_language=ja", mediaType: "tv" },
  { title: "Drama", endpoint: "/discover/tv?with_genres=16,18&with_original_language=ja", mediaType: "tv" },
];

const tvGenres = [
  ["10759", "Action & Adventure"], ["16", "Animation"], ["35", "Comedy"], ["80", "Crime"],
  ["99", "Documentary"], ["18", "Drama"], ["10751", "Family"], ["10762", "Kids"],
  ["9648", "Mystery"], ["10764", "Reality"], ["10765", "Sci-Fi & Fantasy"],
  ["10766", "Soap"], ["10767", "Talk"], ["10768", "War & Politics"], ["37", "Western"],
].map(([id, name]) => ({ id: id!, name: name! }));

// TV combines genres that have separate IDs for movies.
const animeMovieGenres: Record<string, [string, string][]> = {
  "10759": [["28", "Action"], ["12", "Adventure"]],
  "10765": [["878", "Sci-Fi"], ["14", "Fantasy"]],
};
const animeGenres = tvGenres.filter(g => ["10759", "35", "80", "18", "10751", "9648", "10765"].includes(g.id));

const collections = [
  ["Popular movies", "/movie/popular"],
  ["Top rated", "/movie/top_rated"],
  ["In theatres", "/movie/now_playing"],
  ["Upcoming", "/movie/upcoming"],
  ["Action & adventure", "/discover/movie?with_genres=28,12"],
  ["Comedy", "/discover/movie?with_genres=35"],
  ["Horror", "/discover/movie?with_genres=27"],
  ["Romance", "/discover/movie?with_genres=10749"],
  ["Sci-Fi & fantasy", "/discover/movie?with_genres=878,14"],
  ["Mystery & thriller", "/discover/movie?with_genres=9648,53"],
].map(([title, endpoint]) => ({ title: title!, endpoint: endpoint!, mediaType: "movie" }));

export function CatalogPage({ tab }: { tab: "movies" | "tv" | "anime" }) {
  const [params, setParams] = useSearchParams();
  const [open, setOpen] = useState(false);
  const anime = tab === "anime";
  const heading = anime ? "Anime" : tab === "tv" ? "TV Shows" : "Movies";
  const noun = tab === "tv" ? "TV shows" : tab;
  const mediaType = tab === "movies" ? "movie" : "tv";
  const categories = anime ? ANIME_CATEGORIES : tab === "tv" ? TV_CATEGORIES : collections;
  const genres = anime ? animeGenres : tab === "tv" ? tvGenres : GENRES;
  const genre = genres.find(g => g.id === params.get("genre"));
  const language = anime ? undefined : languages.find(l => l.id === params.get("language"));
  const filters = new URLSearchParams();
  if (genre) filters.set("with_genres", anime ? "16," + genre.id : genre.id);
  if (anime) filters.set("with_original_language", "ja");
  else if (language) filters.set("with_original_language", language.id);
  const label = [language?.name, genre?.name].filter(Boolean).join(" ");
  const endpoint = "/discover/" + mediaType + "?" + filters;
  const strips = label ? [
    { title: label + " " + noun, endpoint, mediaType },
    { title: "Top rated " + label, endpoint: endpoint + "&sort_by=vote_average.desc&vote_count.gte=100", mediaType },
  ] : categories;
  if (anime && genre) {
    for (const [id, name] of animeMovieGenres[genre.id] ?? [[genre.id, genre.name]]) {
      strips.push({
        title: name + " anime movies",
        endpoint: "/discover/movie?with_genres=16," + id + "&with_original_language=ja",
        mediaType: "movie",
      });
    }
  }
  const useCatalogArt = !!label || mediaType === "tv";
  const { data } = useCollection(strips[0]!.endpoint, useCatalogArt);
  const { dayIndex, artwork } = useDailyProgramme();
  const today = new Date(dayIndex * 86_400_000).toLocaleDateString("en-GB", {
    day: "numeric", month: "short", timeZone: "UTC",
  });
  const matches = useCatalogArt ? data?.filter(item => item.backdrop_path && (item.title || item.name)) : undefined;
  const pick = matches?.length ? matches[dayIndex % matches.length] : undefined;
  const still = pick ? { id: pick.id, title: pick.title || pick.name, image: pick.backdrop_path }
    : mediaType === "movie" ? artwork : null;
  const { key } = useLocation();
  const client = useQueryClient();
  const page = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const cacheKey = ["movie-scroll", key];
    const position = client.getQueryData<{ top: number; offsets: number[] }>(cacheKey);
    const root = page.current!;
    const tracks = () => Array.from(root.querySelectorAll(".shelf-track"));
    tracks().forEach((row, i) => { row.scrollLeft = position?.offsets[i] ?? 0; });
    window.scrollTo(0, position?.top ?? 0);
    return () => {
      client.setQueryData(cacheKey, { top: window.scrollY, offsets: tracks().map(row => row.scrollLeft) });
    };
  }, [client, key]);

  function apply(form?: HTMLFormElement) {
    const next = new URLSearchParams({ tab });
    if (form) new FormData(form).forEach((value, field) => {
      if (typeof value === "string" && value) next.set(field, value);
    });
    setOpen(false);
    setParams(next);
  }

  return (
    <main className="site-wrap movies" ref={page}>
      <header className="film-mast">
        {still && <img key={still.id} src={`${TMDB_IMG}/w1280${still.image}`} alt="" fetchPriority="high"
          onError={event => { event.currentTarget.hidden = true; }} />}
        <div>
          <h1>{heading}<span>.</span></h1>
          <Sheet open={open} onOpenChange={setOpen}>
            <SheetTrigger className="film-filter" aria-label={"Filter " + noun}>
              <SlidersHorizontal size={15} />{label || "Filters"}
            </SheetTrigger>
            <SheetContent side="bottom" className="film-filter-panel" aria-describedby={undefined}>
              <SheetTitle>Filter {noun}</SheetTitle>
              <form onSubmit={event => { event.preventDefault(); apply(event.currentTarget); }}>
                <label>Genre
                  <select name="genre" defaultValue={genre?.id ?? ""}>
                    <option value="">All genres</option>
                    {genres.map(g => <option key={g.id} value={g.id}>{g.name}</option>)}
                  </select>
                </label>
                {!anime && <label>Original language
                  <select name="language" defaultValue={language?.id ?? ""}>
                    <option value="">All languages</option>
                    {languages.map(l => <option key={l.id} value={l.id}>{l.name}</option>)}
                  </select>
                </label>}
                <Button type="submit">Show {noun}</Button>
              </form>
            </SheetContent>
          </Sheet>
          {label && <button className="film-clear" aria-label="Clear filters" onClick={() => apply()}><X size={16} /></button>}
        </div>
        {still && <Link to={`/title/${mediaType}/${still.id}`}><span>{still.title}</span><ArrowUpRight size={15} /></Link>}
      </header>
      {strips.map((strip, i) => (
        <MovieRow key={strip.endpoint} {...strip} movies anime={anime} showUnavailable={i === 0}
          title={strip.endpoint === "/tv/airing_today" ? `${strip.title} · ${today}` : strip.title} />
      ))}
      <Footer />
    </main>
  );
}
