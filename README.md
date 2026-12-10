# Sakartvelo · საქართველოს ქუჩების ატლასი

A bilingual OpenStreetMap street atlas and urban analysis tool for Georgia, inspired by [Sierra Leone Road Network](https://github.com/dd-mak/slroads).

**[Open Sakartvelo](https://dd-mak.github.io/sakartvelo/)** in your browser; nothing to install.

**Local development preview:** Download and extract the repository ZIP. On Windows, double-click **Start-Sakartvelo.cmd** with Python 3 installed. On other systems run `python3 preview.py`. The preview only listens on your computer; close the launcher or press Ctrl+C to stop it. Open the URL printed in the terminal if your browser does not open. Opening `index.html` directly is not supported.

## What to try

- **Map → Study window:** open Tbilisi, Batumi, Kutaisi, Sokhumi or Tskhinvali. The saved city snapshots load without an Overpass request. For other places, zoom into a small area and choose **Load local roads in this view**. Local roads are loaded one window at a time; the national overview does not download every residential street.
- **Data quality → Current map view → Show on map · Street lighting:** see recognized, missing, other recorded, and unresolved lengths in a colour-coded table. Pan or zoom to recompute lengths; click a road for its details and OpenStreetMap link. Export the same quality categories to CSV.
- **Dashboard / History:** compare road classes using the national extract or the loaded selection. History currently contains one comparable monthly observation, not a trend. A newer national download does not silently relabel an older report.
- **Railways / Tbilisi:** inspect rail lifecycle, gauge and electrification; explore Tbilisi's mapped POI density, functional diversity and straight-line healthcare proximity. The optional **POI dots** layer starts off and can be used separately from the analysis grid. Density dots follow the POI category; proximity dots show the facilities used by that analysis. **POIs in this map view** counts and exports mapped places by category in the visible part of the study window. Space-syntax options are unavailable because no validated snapshot ships with the repository.

- **Dominant POI category** shows a majority only when it exceeds half the mapped places in a 225 m cell; five mapped POIs minimum. **Everyday services within 500 m** scores 0–3 for distinct mapped grocery, pharmacy and school/kindergarten types within straight-line range of an occupied cell centre. Click cells for the breakdown. These are OpenStreetMap observations, not a census or a walking-network analysis.

## Data and interpretation

- National analytics cover the **Geofabrik Georgia extract** (2026-12-07 21:21 UTC in this build), not a legal or survey-grade boundary. The analytical profiles include all supported road classes in this extract even when only the main roads are drawn. The regional boundary outline is a separate, simplified, pinned [geoBoundaries GEO ADM0 snapshot](https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/GEO/ADM0/geoBoundaries-GEO-ADM0.geojson) (OpenStreetMap/Wambacher and geoBoundaries, [CC BY-SA 2.0](https://creativecommons.org/licenses/by-sa/2.0/); simplified at 0.001 degrees with five decimal places). Road, railway and POI data © [OpenStreetMap contributors](https://www.openstreetmap.org/copyright), ODbL; source: [Geofabrik](https://download.geofabrik.de/europe/georgia.html) for saved snapshots and Overpass for requested live windows.
- **Current map view** clips original loaded road geometry to the visible rectangle and sums great-circle segment lengths. It does not infer completeness outside the loaded road data. The quality table follows class exclusions; it is not reduced by the quality colour selection. Tbilisi's separate quality report clips the bundled city snapshot to its named rectangle. The city and national releases may have different dates.
- An absent tag is not evidence that the physical feature is absent. An unfamiliar recorded value is not necessarily wrong. If an older export discarded the original value (e.g. national lighting, speed or track grade), those unrecognized records are **unresolved**, not counted as missing. Speed limits exclude paths and track grade only covers tracks. Explicit `lit=no` and recognized schedules such as `lit=automatic` are recorded lighting.
- The background is OpenFreeMap in MapLibre and standard OpenStreetMap raster tiles in the Leaflet fallback; use **Basemap** to switch it off. The fallback preserves the interactive layers and analysis if WebGL is unavailable. Labels painted along road lines require MapLibre. Background tiles require an internet connection; saved overlays and tables are local.
- Tbilisi healthcare proximity is straight-line distance, not a walking or accessibility estimate. Mapped service counts are not a census. Rail tags are not confirmation of current operation.

## Rebuild and verify

Run `node build_analytics.cjs` after regenerating the national GeoJSON; run `node --test test-atlas.cjs` to check viewport clipping, tag categories, and that the reports reconcile with the source timestamp. Analytics and history are not rebuilt automatically by this change. `build_snapshots.py` and `build_national.py` read a downloaded Geofabrik PBF; use the same class rules and coverage method before adding any historical comparison.
