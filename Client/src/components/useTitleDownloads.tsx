import { useState } from "react";
import type { TitleDetails } from "@/lib/title";
import { tmdbUrl } from "@/lib/tmdb";
import { apiUrl } from "@/lib/api";
import { Download, Check, AlertCircle, Film, X, ChevronDown, ChevronRight } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogClose, DialogTitle } from "@/components/ui/dialog";

export function useTitleDownloads(details: TitleDetails | undefined, id: string, type: string, season: number, title: string, year: number | string) {
  // Download State Management
  const [downloadModalOpen, setDownloadModalOpen] = useState(false);
  const [downloadTarget, setDownloadTarget] = useState<any>(null);
  const [downloadState, setDownloadState] = useState<"idle" | "fetching" | "matches" | "sources" | "completed">("idle");
  const [searchMatches, setSearchMatches] = useState<any[]>([]);
  const [downloadSources, setDownloadSources] = useState<any>(null); // Full API response
  const [downloadError, setDownloadError] = useState<string | null>(null);

  // Sonix Hub TV download states
  const [resolvedSubjectId, setResolvedSubjectId] = useState<string | null>(null);
  const [tvInfoData, setTvInfoData] = useState<any>(null);
  const [activeSeason, setActiveSeason] = useState<number>(1);
  const [activeDubSubjectId, setActiveDubSubjectId] = useState<string | null>(null);
  const [tvSeasonData, setTvSeasonData] = useState<any>(null);
  const [expandedEpisodeNumber, setExpandedEpisodeNumber] = useState<number | null>(null);

  const [downloadedItems, setDownloadedItems] = useState<string[]>(() => {
    try {
      const saved = localStorage.getItem("downloaded_items");
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const isMovieDownloaded = type === "movie" && downloadedItems.includes(`${type}_${id}`);

  const saveDownloadedItem = (key: string) => {
    setDownloadedItems((prev) => {
      const updated = prev.includes(key) ? prev : [...prev, key];
      localStorage.setItem("downloaded_items", JSON.stringify(updated));
      return updated;
    });
  };

  const formatFileSize = (bytes: number) => {
    if (bytes >= 1073741824) return `${(bytes / 1073741824).toFixed(2)} GB`;
    if (bytes >= 1048576) return `${(bytes / 1048576).toFixed(0)} MB`;
    return `${(bytes / 1024).toFixed(0)} KB`;
  };

  const fetchTvDownloadData = async (subjId: string, sNumber: number, forceShowLoader = false) => {
    if (forceShowLoader) {
      setDownloadState("fetching");
    }
    setDownloadError(null);
    try {
      const res = await fetch(apiUrl("/api/movies/downloads"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "tv-season",
          subjectId: subjId,
          season: sNumber
        }),
      });

      if (!res.ok) {
        throw new Error(`Server returned ${res.status} for tv-season`);
      }

      const data = await res.json();
      setTvSeasonData(data);
      setDownloadState("sources");
    } catch (err: any) {
      console.error("TV Season fetch error:", err);
      setDownloadError(err.message || "Failed to fetch episode sources");
      setDownloadState("idle");
    }
  };

  const initTvDownloadFlow = async (sNumber: number, initialEpisode?: number) => {
    setDownloadState("fetching");
    setDownloadError(null);
    setTvInfoData(null);
    setTvSeasonData(null);
    setResolvedSubjectId(null);
    setActiveDubSubjectId(null);
    if (initialEpisode !== undefined) {
      setExpandedEpisodeNumber(initialEpisode);
    } else {
      setExpandedEpisodeNumber(null);
    }

    try {
      let currentTitle = details?.title || details?.name || "";
      let currentYear = year ? String(year) : "";

      if (!currentTitle) {
        console.log("[DetailsPage] TMDB details not loaded yet. Fetching fallback directly...");
        const tmdbRes = await fetch(tmdbUrl(`/${type}/${id}`));
        if (tmdbRes.ok) {
          const tmdbData = await tmdbRes.json();
          currentTitle = tmdbData.title || tmdbData.name || "";
          const date = tmdbData.release_date || tmdbData.first_air_date;
          if (date) {
            currentYear = String(new Date(date).getFullYear());
          }
        }
      }

      if (!currentTitle) {
        throw new Error("Unable to resolve TV show details");
      }

      console.log(`[DetailsPage] Searching for: ${currentTitle} (${currentYear})`);

      const searchRes = await fetch(apiUrl("/api/movies/downloads"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "search",
          title: currentTitle,
          year: currentYear || undefined,
          type: "tv"
        })
      });

      if (!searchRes.ok) {
        throw new Error(`Search failed: ${searchRes.status}`);
      }

      const searchData = await searchRes.json();
      if (!searchData.matches || searchData.matches.length === 0) {
        throw new Error("No download matches found for this title");
      }

      const bestMatch = searchData.matches.find((m: any) => m.hasResource === true) || searchData.matches[0];
      const subjId = bestMatch.subjectId;
      setResolvedSubjectId(subjId);
      setActiveDubSubjectId(subjId);

      const infoRes = await fetch(apiUrl("/api/movies/downloads"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "tv-info",
          subjectId: subjId
        })
      });

      if (!infoRes.ok) {
        throw new Error(`TV Info failed: ${infoRes.status}`);
      }

      const infoData = await infoRes.json();
      setTvInfoData(infoData);

      await fetchTvDownloadData(subjId, sNumber || 1);
    } catch (err: any) {
      console.error("TV download initialization error:", err);
      setDownloadError(err.message || "Failed to initialize TV download flow");
      setDownloadState("idle");
    }
  };

  const fetchDownloadLinks = async (target: any) => {
    if (type === "tv") {
      initTvDownloadFlow(target?.season || season || activeSeason || 1);
      return;
    }

    setDownloadState("fetching");
    setDownloadError(null);
    setDownloadSources(null);
    setSearchMatches([]);

    try {
      const searchPayload: Record<string, any> = {
        action: "search",
        title: details?.title || details?.name || "",
        year: year ? String(year) : undefined,
        type: "movie",
      };

      const searchRes = await fetch(apiUrl("/api/movies/downloads"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(searchPayload),
      });

      if (!searchRes.ok) {
        throw new Error(`Search returned ${searchRes.status}`);
      }

      const searchData = await searchRes.json();

      if (!searchData.matches || searchData.matches.length === 0) {
        throw new Error("No download matches found for this movie");
      }

      setSearchMatches(searchData.matches);
      setDownloadState("matches");
    } catch (err: any) {
      console.error("Download fetch error:", err);
      setDownloadError(err.message || "Failed to fetch download links");
      setDownloadState("idle");
    }
  };

  const selectTvMatch = async (subjId: string) => {
    setDownloadState("fetching");
    try {
      setResolvedSubjectId(subjId);
      setActiveDubSubjectId(subjId);

      const infoRes = await fetch(apiUrl("/api/movies/downloads"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "tv-info", subjectId: subjId })
      });
      if (!infoRes.ok) throw new Error(`TV Info failed`);

      const infoData = await infoRes.json();
      setTvInfoData(infoData);

      await fetchTvDownloadData(subjId, activeSeason || 1);
    } catch (err: any) {
      setDownloadError(err.message || "Failed to fetch TV details");
      setDownloadState("idle");
    }
  };

  const selectMovieMatch = async (subjId: string) => {
    setDownloadState("fetching");
    try {
      const movieRes = await fetch(apiUrl("/api/movies/downloads"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "movie", subjectId: subjId }),
      });
      if (!movieRes.ok) throw new Error(`Movie details fetch failed`);
      const movieData = await movieRes.json();
      setDownloadSources(movieData);
      setDownloadState("sources");
    } catch (err: any) {
      setDownloadError(err.message || "Failed to fetch movie details");
      setDownloadState("idle");
    }
  };

  const handleOpenDownloadModal = (target?: any) => {
    if (type === "movie") {
      const movieTarget = { type: "movie", name: title };
      setDownloadTarget(movieTarget);
      setDownloadSources(null);
      setDownloadError(null);
      setDownloadState("idle");
      setDownloadModalOpen(true);
      fetchDownloadLinks(movieTarget);
      return;
    } else {
      // For TV show, open modal and trigger search/tv-info/tv-season
      setDownloadTarget(null);
      setDownloadState("idle");
      setDownloadSources(null);
      setDownloadError(null);
      setDownloadModalOpen(true);
      if (target?.episode) {
        setExpandedEpisodeNumber(target.episode);
      } else {
        setExpandedEpisodeNumber(null);
      }
      initTvDownloadFlow(target?.season || season || activeSeason || 1, target?.episode);
      return;
    }
    setDownloadModalOpen(true);
  };

  const handleDownloadClick = (url: string, target: any) => {
    window.open(url, "_blank");

    let key = `${type}_${id}`;
    if (target?.type === "episode") {
      key += `_s${target.season}_e${target.episode}`;
      saveDownloadedItem(key);
      // Keep UI in sources list so user can download more
    } else {
      saveDownloadedItem(key);
      setDownloadModalOpen(false);
    }
  };

  const modal = (
      <Dialog open={downloadModalOpen} onOpenChange={setDownloadModalOpen}>
        <DialogContent showCloseButton={false} aria-describedby={undefined} className="bg-card overflow-y-auto p-5 sm:p-8 sm:max-w-[750px] md:max-w-[900px] !flex !flex-col max-h-[88dvh]">
          <DialogTitle className="sr-only">Download options</DialogTitle>
          <DialogClose aria-label="Close download options" className="absolute right-6 top-6 z-[100] rounded-md w-10 h-10 flex items-center justify-center bg-background text-foreground border hover:bg-accent">
            <X size={16} strokeWidth={3} />
            <span className="sr-only">Close</span>
          </DialogClose>

          {/* Matches State */}
          {downloadState === "matches" && searchMatches.length > 0 && (
            <div className="flex flex-col gap-4 relative">
              <div className="border-b border-zinc-800 pb-3 pr-10">
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Download size={18} className="text-red-500" />
                  Download
                </h3>
                <p className="text-xs text-zinc-400 mt-1">{title} ({year})</p>
              </div>
              <div className="text-[10px] text-zinc-500 uppercase tracking-widest font-bold flex items-center gap-1.5 mb-1">
                <span><Film size={12} /></span>
                <span>{searchMatches.length} VERSIONS FOUND</span>
              </div>
              <div className="flex flex-col gap-2">
                {searchMatches.map((match: any, idx: number) => (
                  <button
                    key={idx}
                    onClick={() => type === "tv" ? selectTvMatch(match.subjectId) : selectMovieMatch(match.subjectId)}
                    className={`group flex items-center gap-4 p-3 rounded-xl border transition-all duration-200 text-left ${match.hasResource ? "border-red-500/30 bg-red-500/5 hover:bg-red-500/10 hover:border-red-500/50 shadow-[0_0_15px_rgba(220,38,38,0.05)]" : "border-zinc-800 bg-zinc-900/30 hover:bg-zinc-800/50"}`}
                  >
                    {match.cover?.url || match.subject?.cover?.url ? (
                      <div className="w-12 h-16 rounded-lg overflow-hidden bg-zinc-800 flex-shrink-0 shadow-md">
                        <img src={match.cover?.url || match.subject?.cover?.url} alt="Cover" className="w-full h-full object-cover" />
                      </div>
                    ) : (
                      <div className="w-12 h-16 rounded-lg bg-zinc-800 flex items-center justify-center flex-shrink-0 shadow-md">
                        <Film size={20} className="text-zinc-600" />
                      </div>
                    )}

                    <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                      <div className="text-sm font-bold text-white truncate group-hover:text-red-400 transition-colors">
                        {match.title || match.subject?.title}
                      </div>
                      <div className="flex items-center gap-3">
                        {match.hasResource && (
                          <span className="text-[9px] font-extrabold bg-red-600 text-white px-2 py-0.5 rounded uppercase tracking-wider">
                            Original
                          </span>
                        )}
                        {(match.imdbRatingValue || match.subject?.imdbRatingValue) && (
                          <span className="text-xs text-zinc-400 flex items-center gap-1 font-medium">
                            ★ {match.imdbRatingValue || match.subject?.imdbRatingValue}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="text-zinc-500 group-hover:text-red-500 transition-colors">
                      <ChevronRight size={18} />
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* TV Show Sources Accordion State */}
          {type === "tv" && downloadState === "sources" && tvSeasonData ? (
            <div className="flex flex-col gap-4">
              {/* Header */}
              <div className="border-b border-zinc-800 pb-3 pr-8 flex flex-col gap-1 flex-shrink-0">
                <div className="flex items-center gap-2 text-red-500">
                  <Download size={18} />
                  <h3 className="text-lg font-bold text-white">Download</h3>
                </div>
                <p className="text-xs text-zinc-400">
                  {details?.title || details?.name || "Loading..."} • Season {activeSeason}
                </p>
              </div>

              {/* Dropdowns / Selectors */}
              <div className="flex items-center gap-3 flex-shrink-0">
                {/* Season Dropdown */}
                {tvInfoData?.seasons && (
                  <Select
                    value={String(activeSeason)}
                    onValueChange={(val) => {
                      const newSeason = Number(val);
                      setActiveSeason(newSeason);
                      fetchTvDownloadData(activeDubSubjectId || resolvedSubjectId || "", newSeason, true);
                    }}
                  >
                    <SelectTrigger className="w-32 sm:w-40 bg-zinc-900 border-zinc-800 rounded-xl focus:ring-red-500 text-white font-semibold h-10 transition-colors hover:bg-zinc-800">
                      <SelectValue placeholder="Select Season" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800 text-white shadow-2xl rounded-xl overflow-hidden">
                      {tvInfoData.seasons.map((s: any) => (
                        <SelectItem
                          key={s.se}
                          value={String(s.se)}
                          className="focus:bg-red-600/20 focus:text-white cursor-pointer py-2.5 transition-colors"
                        >
                          Season {s.se}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                )}

                {/* Dub/Language Dropdown */}
                {tvInfoData?.dubs && (
                  <Select
                    value={activeDubSubjectId || resolvedSubjectId || ""}
                    onValueChange={(val) => {
                      setActiveDubSubjectId(val);
                      fetchTvDownloadData(val, activeSeason, true);
                    }}
                  >
                    <SelectTrigger className="w-40 sm:w-48 bg-zinc-900 border-zinc-800 rounded-xl focus:ring-red-500 text-white font-semibold h-10 transition-colors hover:bg-zinc-800">
                      <SelectValue placeholder="Select Language" />
                    </SelectTrigger>
                    <SelectContent className="bg-zinc-950 border-zinc-800 text-white shadow-2xl rounded-xl overflow-hidden">
                      {tvInfoData.dubs.map((d: any) => {
                        const displayName = d.lanName.replace(/\s*(?:Audio|dub|Dub)\s*/gi, "");
                        return (
                          <SelectItem
                            key={d.subjectId}
                            value={d.subjectId}
                            className="focus:bg-red-600/20 focus:text-white cursor-pointer py-2.5 transition-colors"
                          >
                            {displayName}
                          </SelectItem>
                        );
                      })}
                    </SelectContent>
                  </Select>
                )}
              </div>

              {/* Episode List Accordion */}
              <div className="flex flex-col gap-1.5 flex-shrink-0 text-[11px] font-bold text-zinc-500 uppercase tracking-wider mt-2">
                {tvSeasonData.episodes ? `${tvSeasonData.episodes.length} EPISODES` : "0 EPISODES"}
              </div>

              <div className="flex flex-col gap-2 pr-1 pointer-events-auto">
                {tvSeasonData.episodes && tvSeasonData.episodes.length > 0 ? (
                  tvSeasonData.episodes.map((ep: any, index: number) => {
                    const epNum = ep.episode || ep.episode_number || ep.episodeId || ep.id || (index + 1);
                    const isExpanded = expandedEpisodeNumber === epNum;
                    const epKey = `${type}_${id}_s${activeSeason}_e${epNum}`;
                    const isDownloadedEp = downloadedItems.includes(epKey);

                    // Calculate max quality and size range
                    let maxQuality = "";
                    let sizeStr = "";
                    if (ep.sources && ep.sources.length > 0) {
                      const qualities = ep.sources.map((s: any) => Number(s.quality) || 0);
                      const maxQ = Math.max(...qualities);
                      if (maxQ >= 1080) maxQuality = "1080p";
                      else if (maxQ >= 720) maxQuality = "720p";
                      else if (maxQ > 0) maxQuality = `${maxQ}p`;

                      const sizes = ep.sources.map((s: any) => Number(s.size) || 0).filter((s: number) => s > 0);
                      if (sizes.length > 0) {
                        const maxSize = Math.max(...sizes);
                        sizeStr = ` • up to ${formatFileSize(maxSize)}`;
                      }
                    }

                    const subtitle = maxQuality ? `${maxQuality}${sizeStr}` : "SD";

                    return (
                      <div
                        key={epNum}
                        className="flex flex-col rounded-xl bg-zinc-900/30 border border-zinc-900 overflow-hidden hover:border-zinc-850 hover:bg-zinc-900/50 transition-all duration-200"
                      >
                        {/* Episode Card Header Toggle */}
                        <button
                          onClick={(e) => {
                            e.preventDefault();
                            e.stopPropagation();
                            setExpandedEpisodeNumber(isExpanded ? null : epNum);
                          }}
                          className="flex items-center justify-between p-3.5 text-left transition-colors hover:bg-zinc-900/20 w-full cursor-pointer"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <span className="flex items-center justify-center text-white text-xs font-black bg-red-600 w-8 h-8 rounded-lg flex-shrink-0 shadow-md shadow-red-650/15">
                              {epNum}
                            </span>
                            <div className="flex flex-col min-w-0 gap-0.5">
                              <span className="text-sm font-bold text-white truncate">
                                Episode {epNum}
                              </span>
                              <span className="text-[11px] text-zinc-400 font-medium">
                                {subtitle}
                              </span>
                            </div>
                          </div>

                          <div className="flex items-center gap-3">
                            {isDownloadedEp && (
                              <span className="text-[10px] bg-green-500/10 border border-green-500/20 text-green-400 font-bold px-2 py-0.5 rounded-md flex items-center gap-1">
                                <Check size={10} strokeWidth={3} />
                                Available Offline
                              </span>
                            )}
                            <span className="text-zinc-500">
                              {isExpanded ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                            </span>
                          </div>
                        </button>

                        {/* Expanded Download Options */}
                        {isExpanded && (
                          <div className="p-4 bg-zinc-950/40 border-t border-zinc-900 flex flex-col gap-3">
                            {ep.sources && ep.sources.length > 0 ? (
                              ep.sources.map((source: any, sIdx: number) => {
                                const formatLabel = source.format?.toUpperCase() || "MP4";
                                const qualityVal = Number(source.quality) || 480;
                                const sizeLabel = source.size ? formatFileSize(source.size) : "Unknown size";

                                return (
                                  <div
                                    key={sIdx}
                                    className="flex items-center gap-3.5"
                                  >
                                      {/* Quality Badge aligned vertically with Episode Badge */}
                                      <div className="w-8 h-8 rounded-lg bg-zinc-900 border border-zinc-800 flex items-center justify-center text-[10px] font-bold text-zinc-300 flex-shrink-0">
                                        {qualityVal}p
                                      </div>

                                      {/* Info container aligned vertically with Episode Title */}
                                      <div className="flex flex-col gap-0.5 min-w-0">
                                        <span className="text-xs font-bold text-white">
                                          {qualityVal >= 720 ? "HD" : "SD"} - {formatLabel}
                                        </span>
                                        <span className="text-[10px] text-zinc-400 font-medium">
                                          {sizeLabel} • {source.language || "Original"}
                                        </span>
                                      </div>

                                      {/* Action button aligned vertically with Chevron */}
                                      <button
                                        onClick={(e) => {
                                          e.preventDefault();
                                          e.stopPropagation();
                                          handleDownloadClick(source.url, {
                                            type: "episode",
                                            season: activeSeason,
                                            episode: epNum
                                          });
                                        }}
                                        className="w-8 h-8 rounded-lg bg-red-600 hover:bg-red-700 text-white flex items-center justify-center transition-all shadow-md shadow-red-600/10 cursor-pointer ml-auto flex-shrink-0"
                                      >
                                        <Download size={13} strokeWidth={2.5} />
                                      </button>
                                    </div>
                                  );
                              })
                            ) : (
                              <div className="text-zinc-500 text-xs py-2 text-center">
                                No download links available for this episode.
                              </div>
                            )}
                          </div>
                        )}
                      </div>
                    );
                  })
                ) : (
                  <div className="text-zinc-500 py-12 text-center">No episodes found.</div>
                )}
              </div>
            </div>
          ) : (
            // Original rendering logic for Movie / Idle / Fetching states
            <>
              {/* Idle / Error State */}
              {downloadState === "idle" && (
                <div className="flex flex-col gap-5">
                  {downloadError && (
                    <div className="flex items-center gap-3 p-3 mb-2 rounded-xl bg-red-500/10 border border-red-500/20 text-red-400">
                      <AlertCircle size={18} className="flex-shrink-0" />
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs font-semibold">Failed to fetch sources</span>
                        <span className="text-[11px] text-red-400/80">{downloadError}</span>
                      </div>
                    </div>
                  )}

                  <div className="border-b border-zinc-800 pb-3 pr-8">
                    <h3 className="text-lg font-bold text-white">Download Failed</h3>
                    <p className="text-xs text-zinc-400 mt-1">
                      {type === "movie" ? `Movie: ${title}` : `TV: ${title}`}
                    </p>
                  </div>

                  <div className="flex items-center gap-3 pt-2">
                    <DialogClose className="flex-1 bg-zinc-900 hover:bg-zinc-850 text-white font-semibold py-3 px-4 rounded-xl border border-zinc-850 text-sm transition-all">
                      Cancel
                    </DialogClose>
                    <button
                      onClick={() => fetchDownloadLinks(downloadTarget)}
                      className="flex-[2] bg-red-600 hover:bg-red-700 text-white font-semibold py-3 px-4 rounded-xl text-sm flex items-center justify-center gap-2 shadow-lg shadow-red-600/20 transition-all"
                    >
                      <Download size={16} />
                      Retry
                    </button>
                  </div>
                </div>
              )}

              {/* Fetching State — Loading Spinner */}
              {downloadState === "fetching" && (
                <div className="flex flex-col items-center justify-center py-16 gap-5">
                  <div className="relative">
                    <div className="w-16 h-16 rounded-full border-[3px] border-zinc-800"></div>
                    <div className="absolute inset-0 w-16 h-16 border-4 border-zinc-800 border-t-red-600 rounded-full animate-spin m-auto"></div>
                    <div className="absolute inset-0 flex items-center justify-center">
                      <Download size={20} className="text-red-500 animate-pulse" />
                    </div>
                  </div>
                  <div className="flex flex-col items-center gap-1.5">
                    <h3 className="text-base font-bold text-white">Fetching Download Sources</h3>
                    <p className="text-xs text-zinc-500 max-w-xs text-center">
                      Searching for available download links for{" "}
                      <span className="text-zinc-300 font-medium">
                        {title}
                      </span>
                      ...
                    </p>
                  </div>
                  <div className="flex gap-1 mt-2">
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-bounce" style={{ animationDelay: "0ms" }}></div>
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-bounce" style={{ animationDelay: "150ms" }}></div>
                    <div className="w-1.5 h-1.5 rounded-full bg-red-500 animate-bounce" style={{ animationDelay: "300ms" }}></div>
                  </div>
                </div>
              )}

              {/* Movie Sources State — Show download links from API */}
              {downloadState === "sources" && downloadSources && (
                <div className="flex flex-col gap-4">
                  <div className="border-b border-zinc-800 pb-3 pr-8">
                    <h3 className="text-lg font-bold text-white">Available Downloads</h3>
                    <p className="text-xs text-zinc-400 mt-1">Movie: {title}</p>
                  </div>

                  <div className="flex flex-col gap-2 pr-1">
                    {(() => {
                      const sourcesToShow = downloadSources.sources || [];

                      if (sourcesToShow.length === 0) {
                        return (
                          <div className="flex flex-col items-center justify-center py-12 gap-3 text-center">
                            <AlertCircle size={32} className="text-zinc-600" />
                            <div>
                              <p className="text-sm font-semibold text-zinc-400">No sources found</p>
                              <p className="text-xs text-zinc-600 mt-1">No download links are available for this movie right now.</p>
                            </div>
                          </div>
                        );
                      }

                      return sourcesToShow.map((source: any, idx: number) => {
                        const qualityVal = Number(source.quality) || 480;
                        const qualityLabel = qualityVal >= 1080 ? "Full HD" : qualityVal >= 720 ? "HD" : qualityVal >= 480 ? "SD" : "Low";
                        const formatLabel = source.format?.toUpperCase() || "MP4";
                        const sizeLabel = source.size ? formatFileSize(source.size) : "Unknown size";

                        return (
                          <div
                            key={idx}
                            className="flex items-center gap-4 p-4 rounded-xl border border-zinc-800 bg-zinc-900/50 hover:bg-zinc-800/80 transition-colors group"
                          >
                            {/* Quality Badge aligned to the left */}
                            <div className="w-12 h-8 rounded bg-red-600 text-white flex items-center justify-center font-bold text-[11px] flex-shrink-0 shadow-[0_2px_10px_rgba(220,38,38,0.2)]">
                              {source.quality}p
                            </div>

                            {/* Info container */}
                            <div className="flex-1 min-w-0 flex flex-col justify-center gap-0.5">
                              <div className="text-sm font-bold text-white group-hover:text-red-400 transition-colors">
                                {qualityLabel} · {formatLabel}
                              </div>
                              <div className="text-[11px] text-zinc-400 font-medium tracking-wide">
                                {sizeLabel} · {source.language || "Original"}
                              </div>
                            </div>

                            {/* Download Button */}
                            <button
                              onClick={() => handleDownloadClick(source.url, downloadTarget)}
                              className="w-10 h-10 rounded-lg bg-red-600 hover:bg-red-700 text-white flex flex-col items-center justify-center transition-all shadow-md shadow-red-600/20 cursor-pointer flex-shrink-0 ml-auto"
                            >
                              <Download size={16} strokeWidth={2.5} />
                            </button>
                          </div>
                        );
                      });
                    })()}
                  </div>
                </div>
              )}


            </>
          )}
        </DialogContent>
      </Dialog>
  );

  return { modal, downloadedItems, isMovieDownloaded, handleOpenDownloadModal };
}
