import { useQuery } from "@tanstack/react-query";
import { useAuth } from "@/components/AuthProvider";
import { requestJson } from "./api";

export type EventStatus = "LIVE" | "UPCOMING" | "ENDED";

interface StreamSummary {
  id: string;
  name: string;
  streamUrl: string;
  streamType: "DASH" | "HLS";
  drmKeyId?: string;
}

interface LiveStream extends StreamSummary {
  drmScheme?: string;
  drmKey?: string;
  licenseUrl?: string;
  requiresProxy: boolean;
}

export interface LiveEvent {
  id: string;
  title: string;
  description: string | null;
  thumbnail: string | null;
  status: EventStatus;
  streams?: StreamSummary[];
}

export function useLiveEvents() {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["live", user?.id, user?.role],
    queryFn: async ({ signal }) => {
      const events = await requestJson<LiveEvent[]>("/api/live", "Live events unavailable.", { signal });
      if (!Array.isArray(events)) throw new Error("Invalid event list.");
      return events;
    },
    retry: false,
    gcTime: 0,
  });
}

export function useLiveEvent(id: string) {
  const { user } = useAuth();
  return useQuery({
    queryKey: ["live", user?.id, user?.role, id],
    queryFn: async ({ signal }) => {
      const event = await requestJson<Omit<LiveEvent, "streams"> & { streams: LiveStream[] }>(
        `/api/live/${encodeURIComponent(id)}`, "Event not found.", { signal },
      );
      if (!Array.isArray(event.streams)) throw new Error("Invalid streams.");
      return event;
    },
    retry: false,
    gcTime: 0,
    refetchOnWindowFocus: false,
  });
}

type EventInput = Pick<LiveEvent, "title" | "description" | "thumbnail" | "status">;
type StreamInput = Pick<LiveStream, "name" | "streamUrl" | "streamType" | "drmScheme" | "drmKeyId" | "drmKey" | "licenseUrl">
  & { referer?: string; cookie?: string; origin?: string; userAgent?: string };

function change(path: string, method: "POST" | "PUT" | "DELETE", error: string, data?: EventInput | StreamInput) {
  return requestJson("/api/live" + path, error, {
    method,
    headers: data && { "Content-Type": "application/json" },
    body: data && JSON.stringify(data),
  });
}

export const liveAdmin = {
  create: (data: EventInput) => change("", "POST", "Failed to create event.", data),
  update: (id: string, data: EventInput) => change(`/${id}`, "PUT", "Failed to update event.", data),
  remove: (id: string) => change(`/${id}`, "DELETE", "Failed to delete event."),
  addStream: (id: string, data: StreamInput) => change(`/${id}/streams`, "POST", "Failed to add stream.", data),
  removeStream: (id: string) => change(`/streams/${id}`, "DELETE", "Failed to delete stream."),
};
