/* Shared analysis rules. Loaded by the atlas and the Node snapshot builder. */
(function(root,factory){
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 else root.AtlasMethods=api;
})(globalThis,()=>{
 const paved=new Set('asphalt paved concrete paving_stones sett concrete:plates concrete:lanes bricks cobblestone chipseal metal'.split(' '));
 const unpaved=new Set('unpaved gravel fine_gravel compacted dirt earth ground sand mud grass grass_paver clay laterite pebblestone woodchips rock'.split(' '));
 const groups={surface:'surface',speed:'speed',lit:'lighting',name:'name_ref',grade:'track_grade'};
 const degrees=Math.PI/180;
 function surface(v){return paved.has(v)?'paved':unpaved.has(v)?'unpaved':'unknown'}
 function bin(n){return !(n>0)?'none':n<=30?'a':n<=50?'b':n<=70?'c':'d'}
 function state(p,key){
  switch(key){
   case 'surface':return surface(p.surface)!=='unknown'?'known':p.surface?'other':'missing';
   case 'speed':return p.cls==='path'?'na':Number.isFinite(+p.speed)&&+p.speed>0?'known':rawState(p,'maxspeedRaw');
   case 'lit':return ['yes','no','automatic','limited'].includes(p.lit)?'known':rawState(p,'litRaw');
   case 'name':return p.name||p.ref?'known':'missing';
   case 'grade':return p.cls!=='track'?'na':/^g[1-5]$/.test(p.tg)?'known':rawState(p,'tracktypeRaw');
   default:throw Error('Unsupported attribute');
  }
 }
 function rawState(p,key){return !(key in p)?'unresolved':String(p[key]??'').trim()?'other':'missing'}
 function distance([x,y],[xx,yy]){
  const h=Math.sin((yy-y)*degrees/2)**2+Math.cos(y*degrees)*Math.cos(yy*degrees)*Math.sin((xx-x)*degrees/2)**2;
  return 12742*Math.asin(Math.sqrt(Math.min(1,h)));
 }
 const inside=([x,y],[w,s,e,n])=>x>=w&&x<=e&&y>=s&&y<=n;
 function segment(a,b,[w,s,e,n]){
  const [x,y]=a,dx=b[0]-x,dy=b[1]-y;
  let lo=0,hi=1;
  for(const [p,q] of [[-dx,x-w],[dx,e-x],[-dy,y-s],[dy,n-y]]){
    if(!p){if(q<0)return null;continue}
    const u=q/p;if(p<0)lo=Math.max(lo,u);else hi=Math.min(hi,u);
    if(lo>=hi)return null;
  }
  const pt=t=>[x+t*dx,y+t*dy];
  return [lo===0?a:pt(lo),hi===1?b:pt(hi)];
 }
 function visibleLength(coords,box){
  let km=0;
  for(let i=1;i<coords.length;i++){
   const a=coords[i-1],b=coords[i],c=inside(a,box)&&inside(b,box)?[a,b]:segment(a,b,box);
   if(c)km+=distance(...c);
  }
  return km;
 }
 const stat=()=>({ways:0,km:0});
 function add(o,k){o.ways++;o.km+=k}
 function profile(){return {total:stat(),coverage:Object.fromEntries(Object.values(groups).map(k=>[k,Object.fromEntries(['eligible','usable','missing','other','unresolved'].map(v=>[v,stat()]))])),surface:{},speed:{},lighting:{}}}
 function record(a,p,k){
  add(a.total,k);
  for(const [key,id] of Object.entries(groups)){
   const s=state(p,key);if(s==='na')continue;
   const v=a.coverage[id];add(v.eligible,k);add(v[s==='known'?'usable':s],k);
  }
  const speedKey=({a:'le30',b:'31_50',c:'51_70',d:'gt70',none:'unknown'})[bin(p.speed)];
  for(const [o,key] of [[a.surface,surface(p.surface)],[a.lighting,['yes','no','automatic','limited'].includes(p.lit)?p.lit:'unknown'],[a.speed,speedKey]])add(o[key]??=stat(),k);
 }
 return {groups,state,surface,bin,distance,visibleLength,profile,record};
});

/* Enhance the existing railway report after each data or language refresh. */
if(typeof document!=='undefined') document.addEventListener('DOMContentLoaded',()=>{
 const body=document.querySelector('#panel-rail .extra-tools > div');
 if(!body)return;
 const style=document.createElement('style');
 style.textContent=`
 .railMetrics{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:6px;margin:10px 0}
 .railMetrics div{border-radius:8px;padding:8px;border-top:3px solid var(--tone);background:color-mix(in srgb,var(--tone) 10%,transparent);font-size:11px;overflow-wrap:anywhere}
 .railMetrics strong{display:block;font-size:clamp(14px,4vw,18px);letter-spacing:-.4px;margin-bottom:3px}
 .railPlot{margin:14px 0;font-variant-numeric:tabular-nums}
 .railPlot summary{cursor:pointer;font-size:13px;font-weight:700}
 .railStack{display:flex;height:12px;border-radius:5px;overflow:hidden;margin:9px 0}
 .railRow{display:grid;grid-template-columns:9px 1fr auto auto;gap:6px;align-items:center;font-size:11px;padding:5px 0;border-bottom:1px solid var(--ln);overflow-wrap:anywhere}
 .railRow i{width:9px;height:9px;border-radius:3px}
 .railRow b{text-align:right;min-width:42px}
 .railStack span{transition:opacity .15s}
 `;
 document.head.append(style);
 function draw(){
  if(!body.querySelector('table')||!railDone)return;
  const ka=document.documentElement.lang==='ka',tr=(a,b)=>ka?b:a;
  const fmt=n=>n.toLocaleString(ka?'ka-GE':'en-US',{maximumFractionDigits:1});
  const dist=n=>fmt(n)+tr(' km',' კმ');
  function add(parent,tag,cls,value){
   const e=document.createElement(tag);e.className=cls;
   if(value!=null)e.textContent=value;
   parent.append(e);return e;
  }
  const groups={kind:new Map(),gauge:new Map(),electrified:new Map()};
  let total=0,powered=0,count=0;
  for(const {properties:p,geometry:g} of RAIL.features){
   if(p.railway==='subway'||p.kind==='metro')continue;
   let n=Number(p.km);
   if(p.km==null||!Number.isFinite(n)||n<0)n=g?.type==='LineString'?km(g.coordinates):g?.type==='MultiLineString'?g.coordinates.reduce((a,c)=>a+km(c),0):0;
   if(!Number.isFinite(n)||n<=0)continue;
   total+=n;count++;
   if(['contact_line','rail','yes'].includes(p.electrified))powered+=n;
   for(const [key,m] of Object.entries(groups)){
    const v=String(p[key]||'').trim();m.set(v,(m.get(v)||0)+n);
   }
  }
  if(!total)return;
  const out=document.createDocumentFragment(),cards=add(out,'div','railMetrics');
  for(const [label,value,color] of [
   [tr('Mapped length','ასახული სიგრძე'),dist(total),'#287cc1'],
   [tr('OSM ways','OSM ხაზები'),fmt(count),'#9164c7'],
   [tr('Rail + narrow gauge','რკინიგზა და ვიწროლიანდაგიანი ხაზები'),dist(groups.kind.get('active')||0),'#099687'],
   [tr('Tagged electrified','ელექტრიფიცირებული'),dist(powered),'#dc802f']
  ]){
   const card=add(cards,'div','');card.style.setProperty('--tone',color);add(card,'strong','',value);card.append(label);
  }
  const titles=body.querySelectorAll('h3');
  Object.entries(groups).forEach(([key,m],index)=>{
   const plot=add(out,'details','railPlot');plot.open=true;
   add(plot,'summary','',titles[index].textContent);
   const bar=add(plot,'div','railStack');bar.setAttribute('aria-hidden','true');
   for(const [v,n] of [...m].sort((a,b)=>b[1]-a[1])){
    const band=key==='kind'?null:RAIL_KEYS[key].find(x=>x[0]===railBucket({[key]:v},key));
    const color=band?.[1]||(Object.hasOwn(RAIL_TYPES,v)?railColor(v):'#929ba5');
    const label=!v?t('notTagged'):key==='kind'&&Object.hasOwn(RAIL_TYPES,v)?t(RAIL_TYPES[v].label):key==='electrified'&&band&&band[0]!=='other'?t(band[2]):v;
    const pct=n/total*100,share=pct<.1?'<0.1%':fmt(pct)+'%';
    const seg=add(bar,'span','');seg.style.width=pct+'%';seg.style.background=color;
    seg.title=label+' · '+dist(n)+' · '+share;
    const row=add(plot,'div','railRow');
    add(row,'i','').style.background=color;add(row,'span','',label);add(row,'span','',dist(n));add(row,'b','',share);
    row.onmouseenter=()=>{for(const s of bar.children)s.style.opacity=s===seg?'1':'.22'};
    row.onmouseleave=()=>{for(const s of bar.children)s.style.opacity='1'};
   }
  });
  body.replaceChildren(out);
 }
 new MutationObserver(draw).observe(body,{childList:true});draw();
});
