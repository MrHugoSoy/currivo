// Tiny first-party funnel tracking. Events go to /api/track and land in the
// public.funnel_events table (see db/2026-12-funnel-events.sql). Never blocks
// the UI and never throws.

const UTM_KEY = "resumika_utm_source";
const SESSION_KEY = "resumika_sid";

// First-touch UTM source for this browser session (utm_source, or ?ref=).
export function getUtmSource(): string | undefined {
  if (typeof window === "undefined") return undefined;
  try {
    const params = new URLSearchParams(window.location.search);
    const fromUrl = params.get("utm_source") || params.get("ref");
    if (fromUrl) {
      const clean = fromUrl.toLowerCase().replace(/[^a-z0-9_.-]/g, "").slice(0, 60);
      if (clean && !sessionStorage.getItem(UTM_KEY)) sessionStorage.setItem(UTM_KEY, clean);
    }
    return sessionStorage.getItem(UTM_KEY) ?? undefined;
  } catch {
    return undefined;
  }
}

function getSessionId(): string {
  try {
    let id = sessionStorage.getItem(SESSION_KEY);
    if (!id) {
      id = Math.random().toString(36).slice(2) + Date.now().toString(36);
      sessionStorage.setItem(SESSION_KEY, id);
    }
    return id;
  } catch {
    return "nostorage";
  }
}

export function track(event: string, props?: Record<string, string | number | boolean>): void {
  if (typeof window === "undefined") return;
  try {
    const body = JSON.stringify({
      event,
      props: props ?? {},
      sid: getSessionId(),
      utm: getUtmSource() ?? null,
      path: window.location.pathname,
    });
    if (navigator.sendBeacon) {
      navigator.sendBeacon("/api/track", new Blob([body], { type: "application/json" }));
    } else {
      fetch("/api/track", { method: "POST", headers: { "Content-Type": "application/json" }, body, keepalive: true }).catch(() => {});
    }
  } catch { /* never break the page for analytics */ }
}
