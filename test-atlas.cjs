const assert=require('node:assert/strict');
const {test}=require('node:test');
const m=require('./atlas-methods.js');
const fs=require('node:fs');
test('crossing segments are clipped even when both endpoints are outside',()=>{
 const box=[0,-1,1,1];
 assert.ok(Math.abs(m.visibleLength([[-1,0],[2,0]],box)-111.19)<.02);
 assert.equal(m.visibleLength([[-2,0],[-1,0]],box),0);
 assert.equal(m.visibleLength([[-1,1],[0,1]],box),0);
});
test('recognized, missing, unsupported and legacy unresolved values have separate lengths',()=>{
 const p=m.profile();
 for(const [r,km] of [[{lit:'no'},.025],[{lit:'automatic'},.025],[{lit:'unk',litRaw:'seasonal'},.025],[{lit:'unk',litRaw:''},.05],[{lit:'unk'},.025]])m.record(p,{cls:'residential',...r},km);
 const v=p.coverage.lighting;
 assert.equal(v.usable.km,.05);assert.equal(v.missing.km,.05);assert.equal(v.other.km,.025);assert.equal(v.unresolved.km,.025);
 assert.equal(p.coverage.track_grade.eligible.ways,0);
 assert.equal(m.state({cls:'path',maxspeedRaw:''},'speed'),'na');
});
test('national snapshot and history reconcile to a single comparable baseline',()=>{
 const read=n=>JSON.parse(fs.readFileSync('data/'+n));
 const r=read('stats.json'),h=read('history.json'),meta=read('meta.json');
 assert.equal(r.updated,meta.updated);
 assert.equal(r.national.total.ways,Object.values(r.classes).reduce((a,c)=>a+c.total.ways,0));
 assert.deepEqual(h.months.find(x=>x.updated===r.updated).national,r.national);
 for(const p of [r.national,...Object.values(r.classes)])for(const v of Object.values(p.coverage)){
  assert.equal(v.eligible.ways,v.usable.ways+v.missing.ways+v.other.ways+v.unresolved.ways);
  assert.ok(Math.abs(v.eligible.km-v.usable.km-v.missing.km-v.other.km-v.unresolved.km)<1e-6);
 }
});
