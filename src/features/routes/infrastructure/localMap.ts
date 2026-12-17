import { drawRacePins } from "./racePins";
import { samples, themes, type Theme } from "../domain/catalog";
import type { Point, Track } from "../domain/track";
import { blendHex } from "@/shared/utils/color";
import streets from "./streets.json";

// The cached vector extracts use the same Web Mercator bounds and padding
// as the MapLibre camera. One stored unit is two output pixels.
function project([lng, lat]: Point) {
  return [lng * Math.PI / 180, -Math.asinh(Math.tan(lat * Math.PI / 180))];
}

function camera(track: Track) {
  const [[w, s], [e, n]] = track.bounds.map(project);
  const scale = Math.min(785 / (e - w), 865 / (s - n));
  return { x: (w + e) / 2, y: (s + n) / 2, scale };
}

async function draw(data: string, track: Track, theme: Theme, width = 1840) {
  const bytes = Uint8Array.from(atob(data), c => c.charCodeAt(0));
  const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream("gzip"));
  const view = new DataView(await new Response(stream).arrayBuffer());
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = Math.round(width * 1000 / 920);
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Canvas unavailable");
  ctx.scale(canvas.width / 920, canvas.height / 1000);
  ctx.lineJoin = ctx.lineCap = "round";
  const [paper, ink] = themes[theme];
  const tone = (n: number) => blendHex(paper, ink, n);
  const water = theme === "Lab White" ? "#cbd6db" : theme === "Blueprint" ? "#081f56" : "#000000";
  ctx.fillStyle = tone(.055);
  ctx.fillRect(0, 0, 920, 1000);

  let offset = 0;
  function short() {
    const n = view.getInt16(offset, true);
    offset += 2;
    return n;
  }
  function delta() {
    let n = 0, shift = 0, b;
    do {
      b = view.getUint8(offset++);
      n |= (b & 127) << shift;
      shift += 7;
    } while (b & 128);
    return (n >>> 1) ^ -(n & 1);
  }
  // Each tile starts with its clip rectangle, then typed MVT features.
  // Zero terminates a feature's rings or the tile's feature list.
  const colors = ["", water, water, tone(.33), tone(.51), tone(.58), tone(.14)];
  const widths = [0, 0, 1, .72, 1.35, 1.8, 0];
  while (offset < view.byteLength) {
    const left = short(), top = short(), right = short(), bottom = short();
    ctx.save();
    ctx.beginPath();
    ctx.rect(left, top, right - left, bottom - top);
    ctx.clip();
    const layers = colors.map(() => new Path2D());
    for (let kind; (kind = view.getUint8(offset++)); ) {
      const path = layers[kind];
      for (let count; (count = delta()); ) {
        let x = delta(), y = delta();
        path.moveTo(x, y);
        for (let i = 1; i < count; i++) path.lineTo(x += delta(), y += delta());
        if (!widths[kind]) path.closePath();
      }
    }
    for (const kind of [6, 1, 2, 3, 4, 5]) {
      if (widths[kind]) {
        ctx.lineWidth = widths[kind];
        ctx.strokeStyle = colors[kind];
        ctx.stroke(layers[kind]);
      } else {
        ctx.fillStyle = colors[kind];
        ctx.fill(layers[kind]);
      }
    }
    ctx.restore();
  }

  const c = camera(track);
  const position = (point: Point): Point => {
    const [x, y] = project(point);
    return [460 + (x - c.x) * c.scale, 500 + (y - c.y) * c.scale];
  };
  ctx.beginPath();
  for (const segment of track.segments) {
    ctx.moveTo(...position(segment[0]));
    for (let i = 1; i < segment.length; i++) ctx.lineTo(...position(segment[i]));
  }
  ctx.strokeStyle = paper;
  ctx.lineWidth = 10;
  ctx.stroke();
  ctx.strokeStyle = ink;
  ctx.lineWidth = 6;
  ctx.stroke();
  drawRacePins(ctx, track, position);
  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error("Canvas export failed")), "image/png");
  });
}

const cache = new Map<string, Promise<Blob>>();
export function localMap(track: Track, theme: Theme, width = 1840) {
  const sample = samples.find(sample => sample.track === track || (sample.track.segments.length === track.segments.length && sample.track.segments.every((line, i) => line.length === track.segments[i].length && line.every(([lon, lat], j) => lon === track.segments[i][j][0] && lat === track.segments[i][j][1]))));
  if (!sample) return;
  const key = sample.id + theme + width;
  const existing = cache.get(key);
  if (existing) return existing;
  const job = draw(streets[sample.id], track, theme, width);
  cache.set(key, job);
  job.catch(() => cache.delete(key));
  return job;
}
