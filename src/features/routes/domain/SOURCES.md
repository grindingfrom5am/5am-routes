# 2026 marathon samples

Course geometry is stored as longitude and latitude pairs in courses.json. The race date identifies the poster edition. These are third-party reference tracks, not certified survey lines. Finish time and elevation are editable examples.

- [Tokyo](https://www.marathoncourse.com/marathons/tokyo/) uses a 2025 reference track for the 2026 poster. See the [2026 organizer guide](https://www.marathon.tokyo/2026/en/guidebook/book/pageindices/index26.html).
- [Boston 2026](https://www.goandrace.com/en/map/2026/04/boston-marathon-2026-boston-course-map-1.php) from GoAndRace.
- [London 2026](https://www.goandrace.com/en/map/2026/04/tcs-london-marathon-2026-course-map-1.php) from GoAndRace.
- [Sydney 2026](https://www.goandrace.com/pt/mapa/2026/08/tcs-sydney-marathon-2026-percurso-1.php) from GoAndRace.
- [Berlin 2026](https://www.goandrace.com/en/map/2026/09/bmw-berlin-marathon-2026-course-map-1.php) from GoAndRace.
- [Chicago 2026](https://www.goandrace.com/en/map/2026/10/bank-of-america-chicago-marathon-2026-course-map-1.php) from GoAndRace.
- [New York City 2026](https://www.goandrace.com/en/map/2026/11/tcs-new-york-marathon-2026-course-map-1.php) from GoAndRace.

Check reuse permissions before selling prints based on these sample tracks. User GPX files are parsed in the browser. OpenFreeMap receives map tile requests for the displayed area.

## Bundled sample maps

The street extracts in `../infrastructure/streets.json` are derived from [OpenFreeMap](https://openfreemap.org/) tiles (20261214_190122_pt), [OpenMapTiles](https://openmaptiles.org/) schema, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The extracts are distributed under the same license.

Each city key is a gzip-compressed, base64-encoded sequence of clipped tiles at zoom 13 for Tokyo, Sydney and Berlin and zoom 12 for the other four cities. Geometry is projected to the 920 × 1000 sample camera. The decoder in localMap.ts reads signed little-endian 16-bit clip bounds followed by features with zigzag varint lengths and delta coordinates. Types 1 through 6 denote water, waterways, streets, major roads, bridges and parks. Rebuild the corresponding extract if course bounds change.
