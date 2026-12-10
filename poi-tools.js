(function(root){
 'use strict';
 const categories=['food','commerce','education','health','services'];
 const services=['groceries','pharmacies','schools'];
 const foodShops=new Set(['supermarket','grocery','greengrocer','convenience','food','general']);
 function classify(p){
  if(foodShops.has(p.shop))return 1;
  if(p.amenity==='pharmacy'||p.healthcare==='pharmacy')return 2;
  if(p.amenity==='school'||p.amenity==='kindergarten')return 4;
  return 0;
 }
 function dominant(counts){
  const n=counts.reduce((a,b)=>a+b,0);
  if(n<5)return null;
  const highest=Math.max(...counts),i=counts.indexOf(highest);
  return {group:highest*2>n?categories[i]:'mixed',share:highest/n};
 }
 function proximityIndex(points,distance=500){
  const buckets=new Map(),limit=distance*distance;
  for(const [x,y,mask] of points){
   if(!mask||!Number.isFinite(x)||!Number.isFinite(y))continue;
   const key=Math.floor(x/distance)+','+Math.floor(y/distance);
   if(!buckets.has(key))buckets.set(key,[]);
   buckets.get(key).push([x,y,mask]);
  }
  return (x,y)=>{
   let mask=0;
   const gx=Math.floor(x/distance),gy=Math.floor(y/distance);
   for(let dx=-1;dx<=1;dx++)for(let dy=-1;dy<=1;dy++){
    for(const [u,v,bits] of buckets.get((gx+dx)+','+(gy+dy))||[]){
     if((x-u)**2+(y-v)**2<=limit)mask|=bits;
     if(mask===7)return mask;
    }
   }
   return mask;
  }
 }
 const count=mask=>services.reduce((n,_,i)=>n+Number(Boolean(mask&(1<<i))),0);
 const api={categories,services,classify,dominant,proximityIndex,count};
 if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.POITools=api;
})(globalThis);
