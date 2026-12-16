import courses from "./courses.json";
import { makeTrack } from "./track";

export const themes = {
  "Obsidian Dark": ["#101010", "#fffffb"],
  "Lab White": ["#fffffb", "#000000"],
  Blueprint: ["#143684", "#ffffff"],
} as const;
export type Theme = keyof typeof themes;

export const formats = [
  { name: "Digital PDF", price: 19, detail: "300 DPI" },
  { name: "Unframed", price: 49, detail: "18 × 24 in" },
  { name: "Framed", price: 99, detail: "18 × 24 in" },
];

export const fields = {
  title: "Title",
  location: "Location / date",
  distance: "Distance",
  time: "Finish time",
  elevation: "Elevation",
};
export type Details = Record<keyof typeof fields, string>;

// GPX coordinate sources are documented in SOURCES.md.
export const samples = [
  {
    title: "NYC Marathon", location: "New York City, USA / 2025",
    distance: "42.195 km", time: "03:42:18", elevation: "286 m",
    track: makeTrack([courses.nyc]),
  },
  {
    title: "Berlin Marathon", location: "Berlin, Germany / 2025",
    distance: "42.195 km", time: "03:42:18", elevation: "73 m",
    track: makeTrack([courses.berlin]),
  },
  {
    title: "Sydney Marathon", location: "Sydney, Australia / 2025",
    distance: "42.195 km", time: "03:42:18", elevation: "317 m",
    track: makeTrack([courses.sydney]),
  },
];

export function sampleDetails(index: number): Details {
  const { title, location, distance, time, elevation } = samples[index];
  return { title, location, distance, time, elevation };
}
