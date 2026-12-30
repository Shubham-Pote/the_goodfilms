import { useEffect, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, Play, Clock, Download, Check } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Episodes } from "@/components/Episodes";
import { TitleInfo } from "@/components/TitleInfo";
import { useTitleDownloads } from "@/components/useTitleDownloads";
import { posterSources, titleQuery } from "@/lib/tmdb";
import { titlePreview } from "@/lib/history";

const POPULAR_TAGLINES: Record<string, string> = {
  "76179": "Never meet your heroes.",
  "1399": "Winter is coming",
  "322184": "The First Television Series to Come to the Biggest Screen of All",
};

export function DetailsPage() {
  const { type = "", id = "" } = useParams();
  const navigate = useNavigate();
  const { pathname, search } = useLocation();

  const { data: details, isError: detailsError } = useQuery(
    titleQuery(type, id),
  );
  const similar = details?.similar?.results?.filter((item) => item.poster_path) ?? [];
  const [selectedSeason, setSeason] = useState<number>();
  const season = selectedSeason ?? details?.seasons?.find((s) => s.season_number > 0)?.season_number ?? 1;
  const openPlayer = (episode: number) => navigate(`/play/${type}/${id}?s=${season}&e=${episode}`, {
    state: { returnTo: pathname + search, preview: details && titlePreview(details) },
  });
  const [activeTab, setActiveTab] = useState<"episodes" | "similar" | "details">(
    type === "tv" ? "episodes" : "details",
  );

  const title = details?.title || details?.name || "Loading...";
  const year = (details?.release_date || details?.first_air_date || "").slice(0, 4);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [id, type]);

  const { modal, downloadedItems, isMovieDownloaded, handleOpenDownloadModal } =
    useTitleDownloads(details, id, type, season, title, year);

  const runtimeLabel = details?.runtime
    ? `${Math.floor(details.runtime / 60)}h ${details.runtime % 60}m`
    : details?.episode_run_time?.[0]
      ? `${details.episode_run_time[0]}m`
      : "-";

  const isReleasedMovie =
    type !== "movie" || String(details?.status || "").toLowerCase() === "released";

  if (!details) return (
    <main className="site-wrap detail-page">
      <Button variant="outline" onClick={() => navigate(-1)}><ArrowLeft /> Back</Button>
      <header className="page-heading"><h1>{detailsError ? "Title unavailable" : "Loading title…"}</h1></header>
      {detailsError && <p className="state-panel" role="status">This title’s information couldn’t be loaded.</p>}
    </main>
  );

  return (
    <div className="detail-shell">
      <main className="site-wrap detail-page flex flex-col gap-5">
        <section className="detail-hero relative overflow-hidden grid items-end">
          <div className="absolute inset-0">
            {details?.backdrop_path && (
              <img
                src={`https://image.tmdb.org/t/p/w1280${details.backdrop_path}`}
                srcSet={`https://image.tmdb.org/t/p/w780${details.backdrop_path} 780w, https://image.tmdb.org/t/p/w1280${details.backdrop_path} 1280w`}
                sizes="100vw" fetchPriority="high"
                alt=""
                className="detail-backdrop w-full h-full object-cover"
                onError={(event) => { event.currentTarget.hidden = true; }}
              />
            )}
            <div className="detail-shade absolute inset-0" />
          </div>

          <button
            onClick={() => navigate(-1)}
            className="player-control absolute z-20 top-4 md:top-6 left-4 md:left-10 flex min-h-11 items-center gap-2 px-3 text-sm"
          >
            <ArrowLeft size={16} />
            Back
          </button>

          <div className="relative z-10 flex flex-col justify-end px-4 md:px-10 pb-7 md:pb-10 pt-32 md:pt-24">
            <div className="detail-copy flex flex-col md:flex-row gap-6 md:gap-8">
              <div className="hidden md:block flex-shrink-0">
                {details?.poster_path && (
                  <img
                    src={`https://image.tmdb.org/t/p/w500${details.poster_path}`}
                    srcSet={posterSources(details.poster_path)} sizes="172px"
                    alt=""
                    className="w-[172px] aspect-[2/3] object-cover rounded-md border border-white/15"
                  />
                )}
              </div>

              <div className="min-w-0 flex flex-col gap-3 pt-2">
                {(details?.tagline || (id && POPULAR_TAGLINES[id])) ? (
                  <p className="text-primary text-sm font-semibold italic">
                    "{details?.tagline || POPULAR_TAGLINES[id!]}"
                  </p>
                ) : null}

                <h1>{title}</h1>

                <div className="flex flex-wrap items-center gap-2 text-sm text-zinc-300">
                  {details?.vote_average ? (
                    <span className="text-primary font-bold flex items-center gap-1">
                      ★ {details.vote_average.toFixed(1)}
                    </span>
                  ) : null}
                  {details?.vote_average && year ? <span className="text-zinc-600">|</span> : null}
                  {year ? <span className="text-zinc-300">{year}</span> : null}
                  {type === "movie" && details?.runtime ? (
                    <>
                      <span className="text-zinc-600">|</span>
                      <span className="text-zinc-300 flex items-center gap-1">
                        <Clock size={13} />
                        {runtimeLabel}
                      </span>
                    </>
                  ) : null}
                  {type === "tv" && details?.number_of_seasons ? (
                    <>
                      <span className="text-zinc-600">|</span>
                      <span className="text-zinc-300">
                        {details.number_of_seasons} Season{details.number_of_seasons > 1 ? "s" : ""}
                      </span>
                    </>
                  ) : null}
                  {details?.status ? (
                    <>
                      <span className="text-zinc-600">|</span>
                      <span className="uppercase text-[11px] tracking-wider bg-zinc-800/80 px-2 py-0.5 rounded text-zinc-400">
                        {details.status}
                      </span>
                    </>
                  ) : null}
                </div>

                {details?.genres?.length ? (
                  <div className="flex flex-wrap gap-2">
                    {details.genres.slice(0, 4).map((genre) => (
                      <span
                        key={genre.id}
                        className="text-xs px-3 py-1.5 rounded-md bg-zinc-800/80 text-zinc-200 font-medium"
                      >
                        {genre.name}
                      </span>
                    ))}
                  </div>
                ) : null}

                {details?.overview && (
                  <p className="text-zinc-300 text-sm leading-relaxed max-w-2xl">
                    {details.overview}
                  </p>
                )}

                {isReleasedMovie && (
                  <div className="flex flex-wrap items-center gap-3 pt-3">
                    <Button
                      onClick={() => openPlayer(1)}
                      className="min-h-11 px-5"
                    >
                      <Play fill="currentColor" size={18} />
                      Watch
                    </Button>
                    <Button
                      onClick={() => handleOpenDownloadModal()}
                      variant="outline"
                      className={`min-h-11 px-5 ${isMovieDownloaded ? "text-primary" : ""}`}
                    >
                      {isMovieDownloaded ? <Check size={18} /> : <Download size={18} />}
                      {isMovieDownloaded ? "Downloaded" : "Download"}
                    </Button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="detail-tabs" aria-label="Title information">
          {type === "tv" && (
            <button
              onClick={() => setActiveTab("episodes")}
              aria-pressed={activeTab === "episodes"}
            >
              Episodes
            </button>
          )}
          <button
            onClick={() => setActiveTab("similar")}
            aria-pressed={activeTab === "similar"}
          >
            More Like This
          </button>
          <button
            onClick={() => setActiveTab("details")}
            aria-pressed={activeTab === "details"}
          >
            Details & Cast
          </button>
        </section>

        {activeTab === "episodes" && (
          <Episodes id={id} details={details} season={season} setSeason={setSeason}
            openPlayer={openPlayer} downloadedItems={downloadedItems} handleOpenDownloadModal={handleOpenDownloadModal} />
        )}
        {activeTab === "similar" && (
          <section className="flex flex-col gap-4">
            <h3 className="text-xl font-semibold">More Like This</h3>
            {similar.length === 0 ? (
              <div className="text-zinc-500">No recommendations yet.</div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4">
                {similar.map((item) => (
                  <Link
                    key={item.id}
                    to={`/title/${item.media_type || type}/${item.id}`}
                    className="relative rounded-md overflow-hidden transition duration-300 hover:scale-[1.03] z-0 hover:z-10 bg-zinc-900 group/grid shadow-lg"
                  >
                    <div className="aspect-[2/3] w-full">
                      <img
                        src={`https://image.tmdb.org/t/p/w500${item.poster_path}`}
                        srcSet={item.poster_path ? posterSources(item.poster_path) : undefined} sizes="auto, 33vw"
                        alt={item.title || item.name}
                        className="w-full h-full object-cover transition-opacity duration-300"
                        loading="lazy"
                      />
                    </div>
                    <div className="absolute inset-x-0 bottom-0 p-3 flex justify-center opacity-0 group-hover/grid:opacity-100 transition-all duration-300 bg-gradient-to-t from-black/100 to-transparent">
                      <h3 className="font-bold text-sm text-white drop-shadow-md">
                        {item.title || item.name}
                      </h3>
                    </div>
                  </Link>
                ))}
              </div>
            )}
          </section>
        )}
        {activeTab === "details" && (
          <TitleInfo details={details} type={type} year={year} runtimeLabel={runtimeLabel} />
        )}
      </main>

      {modal}
    </div>
  );
}
