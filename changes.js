// Compare exported OSM ways by network and ID. Geometry is stored only once when unchanged.
(()=>{
 const tab=$('#tab-changes'), panel=$('#panel-changes'), colors=['#009966','#ed8609','#df354d'];
 const tr=(en,ka)=>LANG==='ka'?ka:en;
 const names=()=>[tr('Added','დამატებული'),tr('Modified','შეცვლილი'),tr('Removed','ამოღებული')];
 const num=n=>n.toLocaleString('en-US');
 const active=()=>PANEL==='changes';
 const fc=features=>({type:'FeatureCollection',features});
 const line=(coordinates,i,color)=>({type:'Feature',properties:{i,color},geometry:{type:'LineString',coordinates}});
 let rows,loading=false,error=false,network='all',enabled=[true,true,true],selected=null,filtered=[],ready=false;
 const net=k=>k==='all'?tr('All','ყველა'):k==='roads'?tr('Roads','გზები'):tr('Railways','რკინიგზა');
 function details(){
   const box=$('#delta-details');
   if(!selected){box.textContent=tr('Select a line on the map or browse the results.','აირჩიეთ ხაზი რუკაზე ან დაათვალიერეთ შედეგები.');return}
   const {before:a,after:b,previous,status,kind}=selected,p=b||a;
   const keys=[...new Set([...Object.keys(a||{}),...Object.keys(b||{})])].filter(k=>k!=='id'&&(a?.[k]||b?.[k]||k==='km'));
   const val=v=>v==null||v===''?'—':esc(v);
   box.innerHTML='<strong>'+net(kind)+' · '+names()[status]+'</strong> <a target="_blank" rel="noopener" href="https://www.openstreetmap.org/way/'+Number(p.id)+'/history">OSM '+Number(p.id)+' ↗</a>'+
   (previous?'<p>'+tr('Geometry changed. Dashed line shows 7 Dec.','გეომეტრია შეიცვალა. წყვეტილი ხაზი აჩვენებს 7 დეკემბრის მდგომარეობას.')+'</p>':'')+
   '<table><thead><tr><th>'+tr('Field','ველი')+'</th><th>07.12</th><th>27.12</th></tr></thead><tbody>'+
   keys.map(k=>'<tr class="'+(a&&b&&a[k]!==b[k]?'delta-edited':'')+'"><td>'+esc(k)+'</td><td>'+val(a?.[k])+'</td><td>'+val(b?.[k])+'</td></tr>').join('')+'</tbody></table>';
 }
 function highlight(){
   map.getSource('delta-old')?.setData(fc(selected?.previous?[line(selected.previous,0,'#805ad5')]:[]));
   map.getSource('delta-focus')?.setData(fc(selected?[line(selected.line,rows.indexOf(selected),colors[selected.status])]:[]));
 }
 function choose(row,zoom){
   selected=row;details();highlight();
   if(zoom){
     const pts=row.line.concat(row.previous||[]),xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);
     map.fitBounds([[Math.min(...xs),Math.min(...ys)],[Math.max(...xs),Math.max(...ys)]],{padding:42,maxZoom:17,duration:450});
   }
   $('#delta-details').scrollIntoView({block:'nearest'});
 }
 function draw(){
   if(!ready||!rows)return;
   if(!map.getSource('delta')){
     for(const id of ['delta','delta-old','delta-focus'])map.addSource(id,{type:'geojson',data:fc([]),tolerance:0.1});
     const layer=(id,source,width,color,paint={})=>map.addLayer({id,source,type:'line',layout:{'line-cap':'round','line-join':'round'},paint:{'line-width':width,'line-color':color,...paint}});
     layer('delta','delta',['interpolate',['linear'],['zoom'],5,2.7,14,5],['get','color']);
     layer('delta-hit','delta',12,'#000',{'line-opacity':0.001});
     layer('delta-old','delta-old',4,'#9066eb',{'line-dasharray':[2,2]});
     layer('delta-edge','delta-focus',10,'#182c46');
     layer('delta-focus','delta-focus',6,['get','color']);
   }
   map.getSource('delta').setData(fc(active()?filtered.map(r=>line(r.line,r.index,colors[r.status])):[]));highlight();
 }
 function render(){
   tab.textContent=tr('Changes','ცვლილებები');
   if(!active())return;
   const counts=[0,0,0];
   filtered=(rows||[]).filter(r=>{
     if(network!=='all'&&network!==r.kind)return false;
     counts[r.status]++;return enabled[r.status];
   });
   panel.innerHTML='<h2>OSM · '+tr('7–27 December 2026','7–27 დეკემბერი 2026')+'</h2>'+
   (!rows?(error?'<button data-action="retry">'+tr('Load failed · Retry','ჩატვირთვა ვერ მოხერხდა · თავიდან')+'</button>':tr('Loading changes…','იტვირთება ცვლილებები…')):
   '<div class="delta-net">'+['all','roads','rail'].map(k=>'<button data-net="'+k+'" aria-pressed="'+(k===network)+'">'+net(k)+'</button>').join('')+'</div>'+
   '<div class="delta-total" aria-live="polite"><b>'+num(filtered.length)+'</b> '+tr('selected ways nationwide','არჩეული გზა ქვეყნის მასშტაბით')+'</div>'+
   '<div class="delta-bar">'+counts.map((n,i)=>'<i style="background:'+colors[i]+';flex:'+n+';opacity:'+(enabled[i]?1:.16)+'"></i>').join('')+'</div>'+
   names().map((n,i)=>'<button class="delta-row" data-state="'+i+'" aria-pressed="'+enabled[i]+'"><i style="background:'+colors[i]+'"></i>'+n+'<b>'+num(counts[i])+'</b><span>'+(enabled[i]?'✓':'○')+'</span></button>').join('')+
   '<div class="delta-net"><button data-action="prev" '+(!filtered.length?'disabled':'')+'>← '+tr('Prev','წინა')+'</button><button data-action="next" '+(!filtered.length?'disabled':'')+'>'+tr('Next','შემდეგი')+' →</button><button data-action="reset">'+tr('Reset','აღდგენა')+'</button></div>'+
   '<div id="delta-details" aria-live="polite"></div><p class="note">'+tr('Counts compare saved OSM ways. Splits and reclassification can also add or remove IDs.','შედარებულია OSM-ის ჩანაწერები. დაყოფამ და კლასის შეცვლამაც შეიძლება შეცვალოს ID-ები.')+'</p>');
   if(rows)details();
 }
 async function refresh(){
   render();
   if(active()&&!rows&&!loading){
     loading=true;error=false;
     try{
       const data=JSON.parse(await dataset('changes-20261207-27.json','1'));
       if(data.length!==9048)throw Error('Incomplete changes');
       data.forEach((r,i)=>r.index=i);rows=data;
     }catch(e){error=true;console.warn(e)}
     loading=false;render();
   }
   draw();
 }
 panel.onclick=e=>{
   const b=e.target.closest('button');if(!b)return;
   const {action,net,state}=b.dataset;
   if(action==='retry'){error=false;refresh();return}
   if(action==='next'||action==='prev'){
     const idx=selected?filtered.indexOf(selected):action==='prev'?0:-1;
     choose(filtered[(idx+(action==='next'?1:-1)+filtered.length)%filtered.length],true);return;
   }
   if(net)network=net;
   if(state!=null)enabled[state]=!enabled[state];
   if(action==='reset'){network='all';enabled.fill(true);map.fitBounds(BOUNDS,{padding:30})}
   selected=null;render();draw();
   panel.querySelector(net?'[data-net="'+net+'"]':state!=null?'[data-state="'+state+'"]':'[data-action="reset"]').focus({preventScroll:true});
 };
 map.on('click','delta-hit',e=>{if(active()&&e.features?.length)choose(rows[e.features[0].properties.i],false)});
 map.on('style.load',()=>{ready=true;draw()});
 ready=!!map.getLayer('r-'+CLS[0][0]);
 window.changeView=()=>{
   document.body.classList.toggle('comparing',active());
   selected=null;
   if(ready){syncRoadVisibility();railUI();syncUrbanLayers()}
   refresh();
 };
 window.changeLanguage=render;
 render();
 if(location.hash==='#changes')setPanel('changes');
})();