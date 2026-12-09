// Rebuild atlas reporting from the already validated national GeoJSON files.
const fs=require('node:fs');
const path=require('node:path');
const m=require('./atlas-methods.js');
const dir=process.argv[2]||'data';
const file=s=>path.join(dir,s);
const read=s=>JSON.parse(fs.readFileSync(file(s),'utf8'));
function write(s,o){
 const tmp=file(s+'.tmp');
 fs.writeFileSync(tmp,JSON.stringify(o)+'\n');
 fs.renameSync(tmp,file(s));
}
const meta=read('meta.json');
if(!/^\d{4}-\d\d-\d\dT/.test(meta.updated)||![1,2,3].every(i=>meta.files[i]?.length))throw Error('Missing national tiers or source timestamp');
const scope='geofabrik-georgia-extract',method='sakartvelo-coverage-v1';
const report={schema:1,method,scope,complete:true,updated:meta.updated,national:m.profile(),classes:{}};
const seen=new Set();
for(const i of [1,2,3])for(const name of meta.files[i]){
 if(!/^roads-[123]-\d+\.geojson$/.test(name))throw Error('Invalid data filename');
 const fc=read(name);
 if(fc.type!=='FeatureCollection'||!fc.features.length)throw Error('Empty or invalid road tier file');
 for(const {properties:p,geometry:g} of fc.features){
  if(seen.has(p.id))throw Error('Duplicate OSM way: '+p.id);
  if(!Array.isArray(g?.coordinates)||g.type!=='LineString'||!(Number.isFinite(p.km)&&p.km>=0))throw Error('Invalid geometry or length: '+p.id);
  seen.add(p.id);m.record(report.national,p,p.km);m.record(report.classes[p.cls]??=m.profile(),p,p.km);
 }
}
if(!Object.keys(report.classes).length||report.national.total.ways!==seen.size)throw Error('Report failed validation');
const month=meta.updated.slice(0,7);
const history=fs.existsSync(file('history.json'))?read('history.json'):{schema:1,method,scope,months:[]};
if(history.schema!==1||history.method!==method||history.scope!==scope||!Array.isArray(history.months))throw Error('Incomparable history baseline; start a new series');
const newest=history.months.find(r=>r.month===month);
if(!newest||newest.updated<=report.updated){
 history.months=history.months.filter(r=>r.month!==month);
 history.months.push({month,updated:report.updated,national:report.national,classes:report.classes});
 history.months.sort((a,b)=>a.month.localeCompare(b.month));
}
write('stats.json',report);
write('history.json',history);
console.log(report.updated,report.national.total.ways,report.national.total.km.toFixed(1)+' km',history.months.length+' history observation(s)');
