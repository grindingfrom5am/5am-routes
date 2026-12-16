export type Point = [number, number];
export type Track = {
  segments: Point[][];
  bounds: [Point, Point];
  distance: number;
};

export function makeTrack(lines: number[][][]): Track {
  const segments: Point[][] = [];
  let west = 180, south = 90, east = -180, north = -90, distance = 0;
  const rad = Math.PI / 180;
  for (const line of lines) {
    const part: Point[] = [];
    for (const [x, y] of line) {
      if (!Number.isFinite(x) || !Number.isFinite(y) || Math.abs(x) > 180 || Math.abs(y) > 85)
        throw new Error("Invalid GPS coordinates");
      const last = part[part.length - 1];
      if (last && x === last[0] && y === last[1]) continue;
      if (last) {
        const a = Math.sin((y - last[1]) * rad / 2) ** 2 +
          Math.cos(y * rad) * Math.cos(last[1] * rad) * Math.sin((x - last[0]) * rad / 2) ** 2;
        distance += 12742 * Math.asin(Math.min(1, Math.sqrt(a)));
      }
      part.push([x, y]);
    }
    if (part.length < 2) continue;
    segments.push(part);
    for (const [x, y] of part) {
      west = Math.min(west, x); east = Math.max(east, x);
      south = Math.min(south, y); north = Math.max(north, y);
    }
  }
  if (!segments.length || !distance || east - west > 180) throw new Error("No usable route");
  return { segments, bounds: [[west, south], [east, north]], distance };
}
