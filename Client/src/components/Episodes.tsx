import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { catalogQuery } from "@/lib/tmdb";
import type { TitleDetails, TMDBEpisode } from "@/lib/title";
import { Play, Clock, Download, Calendar, Check, Tv, Grid, List } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

const airDate = new Intl.DateTimeFormat("en-US", {
  month: "short", day: "numeric", year: "numeric", timeZone: "UTC",
});

function formatAirDate(value: string) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "-" : airDate.format(date);
}

interface EpisodeProps {
  id: string;
  details: TitleDetails;
  season: number;
  setSeason: (season: number) => void;
  openPlayer: (episode: number) => void;
  downloadedItems: string[];
  handleOpenDownloadModal: (target: {
    type: "episode"; season: number; episode: number; name: string; still_path?: string;
  }) => void;
}

export function Episodes({ id, details, season, setSeason, openPlayer, downloadedItems, handleOpenDownloadModal }: EpisodeProps) {
  const { data: seasonData, isLoading: isEpisodesLoading, isError: episodesError } = useQuery(
    catalogQuery<{ episodes: TMDBEpisode[] }>(`/tv/${id}/season/${season}`),
  );
  const episodes = seasonData?.episodes ?? [];
  const downloaded = new Set(downloadedItems);
  const downloadEpisode = (item: TMDBEpisode) => handleOpenDownloadModal({
    type: "episode", season, episode: item.episode_number, name: item.name, still_path: item.still_path,
  });
  const [episodeLayout, setEpisodeLayout] = useState<"grid" | "list">(() => {
    try {
      const saved = localStorage.getItem("episode_layout");
      return (saved === "grid" || saved === "list") ? saved : "grid";
    } catch {
      return "grid";
    }
  });

  const handleSetLayout = (layout: "grid" | "list") => {
    setEpisodeLayout(layout);
    try {
      localStorage.setItem("episode_layout", layout);
    } catch (e) {
      console.error(e);
    }
  };

  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <h3 className="text-xl font-semibold">Episodes</h3>
        {details?.seasons && (
          <div className="flex flex-wrap items-center gap-3">
            {/* Grid / List Layout Toggle */}
            <div className="flex items-center bg-zinc-900/80 border border-zinc-800/85 rounded-full p-1">
              <button
                type="button"
                onClick={() => handleSetLayout("grid")}
                className={`p-1.5 rounded-full transition-all duration-200 ${episodeLayout === "grid"
                  ? "bg-red-600 text-white shadow-md shadow-red-600/25"
                  : "text-zinc-400 hover:text-zinc-250"
                  }`}
                title="Grid View" aria-pressed={episodeLayout === "grid"}
              >
                <Grid size={15} />
              </button>
              <button
                type="button"
                onClick={() => handleSetLayout("list")}
                className={`p-1.5 rounded-full transition-all duration-200 ${episodeLayout === "list"
                  ? "bg-red-600 text-white shadow-md shadow-red-600/25"
                  : "text-zinc-400 hover:text-zinc-250"
                  }`}
                title="List View" aria-pressed={episodeLayout === "list"}
              >
                <List size={15} />
              </button>
            </div>

            <Select
              value={String(season)}
              onValueChange={(val) => {
                setSeason(Number(val));
              }}
            >
              <SelectTrigger className="w-36 bg-black/60 border-zinc-800 rounded-full focus:ring-red-650 text-white font-semibold">
                <SelectValue placeholder="Select Season" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                {details.seasons
                  .filter((s) => s.season_number > 0)
                  .map((s) => (
                    <SelectItem
                      key={s.id}
                      value={String(s.season_number)}
                      className="focus:bg-red-900/30 focus:text-white cursor-pointer"
                    >
                      Season {s.season_number}
                    </SelectItem>
                  ))}
              </SelectContent>
            </Select>
          </div>
        )}
      </div>

      {isEpisodesLoading ? (
        <div className="flex justify-center py-12">
          <div className="w-12 h-12 border-4 border-zinc-800 border-t-red-600 rounded-full animate-spin"></div>
        </div>
      ) : episodesError && !seasonData ? (
        <p role="alert">Episodes are temporarily unavailable.</p>
      ) : episodes.length === 0 ? (
        <div className="text-zinc-500 py-8 text-center">No episodes available for this season.</div>
      ) : episodeLayout === "grid" ? (
        /* Responsive Grid View */
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {episodes.map((episodeItem) => {
            const epKey = `tv_${id}_s${season}_e${episodeItem.episode_number}`;
            const isEpDownloaded = downloaded.has(epKey);

            return (
              <div
                key={episodeItem.id}
                onClick={() => openPlayer(episodeItem.episode_number)}
                className="group flex flex-col bg-zinc-900/20 hover:bg-zinc-800/30 border border-zinc-900 hover:border-zinc-800 rounded-2xl overflow-hidden transition-all duration-300 hover:-translate-y-1 hover:shadow-[0_12px_24px_rgba(0,0,0,0.6)] cursor-pointer"
              >
                {/* Thumbnail */}
                <div className="aspect-video w-full bg-zinc-950 relative overflow-hidden border-b border-zinc-900 flex-shrink-0">
                  {episodeItem.still_path ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w500${episodeItem.still_path}`}
                      alt={episodeItem.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-700 bg-zinc-900/40">
                      <Tv size={32} className="stroke-[1.5]" />
                    </div>
                  )}

                  {/* Hover Play Button Overlay */}
                  <button type="button" aria-label={`Watch episode ${episodeItem.episode_number}`}
                    className="absolute inset-0 bg-black/50 opacity-0 focus-visible:opacity-100 group-hover:opacity-100 transition-all duration-300 flex items-center justify-center backdrop-blur-[2px]">
                    <div className="w-12 h-12 rounded-full bg-red-600 flex items-center justify-center text-white shadow-xl transform scale-90 group-hover:scale-100 transition-all duration-305 hover:bg-red-700 hover:scale-105">
                      <Play className="ml-1" fill="currentColor" size={20} />
                    </div>
                  </button>

                  {/* Episode Number Badge (Top-Left) */}
                  <div className="absolute top-3 left-3 bg-black/80 backdrop-blur-md px-2.5 py-1 rounded-lg text-[10px] font-bold text-red-500 border border-zinc-800/80 tracking-wider">
                    EP {episodeItem.episode_number}
                  </div>

                  {/* Download Button (Top-Right) */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadEpisode(episodeItem);
                    }}
                    className={`absolute top-3 right-3 p-2 rounded-lg backdrop-blur-md transition-all duration-200 border ${isEpDownloaded
                      ? "bg-green-600/95 border-green-500 text-white"
                      : "bg-black/75 border-zinc-800 text-zinc-300 hover:border-red-500 hover:text-red-500 hover:bg-red-600/10"
                      }`}
                    title={isEpDownloaded ? "Downloaded (Click to Manage)" : "Download Episode"}
                  >
                    {isEpDownloaded ? <Check size={13} strokeWidth={2.5} /> : <Download size={13} />}
                  </button>

                  {/* Runtime Overlay (Bottom-Right) */}
                  {episodeItem.runtime ? (
                    <div className="absolute bottom-3 right-3 flex items-center gap-1 bg-black/75 backdrop-blur-md px-2 py-1 rounded-md text-[10px] text-zinc-305 font-medium border border-zinc-800/80">
                      <Clock size={10} className="text-red-500" />
                      {episodeItem.runtime} min
                    </div>
                  ) : null}
                </div>

                {/* Content */}
                <div className="p-4 flex flex-col flex-grow gap-2">
                  <h4 className="text-sm font-bold text-white group-hover:text-red-400 transition-colors line-clamp-1">
                    {episodeItem.name}
                  </h4>

                  {/* Badges / Air Date */}
                  <div className="flex items-center gap-2">
                    {episodeItem.air_date ? (
                      <span className="flex items-center gap-1 text-[10px] font-medium text-zinc-405 bg-zinc-950 border border-zinc-800/80 px-2 py-0.5 rounded-md">
                        <Calendar size={10} className="text-red-500" />
                        {formatAirDate(episodeItem.air_date)}
                      </span>
                    ) : null}
                    {isEpDownloaded && (
                      <span className="text-[9px] font-bold text-green-400 bg-green-500/10 border border-green-500/20 px-1.5 py-0.5 rounded-md uppercase tracking-wider">
                        Offline
                      </span>
                    )}
                  </div>

                  {/* Episode Description */}
                  {episodeItem.overview ? (
                    <p className="text-zinc-400 text-xs leading-relaxed line-clamp-3 mt-1 flex-grow">
                      {episodeItem.overview}
                    </p>
                  ) : (
                    <p className="text-zinc-600 text-xs italic mt-1 flex-grow">
                      No description available.
                    </p>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        /* Improved List Layout */
        <div className="flex flex-col gap-3">
          {episodes.map((episodeItem) => {
            const epKey = `tv_${id}_s${season}_e${episodeItem.episode_number}`;
            const isEpDownloaded = downloaded.has(epKey);

            return (
              <div
                key={episodeItem.id}
                onClick={() => openPlayer(episodeItem.episode_number)}
                className="group flex flex-col sm:flex-row sm:items-start gap-5 bg-zinc-900/30 hover:bg-zinc-800/40 border border-zinc-900 hover:border-zinc-800/80 rounded-2xl p-4 transition-all duration-300 cursor-pointer hover:shadow-lg"
              >
                {/* Episode Number */}
                <span className="hidden sm:flex text-zinc-505 text-lg font-bold w-6 text-center justify-center items-center self-center flex-shrink-0">
                  {episodeItem.episode_number}
                </span>

                {/* Thumbnail */}
                <div className="w-full sm:w-48 md:w-56 aspect-video rounded-xl overflow-hidden bg-zinc-950 flex-shrink-0 relative border border-zinc-900">
                  {episodeItem.still_path ? (
                    <img
                      src={`https://image.tmdb.org/t/p/w300${episodeItem.still_path}`}
                      alt={episodeItem.name}
                      className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center text-zinc-700 bg-zinc-900/40">
                      <Tv size={24} className="stroke-[1.5]" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-black/45 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center backdrop-blur-[1px]">
                    <div className="w-10 h-10 rounded-full border border-white bg-black/60 flex items-center justify-center shadow-lg transform scale-90 group-hover:scale-100 transition-all">
                      <Play className="text-white ml-0.5" fill="currentColor" size={14} />
                    </div>
                  </div>
                </div>

                {/* Info Section */}
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <div className="flex items-center gap-2">
                    <span className="sm:hidden text-red-500 text-xs font-bold bg-red-500/10 px-2 py-0.5 rounded">
                      EP {episodeItem.episode_number}
                    </span>
                    <h4 className="text-base font-bold text-white group-hover:text-red-400 transition-colors truncate">
                      {episodeItem.name}
                    </h4>
                  </div>

                  {/* Badges */}
                  <div className="flex flex-wrap items-center gap-2">
                    {episodeItem.runtime ? (
                      <span className="flex items-center gap-1 text-[10px] font-medium text-zinc-400 bg-zinc-900/80 border border-zinc-800/80 px-2.5 py-0.5 rounded-md">
                        <Clock size={10.5} className="text-red-500" />
                        {episodeItem.runtime} min
                      </span>
                    ) : null}
                    {episodeItem.air_date ? (
                      <span className="flex items-center gap-1 text-[10px] font-medium text-zinc-400 bg-zinc-900/80 border border-zinc-800/80 px-2.5 py-0.5 rounded-md">
                        <Calendar size={10.5} className="text-red-500" />
                        {formatAirDate(episodeItem.air_date)}
                      </span>
                    ) : null}
                    {isEpDownloaded && (
                      <span className="text-[9px] font-bold text-green-400 bg-green-500/10 border border-green-500/20 px-2 py-0.5 rounded-md uppercase tracking-wider">
                        Downloaded
                      </span>
                    )}
                  </div>

                  {/* Description */}
                  {episodeItem.overview ? (
                    <p className="text-zinc-400 text-xs leading-relaxed line-clamp-3 mt-1 max-w-3xl">
                      {episodeItem.overview}
                    </p>
                  ) : (
                    <p className="text-zinc-600 text-xs italic mt-1">
                      No description available for this episode.
                    </p>
                  )}
                </div>

                {/* Actions (right side) */}
                <div className="flex items-center justify-end gap-2 flex-shrink-0 pt-3 sm:pt-0 border-t border-zinc-900 sm:border-t-0 self-center">
                  {/* Watch Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      openPlayer(episodeItem.episode_number);
                    }}
                    className="p-3 rounded-full bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white transition-all border border-zinc-850 hover:border-zinc-700"
                    title="Watch Episode"
                  >
                    <Play size={15} fill="currentColor" />
                  </button>

                  {/* Download Button */}
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      downloadEpisode(episodeItem);
                    }}
                    className={`p-3 rounded-full border transition-all ${isEpDownloaded
                      ? "bg-green-600/15 border-green-500/40 text-green-500 hover:bg-green-600 hover:text-white"
                      : "bg-zinc-900 border-zinc-850 text-zinc-400 hover:border-red-500 hover:text-red-500 hover:bg-red-600/10"
                      }`}
                    title={isEpDownloaded ? "Downloaded (Click to Manage)" : "Download Episode"}
                  >
                    {isEpDownloaded ? <Check size={15} strokeWidth={2.5} /> : <Download size={15} />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
