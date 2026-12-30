import { CatalogPoster } from "@/components/CatalogPoster";
import { Footer } from "@/components/Footer";
import { CatalogPage, TV_CATEGORIES, ANIME_CATEGORIES, GENRES } from "./Movies";
import { DropdownMenu } from "radix-ui";
import { useDailyProgramme } from "@/lib/programme";
import { useLiveEvents } from "@/lib/live";
import { useMemo, useEffect, useState, useRef } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { ArrowRight, Ellipsis, Info, Film, Play, Star, X } from "lucide-react";
import gsap from "gsap";
import { FeaturedArtwork } from "@/components/FeaturedArtwork";
import { MovieRow, Shelf } from "@/components/Shelf";
import { Select, SelectContent, SelectItem, SelectTrigger } from "@/components/ui/select";
import { Button } from "../components/ui/button";
import { useQueries, useQuery } from "@tanstack/react-query";
import { completed, cachePreview, historyQuery, removeProgress, titlePreview } from "@/lib/history";
import { TMDB_IMG, catalogQuery, useCollection, type CatalogItem } from "@/lib/tmdb";

function FeaturedHero() {
  const { data = [], isFetching, refetch } = useCollection("/trending/all/day");
  const { data: history = [] } = useQuery(historyQuery);
  const swipe = useRef<[number, number] | null>(null);
  const candidates = data.filter((item) =>
    item.backdrop_path && (item.title || item.name) && (item.media_type === "movie" || item.media_type === "tv")
  );
  const titles = candidates.length >= 13 ? candidates.slice(10, 13) : candidates.slice(0, 3);
  const [activeIndex, setActiveIndex] = useState(0);
  const section = useRef<HTMLElement>(null);
  const featured = titles[activeIndex] ?? titles[0];
  const { data: details } = useQuery({
    ...catalogQuery<{ images?: { logos?: { file_path: string; iso_639_1: string; aspect_ratio: number }[] }; genres?: { name: string }[] }>(
      featured ? `/${featured.media_type}/${featured.id}` : "/trending/all/day", { append_to_response: "images" }
    ),
    enabled: !!featured,
    retry: false,
  });
  const logo = details?.images?.logos?.find(image =>
    image.iso_639_1 === "en" && image.aspect_ratio >= 1.4 && image.aspect_ratio <= 8 && image.file_path.endsWith(".png")
  );


  useEffect(() => {
    if (!featured || !section.current) return;
    const motion = gsap.matchMedia();
    motion.add("(prefers-reduced-motion: no-preference)", () => {
      gsap.timeline()
        .from(".featured-art", { opacity: 0.55, scale: 1.025, duration: 0.62, ease: "power2.out" })
        .from("[data-hero-copy]", { y: 8, opacity: 0.45, stagger: 0.035, duration: 0.34, ease: "power2.out" }, 0.04);
    }, section.current);
    return () => motion.revert();
  }, [featured]);

  if (!featured && isFetching) return (
    <section className="featured hero-loading" role="status" aria-label="Loading spotlight">
      <div aria-hidden="true"><i /><i /><i /><i /></div>
    </section>
  );

  if (!featured) return (
    <section className="feature-message" aria-labelledby="spotlight-title">
      <Film className="feature-placeholder-icon" strokeWidth={0.55} aria-hidden="true" />
      <p className="eyebrow">Spotlight</p>
      <h1 id="spotlight-title">Find your next watch</h1>
      <p className="feature-status" role="status">Featured titles could not load.</p>
      <div className="feature-actions">
        <Button asChild><Link to="/search">Search titles <ArrowRight size={16} /></Link></Button>
        <Button variant="outline" onClick={() => void refetch()}>Try again</Button>
      </div>
    </section>
  );

  const type = featured.media_type || "movie";
  const title = featured.title || featured.name || "Untitled";
  const resume = history.find(item => item.contentType === type && item.contentId === String(featured.id) && item.progress && !completed(item));
  const episode = type === "tv" ? "?s=" + (resume?.season || 1) + "&e=" + (resume?.episode || 1) : "";
  const year = (featured.release_date || featured.first_air_date)?.slice(0, 4);

  return (
    <section ref={section} className="spotlight" aria-label="Spotlight"
      onTouchStart={({ touches }) => {
        const point = touches[0];
        swipe.current = point && touches.length === 1 ? [point.clientX, point.clientY] : null;
      }}
      onTouchEnd={({ changedTouches }) => {
        const point = changedTouches[0];
        if (!point || !swipe.current) return;
        const dx = point.clientX - swipe.current[0];
        if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(point.clientY - swipe.current[1]) * 2)
          setActiveIndex((titles.indexOf(featured) + (dx < 0 ? 1 : -1) + titles.length) % titles.length);
        swipe.current = null;
      }}>
      <div className="featured">
        <FeaturedArtwork key={`${type}-${featured.id}`} src={`${TMDB_IMG}/w1280${featured.backdrop_path}`}
          mobileSrc={`${TMDB_IMG}/w780${featured.backdrop_path}`}
          fallback={featured.poster_path ? `${TMDB_IMG}/w780${featured.poster_path}` : undefined} />
        <div className="art-wash" aria-hidden="true" style={{ backgroundImage: `url("${TMDB_IMG}/w300${featured.backdrop_path}")` }} />
        <div className="featured-copy">
          <p className="eyebrow" data-hero-copy>Spotlight <span>0{titles.indexOf(featured) + 1} / 0{titles.length}</span></p>
          <h1 className={title.length > 34 ? "feature-title-long" : undefined} data-hero-copy>
            {logo && <img key={logo.file_path} className="title-logo" alt="" src={`${TMDB_IMG}/w500${logo.file_path}`}
              onLoad={event => event.currentTarget.classList.add("loaded")} />}
            <span>{title}</span>
          </h1>
          <p className="feature-meta" data-hero-copy>
            <span>{type === "tv" ? "Series" : "Film"}{year && ` · ${year}`}</span>
            {details?.genres?.[0] && <span>{details.genres[0].name}</span>}
            {Boolean(featured.vote_average) && (
              <span className="feature-score" aria-label={`TMDB rating ${featured.vote_average?.toFixed(1)} out of 10`}>
                <Star size={13} fill="currentColor" aria-hidden="true" /> {featured.vote_average?.toFixed(1)}
              </span>
            )}
          </p>
          {featured.overview && <p className="feature-overview" data-hero-copy>{featured.overview}</p>}
          <div className="feature-actions" data-hero-copy>
            <Button asChild><Link className="watch-action" to={`/play/${type}/${featured.id}${episode}`} state={{ returnTo: "/", preview: titlePreview(featured) }}>
              <span><Play size={15} fill="currentColor" /></span> {resume ? type === "tv" ? `Resume S${resume.season} E${resume.episode}` : "Resume" : "Watch now"}
            </Link></Button>
            <Button variant="ghost" asChild><Link className="info-action" to={`/title/${type}/${featured.id}`}><Info /> More info</Link></Button>
          </div>
        </div>
      </div>
      {titles.length > 1 && (
        <div className="spotlight-choices" role="group" aria-label="Choose a spotlight title"
          onKeyDown={event => {
            if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
            event.preventDefault();
            const index = (titles.indexOf(featured) + (event.key === "ArrowRight" ? 1 : -1) + titles.length) % titles.length;
            setActiveIndex(index);
            event.currentTarget.querySelectorAll("button")[index]?.focus();
          }}>
          {titles.map((item, index) => (
            <button type="button" key={`${item.media_type}-${item.id}`} aria-label={item.title || item.name} aria-pressed={featured === item}
              onClick={() => setActiveIndex(index)} className="spotlight-choice">
              <img src={`${TMDB_IMG}/w300${item.backdrop_path}`} alt="" decoding="async" onError={event => { event.currentTarget.hidden = true; }} />
              <small aria-hidden="true">0{index + 1}</small>
              <span>{item.title || item.name}</span>
            </button>
          ))}
        </div>
      )}
    </section>
  );
}

function ContinueWatchingRow() {
  const { data, isPending, refetch } = useQuery(historyQuery);
  const history = useMemo(() => data?.filter(item => !completed(item)) ?? [], [data]);
  const paths = history.map((item) =>
    item.title ? "" : `/${item.contentType === "movie" ? "movie" : "tv"}/${item.contentId}`
  );
  const missing = [...new Set(paths.filter(Boolean))];
  const { metadata, fetching } = useQueries({
    queries: missing.map((path) => catalogQuery<CatalogItem>(path)),
    combine: (results) => ({
      metadata: results.map((result) => result.data),
      fetching: results.some((result) => result.isLoading),
    }),
  });
  const previews = new Map(missing.map((path, index) => [path, metadata[index]]));
  const items = history.flatMap((item, index) => {
    const data = previews.get(paths[index]!);
    return item.title ? [item] : data ? [{ ...item, ...titlePreview(data) }] : [];
  });
  const isLoading = isPending || (!items.length && fetching);

  useEffect(() => {
    if (fetching || !metadata.length) return;
    for (const [index, item] of history.entries()) {
      const data = previews.get(paths[index]!);
      if (data) void cachePreview(item.key, titlePreview(data)).catch(console.warn);
    }
  }, [history, metadata, fetching]);

  async function handleRemoveProgress(key: string) {
    try {
      await removeProgress(key);
      await refetch();
    } catch (error) {
      console.warn("Failed to remove progress", error);
    }
  }

  if (isLoading) return <Shelf home title="Continue watching" loading><div className="resume-skeleton" /></Shelf>;

  if (!items.length) return null;

  return (
    <Shelf home title="Continue watching">
      {items.map((item) => {
        const series = item.contentType !== "movie";
        const percent = item.duration ? Math.min(100, Math.max(0, ((item.progress || 0) / item.duration) * 100)) : 0;
        const { title, artwork: path } = item;
        return (
          <article className="resume-card" key={item.key}>
            <Link to={`/play/${item.contentType}/${item.contentId}${series ? `?s=${item.season || 1}&e=${item.episode || 1}` : ""}`} state={{ returnTo: "/", preview: { title, artwork: path } }}>
              <div className="resume-art">
                <Film size={22} aria-hidden="true" />
                {path && <img src={`${TMDB_IMG}/w500${path}`} alt="" loading="lazy" onError={(event) => { event.currentTarget.hidden = true; }} />}
                <span className="resume-play"><Play size={16} fill="currentColor" /></span>
                <span className="resume-time">
                  <span>{series && item.season && item.episode ? `S${item.season} E${item.episode}  ` : ""}</span>
                  {item.duration && item.progress != null ? Math.ceil((item.duration - item.progress) / 60) + " min left" : ""}
                </span>
                {percent > 0 && <progress value={percent} max={100} aria-label="Playback progress" />}
              </div>
              <span className="poster-title">{title}</span>
            </Link>
            <DropdownMenu.Root>
              <DropdownMenu.Trigger className="resume-menu" aria-label={`Options for ${title}`}><Ellipsis /></DropdownMenu.Trigger>
              <DropdownMenu.Portal>
                <DropdownMenu.Content className="account-dropdown" align="end" sideOffset={4} collisionPadding={8}>
                  <DropdownMenu.Item className="account-dropdown-item" asChild>
                    <Link to={`/title/${series ? "tv" : "movie"}/${item.contentId}`}><Info size={16} /> More info</Link>
                  </DropdownMenu.Item>
                  <DropdownMenu.Item className="account-dropdown-item" onSelect={() => void handleRemoveProgress(item.key)}>
                    <X size={16} /> Remove from Continue watching
                  </DropdownMenu.Item>
                </DropdownMenu.Content>
              </DropdownMenu.Portal>
            </DropdownMenu.Root>
          </article>
        );
      })}
    </Shelf>
  );
}

export function Landing() {
  const [params] = useSearchParams();
  const tab = params.get("tab") || (params.has("genre") ? "movies" : null);
  const catalog = tab === "movies" || tab === "tv" || tab === "anime";
  useEffect(() => { if (!catalog) window.scrollTo(0, 0); }, [catalog, params]);
  return catalog ? <CatalogPage key={tab} tab={tab} /> : <Home />;
}

const moods = [
  { name: "Feel good", image: "8hSjOHRY4OUEpqxszYbMdem8z9C", films: [[116745, "The Secret Life of Walter Mitty"], [150540, "Inside Out"], [120467, "The Grand Budapest Hotel"]] },
  { name: "Mind games", image: "rbZvGN1A1QyZuoKzhCw8QPmf2q0", films: [[77, "Memento"], [1124, "The Prestige"], [11324, "Shutter Island"]] },
  { name: "Late night", image: "iymDDg4upZWgpbSeiE1JCjsSPBs", films: [[64690, "Drive"], [153, "Lost in Translation"], [11104, "Chungking Express"]] },
  { name: "Heartbreak", image: "nlPCdZlHtRNcF6C9hzUH4ebmV1w", films: [[38, "Eternal Sunshine of the Spotless Mind"], [313369, "La La Land"], [666277, "Past Lives"]] },
  { name: "Adrenaline", image: "uT895WNwm0aIJRtGizcQhrejWUo", films: [[76341, "Mad Max: Fury Road"], [245891, "John Wick"], [94329, "The Raid"]] },
  { name: "Slow burn", image: "qQEt2FqF8McryFBNX30dyDJKiEK", films: [[146233, "Prisoners"], [1949, "Zodiac"], [491584, "Burning"]] },
] as const;

function MoodPicker() {
  const [, setSearchParams] = useSearchParams();
  const [selected, select] = useState<typeof moods[number]>();
  return (
    <section className="shelf moods">
      <div className="shelf-heading">
        <h2>What are you in the mood for?</h2>
        <Select onValueChange={value => { setSearchParams({ tab: "movies", genre: value }); window.scrollTo(0, 0); }}>
          <SelectTrigger aria-label="Film genre">All genres</SelectTrigger>
          <SelectContent>{GENRES.map(({ id, name }) => <SelectItem key={id} value={id}>{name}</SelectItem>)}</SelectContent>
        </Select>
      </div>
      <div className="mood-options">
        {moods.map(mood => <button key={mood.name} aria-pressed={selected === mood}
          onClick={() => select(selected === mood ? undefined : mood)}>
            <img loading="lazy" alt="" src={`${TMDB_IMG}/w300/${mood.image}.jpg`} onError={e => { e.currentTarget.hidden = true; }} />
            {mood.name}
          </button>)}
      </div>
      {selected && <div className="mood-films" aria-live="polite">
        {selected.films.map(([id, title]) => <Link key={id} to={`/title/movie/${id}`}>{title}<ArrowRight size={16} /></Link>)}
      </div>}
    </section>
  );
}

function LiveNow() {
  const { data } = useLiveEvents();
  const events = data?.filter(event => event.status === "LIVE");
  if (!events?.length) return null;
  return (
    <Shelf home title="Live now">
      {events.map(event => <Link className="live-preview" to={`/live/${event.id}`} key={event.id}>
        <div className="resume-art">
          {event.thumbnail && <img src={event.thumbnail} loading="lazy" alt="" onError={e => { e.currentTarget.hidden = true; }} />}
          <span>Live</span>
        </div>
        <span className="poster-title">{event.title}</span>
      </Link>)}
    </Shelf>
  );
}

function Home() {
  const { edition } = useDailyProgramme();
  return (
    <main className="home">
      <FeaturedHero />
      <div className="site-wrap programme">
        <ContinueWatchingRow />
        <MovieRow title="Trending today" endpoint="/trending/all/day" mediaType="movie" ranked showUnavailable />
        <section className="picks" style={{ backgroundColor: edition.tint }}>
          <div>
            <p className="eyebrow">The Good Picks &nbsp; / &nbsp; {edition.day}</p>
            <h2>{edition.lead} <em>{edition.name}</em></h2>
            <p>{edition.note}</p>
          </div>
          <img className="picks-still" loading="lazy" alt="" src={`${TMDB_IMG}/w780${edition.still}`} onError={e => { e.currentTarget.hidden = true; }} />
          {edition.picks.map(item => <CatalogPoster key={item.id} item={item} />)}
        </section>
        <MovieRow title="New releases" endpoint="/movie/now_playing" mediaType="movie" home showUnavailable={false} />
        <MoodPicker />
        <MovieRow {...TV_CATEGORIES[0]!} home showUnavailable={false} />
        <LiveNow />
        <section className="shelf double-feature">
          <p className="eyebrow">Double feature</p>
          <h2>{edition.pairLead} <em>{edition.pair}</em></h2>
          <div>
            {edition.films.map(({ id, title, image }) =>
              <Link key={id} to={`/title/movie/${id}`}>
                <img loading="lazy" alt="" src={`${TMDB_IMG}/w780${image}`} onError={e => { e.currentTarget.hidden = true; }} />
                <span>{title} <ArrowRight /></span>
              </Link>)}
          </div>
        </section>
        <MovieRow {...ANIME_CATEGORIES[0]!} home showUnavailable={false} />
        <MovieRow title="Top Rated Movies" endpoint="/movie/top_rated" mediaType="movie" home showUnavailable={false} />
        <Footer />
      </div>
    </main>
  );
}
