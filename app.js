'use strict';
const $ = id => document.getElementById(id);
const messages = {
  atlas: ['ქუჩების ატლასი','Street atlas'],
  title: ['გზები და ქუჩები','Roads and streets'],
  intro: ['გამოიკვლიეთ ქუჩების ქსელი და მონაცემთა დაფარვა.','Explore Georgia’s streets and measure OpenStreetMap tag coverage.'],
  area: ['საკვლევი არეალი','Study area'],
  tbilisi: ['თბილისი','Tbilisi'], batumi: ['ბათუმი','Batumi'], kutaisi: ['ქუთაისი','Kutaisi'],
  sokhumi: ['სოხუმი','Sokhumi'], tskhinvali: ['ცხინვალი','Tskhinvali'], custom: ['რუკის ხილული არეალი','Visible map area'],
  load: ['მონაცემების ჩატვირთვა','Load study area'], color: ['რუკის ფერები','Color roads by'],
  kind: ['გზის კლასი','Road class'], surface: ['საფარი','Surface'], speed: ['სიჩქარის ლიმიტი','Speed limit'], lighting: ['განათება','Lighting'],
  filter: ['ფილტრი','Filter'], rail: ['რკინიგზა','Railways'], metrics: ['ქსელის მაჩვენებლები','Network metrics'],
  comparison: ['არეალების შედარება','Study area comparison'], length: ['გზები (კმ)','Road length (km)'], junctions: ['კვანძები','Junctions'],
  method: ['მეთოდოლოგია','Methodology'], principles: ['ქუჩის დიზაინის პრინციპები','Street design principles'],
  methodText: [
    'საქართველოს საერთაშორისო საზღვარი მოიცავს აფხაზეთსა და ცხინვალის რეგიონს/სამხრეთ ოსეთს. ანალიზი მოიცავს საკვლევ არეალში და ქვეყნის საზღვარში მოქცეულ მონაკვეთებს მათი შუაწერტილის მიხედვით. დაფარვა ითვლება გზის სიგრძით. კვანძია OSM-ის საერთო წერტილი სამი ან მეტი განშტოებით. არეალების ზომები განსხვავდება.',
    'Georgia’s international boundary includes Abkhazia and the Tskhinvali region/South Ossetia. Road segments are included when their midpoints fall inside Georgia and the study window. Coverage is the share of mapped road length with a usable tag. Junctions are OSM nodes with at least three distinct adjacent nodes. Study windows differ in size. Missing tags represent unknown conditions. Snapshots are kept for this browser session.'
  ],
  safe: ['შეამცირეთ მოხვევის რადიუსი და უზრუნველყავით მოკლე გადასასვლელები.','Reduce turning radii and crossing distances where pedestrians and traffic mix.'],
  access: ['მოაწყვეთ უწყვეტი ტროტუარები და ადაპტირებული გადასასვლელები.','Provide continuous sidewalks and accessible crossings on routes to schools, stops and shops.'],
  connected: ['დააკავშირეთ ჩიხები ქვეითთა ბილიკებით, სადაც ეს შესაძლებელია.','Connect dead ends with pedestrian links where feasible, and check barriers and slope in the field.'],
  all: ['ყველა გზა','All roads'], main: ['მაგისტრალური','Arterial'], local: ['ადგილობრივი','Local'], path: ['ბილიკი','Path or track'],
  hard: ['მყარი საფარი','Paved'], soft: ['არამყარი საფარი','Unpaved'], unknown: ['უცნობი','Unknown'],
  slow: ['≤ 30 კმ/სთ','≤ 30 km/h'], medium: ['31–60 კმ/სთ','> 30–60 km/h'], fast: ['> 60 კმ/სთ','> 60 km/h'],
  lit: ['განათებული','Lit'], unlit: ['განათების გარეშე','Unlit'],
  choose: ['აირჩიეთ და ჩატვირთეთ საკვლევი არეალი.','Choose and load a study area.'],
  boundary: ['იტვირთება საქართველოს საზღვარი…','Loading Georgia’s boundary…'],
  boundaryError: ['საზღვარი ვერ ჩაიტვირთა. განაახლეთ გვერდი.','Could not validate or load Georgia’s boundary. Reload to retry.'],
  mapError: ['რუკა მიუწვდომელია.','The map could not start.'],
  big: ['მოადიდეთ რუკა და სცადეთ კვლავ.','Zoom in before loading the visible area.'],
  busy: ['იტვირთება OpenStreetMap-ის მონაცემები…','Loading OpenStreetMap data…'],
  liveError: ['ცოცხალი მონაცემები მიუწვდომელია. სცადეთ შენახული არეალი.','Live data is unavailable. Try a bundled study area.'],
  error: ['მონაცემები ვერ ჩაიტვირთა. სცადეთ ხელახლა.','The data request failed. Try again.'],
  empty: ['გზის მონაკვეთები ვერ მოიძებნა.','No mapped road segments were returned inside the study area.'],
  walk: ['ფეხით მისადგომობა · 800 მ','Walking access · 800 m'],
  walkText: ['ათვლა იწყება საკვლევი არეალის ცენტრიდან.','The estimate starts at the center of the study window.'],
  services: ['მისადგომი სერვისები','Reachable services'],
  complete: ['OSM მონაცემების თარიღი','OSM data timestamp']
};
let places = {};
const colors = {
  kind: {main:'#f1c568',local:'#91d1d0',path:'#b9dd89'},
  surface: {hard:'#83d6c8',soft:'#e3ae71',unknown:'#a3aab5'},
  speed: {slow:'#91dca0',medium:'#f5ce7e',fast:'#f39c8a',unknown:'#a3aab5'},
  lighting: {lit:'#f5dc79',unlit:'#98b7f0',unknown:'#a3aab5'}
};
const countryUrl = 'https://www.geoboundaries.org/data/snapshots/1c423398df24ddf6e730b116567d2181c9782778d0459c3f3b76ca2f9f12b6bc/gbOpen/GEO/ADM0/geoBoundaries-GEO-ADM0.geojson';
const countryBounds = [[39.85,40.9],[46.8,43.72]];
const network = features => ({type:'FeatureCollection',features});
const within = ([x,y], [w,s,e,n]) => x >= w && x <= e && y >= s && y <= n;
let locale = 0;
let status = 'boundary';
let country = [];
let current = null;
const results = new Map();
const t = key => messages[key][locale];
const element = (tag, content) => Object.assign(document.createElement(tag), {textContent:content});
const format = (n,digits=0) => new Intl.NumberFormat(locale ? 'en' : 'ka',{maximumFractionDigits:digits}).format(n);

function polygonIndex(collection) {
  return collection.features.flatMap(({geometry}) => {
    if (geometry.type === 'Polygon') return [geometry.coordinates];
    if (geometry.type === 'MultiPolygon') return geometry.coordinates;
    throw new Error('Expected a country polygon');
  }).map(rings => rings.map(ring => {
    const bins = new Map();
    for (let i = 1; i < ring.length; i++) {
      const [a,b] = [ring[i-1], ring[i]];
      if (a[1] === b[1]) continue;
      const first = Math.floor(Math.min(a[1],b[1])*100);
      const last = Math.floor(Math.max(a[1],b[1])*100);
      for (let k = first; k <= last; k++) {
        if (!bins.has(k)) bins.set(k, []);
        bins.get(k).push([a,b]);
      }
    }
    return bins;
  }));
}
function inCountry([x,y], polygons=country) {
  const inRing = bins => {
    let inside = false;
    for (const [[ax,ay],[bx,by]] of bins.get(Math.floor(y*100)) ?? []) {
      if ((ay > y) !== (by > y) && x < ax + (bx-ax)*(y-ay)/(by-ay)) inside = !inside;
    }
    return inside;
  };
  return polygons.some(([outer,...holes]) => inRing(outer) && !holes.some(inRing));
}
function classify(tags) {
  const highway = tags.highway ?? '';
  const kind = /^(motorway|trunk|primary|secondary)(_link)?$/.test(highway) ? 'main'
    : /^(track|path|cycleway|footway|bridleway|steps)$/.test(highway) ? 'path' : 'local';
  const rawSurface = tags.surface ?? '';
  const surface = /^(asphalt|paved|concrete|concrete:plates|concrete:lanes|paving_stones|sett|cobblestone|unhewn_cobblestone|metal|wood)$/.test(rawSurface) ? 'hard'
    : /^(unpaved|gravel|fine_gravel|compacted|ground|dirt|earth|sand|grass|mud|rock|pebblestone|woodchips)$/.test(rawSurface) ? 'soft' : 'unknown';
  const parsed = /^(\d+(?:\.\d+)?)\s*(km\/h|kph|mph)?$/i.exec(tags.maxspeed ?? '');
  const kph = parsed ? Number(parsed[1]) * (parsed[2]?.toLowerCase() === 'mph' ? 1.609344 : 1) : 0;
  const speed = kph <= 0 ? 'unknown' : kph <= 30 ? 'slow' : kph <= 60 ? 'medium' : 'fast';
  const lighting = tags.lit === 'yes' ? 'lit' : tags.lit === 'no' ? 'unlit' : 'unknown';
  return {kind,surface,speed,lighting};
}
function distance([ax,ay],[bx,by]) {
  const rad = Math.PI / 180;
  const h = Math.sin((by-ay)*rad/2)**2 + Math.cos(ay*rad)*Math.cos(by*rad)*Math.sin((bx-ax)*rad/2)**2;
  return 12742 * Math.asin(Math.min(1,Math.sqrt(h)));
}
function walkingAccess(graph, facilities, [w,s,e,n]) {
  const center = [(w+e)/2,(s+n)/2];
  function nearest(point, nodes, maxDistance) {
    let best = null;
    for (const [id,node] of nodes) {
      const km = distance(point,node.point);
      if (km <= maxDistance) {
        maxDistance = km;
        best = {id,km};
      }
    }
    return best;
  }
  const start = nearest(center,graph,.075);
  if (!start) return null;
  const costs = new Map([[start.id,start.km]]);
  const pending = [start.id];
  while (pending.length) {
    pending.sort((a,b) => costs.get(b)-costs.get(a));
    const from = pending.pop();
    for (const [to,km] of graph.get(from).edges) {
      const total = costs.get(from)+km;
      if (total <= .8 && total < (costs.get(to) ?? Infinity)) {
        costs.set(to,total);
        pending.push(to);
      }
    }
  }
  return facilities.filter(facility => {
    if (distance(center,facility) > .8) return false;
    const destination = nearest(facility,graph,.075);
    return destination && (costs.get(destination.id) ?? Infinity)+destination.km <= .8;
  }).length;
}
function analyze(ways, bounds) {
  const roads = [];
  const rail = [];
  const neighbors = new Map();
  const walking = new Map();
  const facilities = [];
  for (const way of ways) {
    if (way.tags?.amenity && ['node','way','relation'].includes(way.type)) {
      const point = way.type === 'node' ? way : way.center;
      const coordinate = [point?.lon,point?.lat];
      if (within(coordinate,bounds) && inCountry(coordinate)) facilities.push(coordinate);
    }
    if (way.type !== 'way' || !way.geometry || !way.tags) continue;
    const railway = Boolean(way.tags.railway && !way.tags.highway);
    const props = {
      osm_id:way.id, name:way.tags.name ?? '', highway:way.tags.highway ?? '', railway:way.tags.railway ?? '',
      surface_tag:way.tags.surface ?? '', maxspeed:way.tags.maxspeed ?? '', lit:way.tags.lit ?? '', ...classify(way.tags)
    };
    const walkable = !railway
      && !/^(motorway|trunk)(_link)?$/.test(props.highway)
      && !/^(no|private|use_sidepath)$/.test(way.tags.foot ?? '')
      && (!/^(no|private)$/.test(way.tags.access ?? '') || /^(yes|designated|permissive)$/.test(way.tags.foot ?? ''));
    let run = [];
    function flush() {
      if (run.length < 2) return;
      const km = run.slice(1).reduce((sum,p,i) => sum+distance(run[i],p),0);
      (railway ? rail : roads).push({type:'Feature',properties:{...props,km},geometry:{type:'LineString',coordinates:run}});
      run = [];
    }
    for (let i = 1; i < way.geometry.length; i++) {
      const a = way.geometry[i-1], b = way.geometry[i];
      if (!a || !b) { flush(); continue; }
      const mid = [(a.lon+b.lon)/2,(a.lat+b.lat)/2];
      if (!within(mid,bounds) || !inCountry(mid)) { flush(); continue; }
      if (run.length === 0) run.push([a.lon,a.lat]);
      run.push([b.lon,b.lat]);
      if (!railway && way.nodes?.[i-1] != null && way.nodes?.[i] != null && way.nodes[i-1] !== way.nodes[i]) {
        for (const [from,to] of [[way.nodes[i-1],way.nodes[i]],[way.nodes[i],way.nodes[i-1]]]) {
          if (!neighbors.has(from)) neighbors.set(from,new Set());
          neighbors.get(from).add(to);
        }
        if (walkable) {
          const from = way.nodes[i-1], to = way.nodes[i];
          const pointA = [a.lon,a.lat], pointB = [b.lon,b.lat];
          const km = distance(pointA,pointB);
          for (const [id,point,next] of [[from,pointA,to],[to,pointB,from]]) {
            if (!walking.has(id)) walking.set(id,{point,edges:new Map()});
            walking.get(id).edges.set(next,km);
          }
        }
      }
    }
    flush();
  }
  const km = roads.reduce((sum,f) => sum+f.properties.km,0);
  const junctions = [...neighbors.values()].filter(nodes => nodes.size >= 3).length;
  return {roads,rail,km,junctions,services:walkingAccess(walking,facilities,bounds)};
}

function rows(target, values, tag) {
  target.replaceChildren(...values.map(cells => {
    const row = document.createElement(tag ? 'tr' : 'div');
    row.append(...cells.map((value,i) => element(tag || (i ? 'dd' : 'dt'),value)));
    return row;
  }));
}
function refreshStatus() {
  $('status').textContent = status === 'complete' ? t(status)+' · '+current.timestamp : t(status);
}
function redraw() {
  const mode = $('mode').value;
  const filter = $('filter').value;
  const contents = current?.roads ?? [];
  const shown = filter === 'all' ? contents : contents.filter(f => f.properties[mode] === filter);
  const palette = colors[mode];
  if (map?.getSource('roads')) {
    map.getSource('roads').setData(network(shown));
    map.setPaintProperty('roads','line-color',['match',['get',mode],...Object.entries(palette).flat(),'#a3aab5']);
    map.getSource('rail').setData(network($('rail').checked ? current?.rail ?? [] : []));
  }
  $('legend').replaceChildren(...Object.entries(palette).map(([key,color]) => {
    const swatch = element('i','');
    swatch.style.background = color;
    const label = element('span',t(key));
    label.prepend(swatch);
    return label;
  }));
  const dash = '—';
  const km = shown.reduce((sum,f) => sum+f.properties.km,0);
  const coverage = key => km ? format(100*shown.reduce((sum,f) => sum+(f.properties[key] === 'unknown' ? 0 : f.properties.km),0)/km,1)+'%' : dash;
  rows($('stats'), [
    [t('length'),current ? format(km,1) : dash],
    [t('junctions')+' · '+t('area'),current ? format(current.junctions) : dash],
    ...['surface','speed','lighting'].map(key => [t(key),coverage(key)])
  ]);
  rows($('walking'),[[t('services'),current?.services == null ? dash : format(current.services)]]);
  rows($('comparison'), [...results].map(([key,value]) => [t(key),format(value.km,1),format(value.junctions)]),'td');
  $('csv').disabled = $('geojson').disabled = shown.length === 0;
  return shown;
}
function setFilter(reset=false) {
  const previous = reset ? 'all' : $('filter').value;
  const options = ['all',...Object.keys(colors[$('mode').value])];
  $('filter').replaceChildren(...options.map(key => new Option(t(key),key)));
  $('filter').value = options.includes(previous) ? previous : 'all';
}
function translate() {
  document.documentElement.lang = locale ? 'en' : 'ka';
  document.title = 'Sakartvelo · '+t('atlas');
  $('language').textContent = locale ? 'ქართული' : 'English';
  $('language').lang = locale ? 'ka' : 'en';
  for (const el of document.querySelectorAll('[data-i]')) el.textContent = t(el.dataset.i);
  setFilter();
  refreshStatus();
  redraw();
}
function exportData(type) {
  const shown = redraw();
  if (!shown.length) return;
  const keys = Object.keys(shown[0].properties);
  const quote = value => {
    const safe = typeof value === 'string' && /^\s*[=+@-]|^[\t\r\n]/.test(value) ? "'"+value : String(value);
    return '"'+safe.replaceAll('"','""')+'"';
  };
  const csv = () => [
    [...keys,'osm_timestamp','source'].join(','),
    ...shown.map(({properties}) => [...keys.map(k => properties[k]),current.timestamp,'OpenStreetMap contributors (ODbL)'].map(quote).join(','))
  ].join('\r\n');
  const data = type === 'csv' ? csv() : JSON.stringify({
    ...network(shown),osmTimestamp:current.timestamp, attribution:'© OpenStreetMap contributors, ODbL', studyBounds:current.bounds
  });
  const url = URL.createObjectURL(new Blob([data],{type:type === 'csv' ? 'text/csv;charset=utf-8' : 'application/geo+json'}));
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sakartvelo-'+current.place+'.'+type;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url),1000);
}

let map;
$('load').disabled = true;
try {
  map = new maplibregl.Map({
    container:'map',bounds:countryBounds,fitBoundsOptions:{padding:25},
    style:{version:8,sources:{basemap:{type:'raster',tiles:['https://basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}.png'],tileSize:256,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a> © <a href="https://carto.com/attributions">CARTO</a>'}},layers:[{id:'basemap',type:'raster',source:'basemap'}]}
  });
  map.addControl(new maplibregl.NavigationControl(),'top-right');
  const timer = setTimeout(() => {
    if (status === 'boundary') { status = 'mapError'; refreshStatus(); }
  },20000);
  map.on('load',async () => {
    clearTimeout(timer);
    try {
      const fetchJson = async url => {
        const response = await fetch(url,{signal:AbortSignal.timeout(15000)});
        if (!response.ok) throw new Error('HTTP '+response.status+' · '+url);
        return response.json();
      };
      const [geometry,studyAreas] = await Promise.all([fetchJson(countryUrl),fetchJson('study-areas.json')]);
      places = studyAreas;
      const polygons = polygonIndex(geometry);
      const checks = [[40.27,43.29],[41.02,43],[43.97,42.23],[44.79,41.72],[41.64,41.65]];
      if (!checks.every(point => inCountry(point,polygons))) throw new Error('Boundary coverage checks failed');
      country = polygons;
      map.addSource('country',{type:'geojson',data:geometry,attribution:'geoBoundaries (CC BY-SA 2.0)'});
      map.addLayer({id:'country-fill',type:'fill',source:'country',paint:{'fill-color':'#a9d5a0','fill-opacity':.12}});
      map.addLayer({id:'country-line',type:'line',source:'country',paint:{'line-color':'#c8ec83','line-width':2}});
      for (const id of ['roads','rail']) map.addSource(id,{type:'geojson',data:network([])});
      map.addLayer({id:'roads',type:'line',source:'roads',paint:{'line-width':['interpolate',['linear'],['zoom'],8,1,15,3],'line-color':'#91d1d0'}});
      map.addLayer({id:'rail',type:'line',source:'rail',paint:{'line-color':'#e8b1e9','line-width':2,'line-dasharray':[2,1]}});
      map.on('click','roads',event => {
        const properties = event.features[0].properties;
        const content = element('div',properties.name || properties.highway);
        for (const key of ['surface','speed','lighting']) content.append(element('div',t(key)+' · '+t(properties[key])));
        new maplibregl.Popup().setLngLat(event.lngLat).setDOMContent(content).addTo(map);
      });
      $('load').disabled = false;
      status = 'choose';
      redraw();
    } catch (error) { console.error(error); status = 'boundaryError'; }
    refreshStatus();
  });
} catch (error) { console.error(error); status = 'mapError'; }

$('load').addEventListener('click',async () => {
  if (!country.length || $('load').disabled) return;
  const place = $('place').value;
  const view = map.getBounds();
  const bounds = places[place] ?? [view.getWest(),view.getSouth(),view.getEast(),view.getNorth()];
  const [w,s,e,n] = bounds;
  if (![w,s,e,n].every(Number.isFinite) || w >= e || s >= n || e-w > .2 || n-s > .15 || w < -180 || e > 180 || s < -90 || n > 90) {
    status = 'big'; refreshStatus(); return;
  }
  $('load').disabled = true;
  status = 'busy';
  refreshStatus();
  try {
    const bbox = [s,w,n,e].map(value => value.toFixed(6)).join(',');
    const query = '[out:json][timeout:40];(nwr["amenity"~"^(school|kindergarten|clinic|hospital|pharmacy|library|community_centre)$"]('+bbox+'););out center;(way["highway"~"^(motorway|trunk|primary|secondary|tertiary|unclassified|residential|living_street|service|track|path|footway|cycleway|pedestrian|bridleway|steps|road|motorway_link|trunk_link|primary_link|secondary_link|tertiary_link)$"]('+bbox+');way["railway"~"^(rail|light_rail|tram|subway|narrow_gauge)$"]('+bbox+'););out body geom;';
    let payload;
    if (place === 'custom') {
      for (const endpoint of ['https://overpass.private.coffee/api/interpreter','https://overpass-api.de/api/interpreter']) {
        try {
          const response = await fetch(endpoint,{
            method:'POST',body:new URLSearchParams({data:query}),signal:AbortSignal.timeout(45000)
          });
          if (!response.ok) continue;
          const candidate = await response.json();
          if (!candidate.remark && Array.isArray(candidate.elements) && candidate.osm3s?.timestamp_osm_base) {
            payload = candidate;
            break;
          }
        } catch (error) { console.warn(error); }
      }
      if (!payload) throw new Error('Overpass unavailable');
    } else {
      const response = await fetch('data/'+place+'.json.gz',{signal:AbortSignal.timeout(15000)});
      if (!response.ok || !response.body) throw new Error('Snapshot HTTP '+response.status);
      payload = await new Response(response.body.pipeThrough(new DecompressionStream('gzip'))).json();
    }
    const timestamp = payload.osm3s?.timestamp_osm_base;
    if (payload.remark || !Array.isArray(payload.elements) || !timestamp) throw new Error('Incomplete Overpass response');
    current = {...analyze(payload.elements,bounds),timestamp,bounds,place};
    if (place !== 'custom') {
      results.set(place,current);
      map.fitBounds([[w,s],[e,n]],{padding:25,maxZoom:14});
    }
    status = current.roads.length ? 'complete' : 'empty';
    setFilter(true);
    redraw();
  } catch (error) { console.error(error); status = place === 'custom' ? 'liveError' : 'error'; }
  finally { $('load').disabled = false; refreshStatus(); }
});
$('language').addEventListener('click',() => { locale = 1-locale; translate(); });
$('mode').addEventListener('change',() => { setFilter(true); redraw(); });
for (const id of ['filter','rail']) $(id).addEventListener('change',redraw);
for (const id of ['geojson','csv']) $(id).addEventListener('click',() => exportData(id));
translate();
