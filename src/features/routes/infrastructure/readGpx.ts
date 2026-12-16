import { makeTrack } from "../domain/track";

export async function readGpx(file: File) {
  if (file.size > 15 * 1024 * 1024) throw new Error("File too large");
  const text = await file.text();
  if (/<!DOCTYPE/i.test(text)) throw new Error("Unsupported XML");
  const doc = new DOMParser().parseFromString(text, "application/xml");
  if (doc.documentElement.localName !== "gpx" || doc.querySelector("parsererror"))
    throw new Error("Invalid GPX");
  const groups = (tag: string, point: string) =>
    Array.from(doc.getElementsByTagNameNS("*", tag), group =>
      Array.from(group.getElementsByTagNameNS("*", point), node =>
        ["lon", "lat"].map(name => Number(node.getAttribute(name)?.trim() || NaN))));
  const lines = groups("trkseg", "trkpt");
  return makeTrack(lines.length ? lines : groups("rte", "rtept"));
}
