import { generateMapStyle } from "@/features/map/infrastructure";
import { blendHex } from "@/shared/utils/color";
import { themes, type Theme } from "../domain/catalog";
import type { Track } from "../domain/track";

export function routeStyle(track: Track, theme: Theme) {
  const [paper, ink] = themes[theme];
  const tone = (amount: number) => blendHex(paper, ink, amount);
  const water = theme === "Lab White" ? "#cbd6db" : theme === "Blueprint" ? "#081f56" : "#000000";
  const style = generateMapStyle({
    name: theme, description: "Route print",
    ui: { bg: paper, text: ink },
    map: {
      land: tone(.055), water, waterway: water, landcover: tone(.08),
      parks: tone(.13), buildings: tone(.105), aeroway: tone(.12), rail: tone(.24),
      roads: { major: tone(.5), minor_high: tone(.38), minor_mid: tone(.29),
        minor_low: tone(.23), path: tone(.17), outline: tone(.04) },
    },
  }, { includeBorders: false, includeBuildings: false, includeRoadOutline: false });

  // Draw bridge decks over waterways, then the GPS track in the same map camera.
  const rounded = { "line-join": "round", "line-cap": "round" } as const;
  style.layers.push({
    id: "bridge-decks", type: "line", source: "openfreemap", "source-layer": "transportation",
    filter: ["all", ["==", ["geometry-type"], "LineString"], ["==", ["get", "brunnel"], "bridge"]],
    layout: rounded, paint: { "line-color": tone(.48), "line-width": 3.2 },
  });
  style.sources.course = {
    type: "geojson", tolerance: 0,
    data: { type: "Feature", properties: {}, geometry: { type: "MultiLineString", coordinates: track.segments } },
  };
  const last = track.segments[track.segments.length - 1];
  style.sources.ends = {
    type: "geojson",
    data: { type: "FeatureCollection", features: [track.segments[0][0], last[last.length - 1]].map((coordinates, i) => ({
      type: "Feature" as const, properties: { finish: Boolean(i) }, geometry: { type: "Point" as const, coordinates },
    })) },
  };
  style.layers.push(
    { id: "course-halo", type: "line", source: "course", layout: rounded,
      paint: { "line-width": 20, "line-color": paper, "line-opacity": .88 } },
    { id: "course-line", type: "line", source: "course", layout: rounded,
      paint: { "line-width": 12, "line-color": ink } },
    { id: "course-ends", type: "circle", source: "ends",
      paint: { "circle-radius": 17, "circle-stroke-width": 6, "circle-stroke-color": ink,
        "circle-color": ["case", ["==", ["get", "finish"], true], ink, paper] } },
  );
  return style;
}
