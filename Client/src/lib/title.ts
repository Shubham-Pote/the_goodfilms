import type { CatalogItem } from "./tmdb";

export interface TitleDetails extends CatalogItem {
  seasons?: { id: number; season_number: number }[];
  credits?: {
    cast?: { id: number; name: string; character: string; profile_path?: string }[];
    crew?: { job: string; name: string }[];
  };
  similar?: { results: CatalogItem[] };
  created_by?: { name: string }[];
  genres?: { id: number; name: string }[];
  networks?: { name: string }[];
  production_companies?: { name: string }[];
  tagline?: string;
  status?: string;
  homepage?: string;
  runtime?: number;
  episode_run_time?: number[];
  number_of_seasons?: number;
  number_of_episodes?: number;
  budget?: number;
  revenue?: number;
}

export interface TMDBEpisode {
  id: number;
  name: string;
  episode_number: number;
  overview?: string;
  still_path?: string;
  runtime?: number;
  air_date?: string;
}
