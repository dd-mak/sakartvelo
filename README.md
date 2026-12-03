# Sakartvelo · საქართველოს ქუჩების ატლასი

A Georgian and English road atlas and urban analysis tool inspired by [Slroads](https://github.com/dd-mak/slroads). Serve this directory over HTTP, for example with `python -m http.server 8000`, and open `http://localhost:8000`.

## What you can analyze

- Open Georgia’s national map, including Abkhazia and the Tskhinvali region/South Ossetia.
- Load a study window for Tbilisi, Batumi, Kutaisi, Sokhumi or Tskhinvali, or zoom into another area and load the visible map.
- Inspect road class, surfacing, speed limits and lighting. Toggle the rail overlay and export filtered roads as GeoJSON or CSV.
- Compare mapped road length and junctions for named study windows in the current session. Inspect attribute coverage, estimate walking access to mapped services, and read street-design principles.

## Data and methods

- The national outline is the pinned [geoBoundaries GEO ADM0 snapshot](https://www.geoboundaries.org/api/current/gbOpen/GEO/ADM0/), sourced from OpenStreetMap/Wambacher under CC BY-SA 2.0. Coverage checks verify sample points in western and eastern Georgia, including Abkhazia and the Tskhinvali region/South Ossetia. The working geometry is a mapped approximation.
- Named study windows use bundled snapshots of the [Geofabrik Georgia extract](https://download.geofabrik.de/europe/georgia.html). Custom windows query [Overpass](https://overpass.private.coffee/) live. Road and amenity data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL. MapLibre renders the data on CARTO tiles.
- An OSM segment contributes when its midpoint lies inside the national outline and study window. A segment can extend a little past either boundary. Length uses the great-circle distance between consecutive OSM geometry points. Counts depend on OpenStreetMap coverage and the selected window.
- Junctions use shared OSM node IDs with three or more distinct neighbors in the full study window. Road length and tag coverage use the active road filter. Road classes include mapped pedestrian paths and tracks.
- Only recognized values contribute to tag coverage. Missing tags and ambiguous values are unknown. The OSM snapshot timestamp records the source version, and local comparisons reset when the page reloads.
- Walking access counts mapped schools, kindergartens, clinics, hospitals, pharmacies, libraries and community centers within 800 m of the study-window center over the mapped network. The origin and destination centers snap to road nodes within 75 m, and the snap distances count toward the threshold. The estimate ignores slope, crossings, barriers, and direction-specific access. Bundled snapshots include service nodes and ways. Live windows may also include service relations. Buildings represented by multiple OSM objects may count more than once. A dash means the origin could not be matched to the network.
- This release reports study-window statistics. Nationwide road totals and historical trends require a separate dataset.

## Refresh the bundled snapshots

Download the Geofabrik Georgia PBF, install `osmium==4.3.2` in a virtual environment and run `python build_snapshots.py georgia-latest.osm.pbf`. The script reads the source timestamp from the extract header.
