import { drawRacePins } from "./racePins";
import "maplibre-gl/dist/maplibre-gl.css";
import type { Theme } from "../domain/catalog";
import type { Track } from "../domain/track";
import { routeStyle } from "./routeStyle";

// One map camera for the vector tiles and GPX. Render at 5x the poster's design
// units so OpenFreeMap returns local streets even for a phone-size poster.
async function render(track: Track, theme: Theme): Promise<Blob> {
  const { maplibregl } = await import("@/shared/geo/maplibre");
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-3000px;top:0;width:1840px;height:2000px;pointer-events:none";
  host.setAttribute("aria-hidden", "true");
  document.body.appendChild(host);
  let map: InstanceType<typeof maplibregl.Map> | undefined;
  let timeout: number | undefined;
  try {
    const view = new maplibregl.Map({
      container: host, style: routeStyle(track, theme),
      bounds: track.bounds, fitBoundsOptions: { padding: 135, maxZoom: 18 },
      interactive: false, attributionControl: false, pixelRatio: 1,
      canvasContextAttributes: { preserveDrawingBuffer: true, antialias: true },
      fadeDuration: 0,
    });
    map = view;
    await new Promise<void>((resolve, reject) => {
      timeout = window.setTimeout(() => reject(new Error("Tile timeout")), 35000);
      view.on("error", event => reject(event.error ?? new Error("Map source failed")));
      view.once("idle", () => {
        if (!view.isSourceLoaded("openfreemap") || !view.isSourceLoaded("course")) {
          reject(new Error("Incomplete map"));
          return;
        }
        resolve();
      });
    });
    const canvas = document.createElement("canvas");
    canvas.width = 1840;
    canvas.height = 2000;
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas unavailable");
    ctx.drawImage(view.getCanvas(), 0, 0, canvas.width, canvas.height);
    ctx.scale(2, 2);
    drawRacePins(ctx, track, point => {
      const { x, y } = view.project(point);
      return [x / 2, y / 2];
    });
    return await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Empty canvas")), "image/png");
    });
  } finally {
    window.clearTimeout(timeout);
    map?.remove();
    host.remove();
  }
}

// Share one in-flight render between the gallery, builder, dialog and cart.
// A WeakMap lets discarded private GPX tracks and their images be collected.
const cache = new WeakMap<Track, Map<Theme, Promise<Blob>>>();
let tail = Promise.resolve();
export function renderRoute(track: Track, theme: Theme) {
  const variants = cache.get(track) ?? new Map<Theme, Promise<Blob>>();
  cache.set(track, variants);
  const existing = variants.get(theme);
  if (existing) return existing;
  const job = tail.then(() => render(track, theme));
  variants.set(theme, job);
  tail = job.then(() => {}, () => { variants.delete(theme); });
  return job;
}
