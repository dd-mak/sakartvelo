"""Build national GeoJSON snapshots for the Sakartvelo viewer."""
import json, math, re, sys
from pathlib import Path
from collections import defaultdict
import osmium
out=Path("data"); out.mkdir(exist_ok=True)
def write(name,obj):
    (out/name).write_text(json.dumps(obj,ensure_ascii=False,separators=(",",":")),encoding="utf-8")
def fc(rows): return {"type":"FeatureCollection","features":rows}
def length(c):
    total=0
    for (x,y),(xx,yy) in zip(c,c[1:]):
        p=math.pi/180
        h=math.sin((yy-y)*p/2)**2+math.cos(y*p)*math.cos(yy*p)*math.sin((xx-x)*p/2)**2
        total+=12742*math.asin(math.sqrt(min(1,h)))
    return round(total,3)
tiers={k:i for i,ks in enumerate([[],["motorway","trunk","primary"],["secondary","tertiary"],["unclassified","residential","track","service","path"]]) for k in ks}
aliases={"living_street":"residential","road":"unclassified",**{k:"path" for k in ["footway","cycleway","pedestrian","steps","bridleway"]}}
paved=set("asphalt paved concrete paving_stones sett concrete:plates concrete:lanes bricks cobblestone chipseal metal".split())
unpaved=set("unpaved gravel fine_gravel compacted dirt earth ground sand mud grass grass_paver clay laterite pebblestone woodchips rock".split())
class Extract(osmium.SimpleHandler):
    def __init__(self):
        super().__init__(); self.files=defaultdict(list); self.rail=[]; self.poi=[]; self.count=defaultdict(int)
    def poi_add(self,t,x,y):
        if 44.5962016<=x<=45.0172908 and 41.6177901<=y<=41.8438777 and any(t.get(k) for k in ("amenity","shop","healthcare")):
            self.poi.append(dict(lon=x,lat=y,**{k:t[k] for k in ("amenity","shop","healthcare") if k in t}))
    def node(self,n):
        if n.location.valid(): self.poi_add(dict(n.tags),n.location.lon,n.location.lat)
    def way(self,w):
        t=dict(w.tags); hw=t.get("highway",""); cls=aliases.get(hw.removesuffix("_link"),hw.removesuffix("_link"))
        rail=t.get("railway",""); kind=next((k for k in ("razed","abandoned","disused") if rail==k or t.get(k+":railway") in ("rail","narrow_gauge") or (rail in ("rail","narrow_gauge") and t.get(k)=="yes")),None)
        if not kind and rail in ("rail","narrow_gauge"): kind="active"
        if cls not in tiers and not kind and not any(t.get(k) for k in ("amenity","shop","healthcare")): return
        if not all(n.location.valid() for n in w.nodes): return
        c=[[round(n.lon,5),round(n.lat,5)] for n in w.nodes]
        if len(c)<2:return
        self.poi_add(t,sum(x for x,y in c)/len(c),sum(y for x,y in c)/len(c))
        g={"type":"LineString","coordinates":c}; km=length(c)
        if kind:self.rail.append({"type":"Feature","geometry":g,"properties":dict(id=w.id,kind=kind,km=km,**{k:t[k] for k in ("railway","name","gauge","electrified") if k in t})})
        if cls not in tiers:return
        m=re.fullmatch(r"(\d+(?:\.\d+)?)\s*(km/h|kph|mph)?",t.get("maxspeed","").strip(),re.I)
        speed=round(float(m[1])*(1.609344 if (m[2] or "").lower()=="mph" else 1)) if m else None
        su=t.get("surface",""); grade=t.get("tracktype","")
        p=dict(id=w.id,cls=cls,hw=hw,name=t.get("name",""),ref=t.get("ref",""),surface=su,sc="paved" if su in paved else "unpaved" if su in unpaved else "unknown",speed=speed,lit=t.get("lit") if t.get("lit") in ("yes","no") else "unk",tg=("g"+grade[-1] if re.fullmatch("grade[1-5]",grade) else "none") if cls=="track" else "na",km=km)
        tier=tiers[cls]; self.files[tier].append({"type":"Feature","geometry":g,"properties":p});self.count[tier]+=1
        if len(self.files[tier])>=15000:self.flush(tier)
    def flush(self,tier):
        if not self.files[tier]:return
        name=f"roads-{tier}-{self.count[tier]}.geojson";write(name,fc(self.files[tier]));self.files[tier].clear()
e=Extract();reader=osmium.io.Reader(sys.argv[1]);date=reader.header().get("osmosis_replication_timestamp");reader.close()
if not date:raise RuntimeError("Missing source timestamp")
for old in out.glob("roads-*.geojson"):old.unlink()
e.apply_file(sys.argv[1],locations=True)
for i in (1,2,3):e.flush(i)
assert all(e.count[i]>0 for i in (1,2,3)) and e.rail and e.poi
write("rail.geojson",fc(e.rail));write("tbilisi_pois.json",e.poi)
write("meta.json",{"updated":date,"files":{str(i):sorted(p.name for p in out.glob(f"roads-{i}-*.geojson")) for i in (1,2,3)}})
print("Validated nonempty road tiers:",dict(e.count),"rail",len(e.rail),"POI",len(e.poi))
