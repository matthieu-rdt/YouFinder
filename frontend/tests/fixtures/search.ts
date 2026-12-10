import type { Video } from "../../src/lib/youtube";

// Données entièrement simulées, uniquement utilisées par les tests.
export const video: Video = {
  id: "simulated", title: "Titre simulé", thumbnail_url: null,
  channel_id: "simulated-channel", channel_title: "Chaîne simulée",
  channel_url: "https://www.youtube.com/channel/simulated-channel",
  published_at: "2026-01-01T00:00:00Z", view_count: "0",
  subscriber_count: null, subscribers_hidden: null,
  duration_iso: "PT15M33S", duration_label: "15:33", broadcast_status: "none",
  youtube_url: "https://www.youtube.com/watch?v=simulated",
};

export const signature = "a".repeat(64);
export function page(items: Video[], options: Record<string, unknown> = {}) {
  return { ok: true, status: 200, json: async () => ({
    items, examined_count: items.length, retained_count: items.length,
    filtered_out_count: 0, omitted_count: 0, daily_limit: 20, searches_remaining: 19,
    next_page_token: null, next_page_signature: null, page_number: 1,
    notice: "Recherche non exhaustive.", ...options,
  }) };
}

export function errorResponse(status: number, code: string, message: string) {
  return { ok: false, status, json: async () => ({ error: { code, message } }) };
}
