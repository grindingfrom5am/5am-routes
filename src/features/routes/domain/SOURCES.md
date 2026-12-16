# Sample race tracks

courses.json stores longitude and latitude in GPX order, rounded to seven decimal places. The poster shows the marathon distance. Finish times and elevation are editable examples.

- [New York 2025](https://github.com/VishMur/TrackTheRunner/blob/732227c61d71980335ae140117f6b68e69fa32eb/race_courses/marathons/new_york_city_marathon.gpx) from TrackTheRunner, credited to GoAndRace.
- [Berlin 2025](https://www.bmw-berlin-marathon.com/fileadmin/media/events/berlinmarathon/gpx/BM25_Marathon-Strecke.gpx)
- [Sydney 2025](https://b6bf2f2b-ace0-4e08-b630-3e45a19de9b9.filesusr.com/ugd/cbc827_3c7f6f8e7cd54e4a8f570891c1cabff9.gpx?dn=2025%20TCS%20Sydney%20Marathon%20Course%20with%20KM%20markers.gpx)

Check reuse permissions before selling prints based on these sample tracks. User GPX files are parsed in the browser. OpenFreeMap receives map tile requests for the displayed area.

## Bundled sample maps

The street extracts in `../infrastructure/streets.json` are derived from [OpenFreeMap](https://openfreemap.org/) tiles (20261214_190122_pt), [OpenMapTiles](https://openmaptiles.org/) schema, © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), available under [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/). The extracts are distributed under the same license.

In catalog order, each entry is a gzip-compressed, base64-encoded sequence of clipped tiles at zoom 12 for New York and 13 for Berlin and Sydney. Geometry is projected to the 920 × 1000 sample camera. The decoder in localMap.ts reads signed little-endian 16-bit clip bounds followed by features with zigzag varint lengths and delta coordinates. Types 1 through 6 denote water, waterways, streets, major roads, bridges and parks. Rebuild the corresponding extract if course bounds change.
