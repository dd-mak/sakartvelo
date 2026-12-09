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
