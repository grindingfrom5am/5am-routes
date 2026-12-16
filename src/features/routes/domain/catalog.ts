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

// Course sources and editions are documented in SOURCES.md.
export const season = 2026;
function race(id: keyof typeof courses, city: string, country: string, date: string, elevation: string) {
  return {
    id, city, date,
    title: id === "nyc" ? "NYC Marathon" : city + " Marathon",
    location: city + ", " + country + " / " + season,
    distance: "42.195 km", time: "03:42:18", elevation,
    track: makeTrack([courses[id]]),
  };
}

export const samples = [
  race("tokyo", "Tokyo", "Japan", "1 Mar", "45 m"),
  race("boston", "Boston", "USA", "20 Apr", "248 m"),
  race("london", "London", "UK", "26 Apr", "108 m"),
  race("sydney", "Sydney", "Australia", "30 Aug", "317 m"),
  race("berlin", "Berlin", "Germany", "27 Sep", "73 m"),
  race("chicago", "Chicago", "USA", "11 Oct", "74 m"),
  race("nyc", "New York City", "USA", "1 Nov", "286 m"),
];

export const featuredRace = samples.findIndex(sample => sample.id === "nyc");

export function sampleDetails(index: number): Details {
  const { title, location, distance, time, elevation } = samples[index];
  return { title, location, distance, time, elevation };
}
