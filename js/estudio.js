import {fmt} from './data.js?v=20261213b';
import {icon} from './icons.js?v=20261213b';
const $=s=>document.querySelector(s), all=s=>[...document.querySelectorAll(s)];
const pressed=(el,on)=>el.setAttribute('aria-pressed',String(on));
const n=v=>fmt.n0(v);
const glyph=path=>'<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+path+'"/></svg>';
export function mount({S,ui,tools,flight,D,stopPlay}){
 const {secuencia:seq,resumen:R,mantos}=D.meta;
 const body=document.body, narrow=matchMedia('(max-width:920px)');
 let mode='technical', panel='summary', scope='cum', open=!narrow.matches, selected='pit';
 const $sum=$('#summary');
 const series=seq.map(m=>m.carbon_t),max=Math.max(...series);
 const coal=mantos.filter(m=>m.en_pit_t);
 const flightName=on=>$('#flight').innerHTML=icon(on?'stop':'plane',18)+'<span>'+(on?'Salir del vuelo':'Vuelo 3D')+'</span>';
 flightName(false);
 $('#flight').title='Iniciar o detener el vuelo 3D';$('#flight').setAttribute('aria-label','Alternar vuelo 3D');
 const more=document.createElement('div');more.className='extra';more.innerHTML='<button id="extra-info">Datos y supuestos</button><button id="extra-shot">Guardar imagen</button>';
 $('#layers').append(more);
 $('#extra-info').onclick=()=>$('#btn-info').click();
 $('#extra-shot').onclick=()=>$('#btn-shot').click();
 $('#panel-toggle').innerHTML=glyph('M3 4h18v16H3z M9 4v16');
 $('#full').innerHTML=glyph('M9 4H4v5 M15 4h5v5 M4 15v5h5 M15 20h5v-5');
 $('#technical').insertAdjacentHTML('afterbegin',icon('layers',16));
 $('#present').insertAdjacentHTML('afterbegin',glyph('M2 4h20v13H2z M12 17v4 M8 21h8'));
 const rd=v=>v==null?'—':fmt.n2(v);
 const fields=()=>{let m=seq[ui.state-1];if(!m)return [0,0,0,null];
  return scope==='cum'?[m.acum_exc,m.acum_t,m.acum_est,m.acum_t?m.acum_est/m.acum_t:null]:[m.total,m.carbon_t,m.esteril,m.carbon_t?m.esteril/m.carbon_t:null]};
 $sum.innerHTML=`
 <div class="summary-head"><div class="eyebrow">PIT A &nbsp; / &nbsp; AÑO 1</div><h2 id="phase"></h2>
 <div class="scope"><button data-scope="cum">Acumulado</button><button data-scope="month">Solo el mes</button></div>
 <div id="metrics" aria-live="polite"></div></div>
 <div class="block"><div class="block-title">Producción de carbón <small>t / mes</small></div>
 <div class="hist">${seq.map((m,i)=>`<button data-month="${i+1}" aria-label="Mes ${i+1}, ${n(m.carbon_t)} toneladas"><strong>${n(m.carbon_t)}</strong><i style="height:${2+58*m.carbon_t/max}px"></i><span>M${i+1}</span></button>`).join('')}</div></div>
 <div class="block"><div class="block-title">Carbón por manto <small>Pit completo</small></div>
 <div class="seams">${coal.map(m=>`<button data-coal="${m.id}" title="Identificar ${m.id}"><b>${m.id}</b><span><i style="width:${100*m.en_pit_t/Math.max(...coal.map(a=>a.en_pit_t))}%;background:${m.color}"></i></span><strong>${n(m.en_pit_t)} t</strong></button>`).join('')}</div></div>`;
 function render(){
  const m=seq[ui.state-1],name=!m?'Terreno original':m.mes===1?'Descapote inicial':m.nombre.replace('Preestriping','Descapote inicial');
  $('#stage-name').textContent=m?'Mes '+m.mes+' de 6':'Topografía original';
  $('#phase').textContent=name;
  all('[data-scope]').forEach(b=>pressed(b,b.dataset.scope===scope));
  all('[data-month]').forEach(b=>pressed(b,+b.dataset.month===ui.state));
  const [exc,ton,est,ratio]=fields(),pct=ratio==null?0:Math.min(100,ratio/R.limite*100);
  $('#metrics').innerHTML=`<div class="primary">Carbón in situ<b>${n(ton)} <small>t</small></b></div>
   <div class="pair"><div>Excavación<b>${n(exc)} <small>m³</small></b></div><div>Estéril en banco<b>${n(est)} <small>m³</small></b></div></div>
   <div class="ratio"><div>Relación de descapote<b>${rd(ratio)} <small>m³/t</small></b></div><div class="meter"><i style="width:${pct}%;background:${ratio>R.limite?'#a82c22':'#177b66'}"></i></div>
   <div><small>${ratio==null?'Sin producción':ratio>R.limite?'Sobre el límite':'Bajo el límite'}</small><small>Límite ${fmt.n1(R.limite)} m³/t</small></div></div>`;
  $('#brief').innerHTML=`<div>${m?'Mes '+m.mes:'Inicio'}<b>${name}</b></div><div>Carbón acumulado<b>${n(m?.acum_t||0)} t</b></div><div>Excavación acumulada<b>${n(m?.acum_exc||0)} m³</b></div>`;
  $('#tl-read').innerHTML=`<div class="a">${m?'Mes '+m.mes+' · '+name:name}</div><div class="b">${m?n(m.carbon_t)+' t en el mes':'Antes de la excavación'}</div>`;
  $('#kpi-strip').textContent=m?'Mes '+m.mes+'  ·  '+n(m.acum_t)+' t acumuladas':'Terreno original';
  $('#scope').textContent='Pit completo';
 }
 const update=ui.update.bind(ui);ui.update=s=>{update(s);render()};
 function drawer(next){
  open=next;body.classList.toggle('closed',!open);$('#scrim').hidden=!(narrow.matches&&open);
  $('#panel-toggle').setAttribute('aria-expanded',String(open));$('#workspace').inert=!open;
  requestAnimationFrame(()=>{S.resize();if(tools.profile)tools.drawProfile()})
 }
 function show(tab){
  panel=tab;all('.pane').forEach(el=>el.hidden=el.id!==panel);
  all('[data-panel]').forEach(b=>pressed(b,b.dataset.panel===panel));
  $('#detail').innerHTML=panel==='right'?'← Resumen':icon('profile',16)+'Informe técnico';
  if(panel==='right'){ui.update(ui.state);ui.drawDepthChart()}
  drawer(true)
 }
 all('[data-panel]').forEach(b=>b.onclick=()=>show(b.dataset.panel));
 $('#detail').onclick=()=>show(panel==='right'?'summary':'right');
 $('#panel-toggle').onclick=()=>drawer(!open);
 $('#scrim').onclick=$('.dismiss').onclick=()=>drawer(false);
 narrow.addEventListener('change',()=>drawer(!narrow.matches&&mode==='technical'));
 $('#csv').onclick=()=>{
  const rows=[['Mes','Etapa','Excavación (m³)','Carbón (t)','Estéril (m³)','Carbón acumulado (t)','Excavación acumulada (m³)','RD mensual (m³/t)','RD acumulada (m³/t)'],...seq.map(m=>[m.mes,m.nombre,m.total,m.carbon_t,m.esteril,m.acum_t,m.acum_exc,m.rd,m.rd_acum])];
  const a=document.createElement('a');a.href=URL.createObjectURL(new Blob(['\ufeff'+rows.map(row=>row.map(v=>String(v??'').replace('.',',')).join(';')).join('\r\n')],{type:'text/csv;charset=utf-8'}));a.download='Pit-A_secuencia.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000)
 };
 const pause=()=>{if(flight.active)flight.stop();stopPlay()};
 const mobileClose=()=>{if(narrow.matches)drawer(false)};
 all('[data-scope]').forEach(b=>b.onclick=()=>{scope=b.dataset.scope;render()});
 all('[data-month]').forEach(b=>b.onclick=()=>{pause();ui.h.onState(+b.dataset.month);mobileClose()});
 all('.month,.stop,#play').forEach(b=>b.addEventListener('click',()=>{if(flight.active)flight.stop();mobileClose()},true));
 function markPreset(k){
  for(const mesh of S.solids.children){
   mesh.material.transparent=k==='pozos';mesh.material.opacity=k==='pozos' ? .065 : 1;mesh.material.depthWrite=k!=='pozos';
  }
  selected=k;all('[data-preset]').forEach(b=>pressed(b,b.dataset.preset===k));
  $('#legend-float').innerHTML=k==='fallas'?'<span class="it"><i class="sw" style="background:#cd463a"></i>Superficies de falla</span>':k==='pozos'?'Sondajes · 300 m por pozo':k==='custom'?'Capas personalizadas':coal.map(m=>'<span class="it"><i class="sw" style="background:'+m.color+'"></i>'+m.id+'</span>').join('');
 }
 function preset(k){
  pause();tools.setTool('identify');tools.hideIdentify();if(S.isPlan())$('#v-3d').click();
  const on={pit:['diseno','orto','avance','paredes','regional'],mantos:['orto','enpit','regional','paredes'],fallas:['trazas_fallas','fallas','regional','orto'],pozos:['pozos','regional','orto','solidos']}[k];
  for(const key of Object.keys(ui.layerDefaults))ui.setLayerChecked(key,on.includes(key));
  let x=$('#xray');x.value={pit:0,mantos:80,fallas:75,pozos:85}[k];x.oninput();
  const aspect=S.container.clientWidth/S.container.clientHeight;
  if(k==='pit')S.viewPreset('pit');
  else{
   const [center,eye]={mantos:[[-9,189,-4],[-133,270,238]],fallas:[[420,94,652],[-590,950,1770]],pozos:[[246,80,420],[-296,292,1032]]}[k];
   let t=S.controls.target.clone().set(...center),p=t.clone().set(...eye);
   p.sub(t).multiplyScalar(Math.max(1,1.13/aspect)).add(t);S.flyTo(t,p)
  }
  markPreset(k);mobileClose()
 }
 all('[data-preset]').forEach(b=>b.onclick=()=>preset(b.dataset.preset));
 $('#layers').addEventListener('input',()=>markPreset('custom'));
 all('[data-coal],[data-seam]').forEach(b=>b.onclick=()=>{preset('mantos');tools.selectSeam(b.dataset.coal||b.dataset.seam);mobileClose()});
 function change(next){
  mode=next;const p=mode==='present';history.replaceState(null,'',location.pathname+location.search+(p?'#presentacion':''));if(p){tools.setTool('identify');tools.hideIdentify()}
  body.classList.toggle('presenting',p);pressed($('#technical'),!p);pressed($('#present'),p);
  $('#brief').hidden=!p;drawer(!p&&!narrow.matches);if(!flight.active&&selected==='pit'&&!S.isPlan())requestAnimationFrame(()=>S.viewPreset('pit'))
 }
 $('#technical').onclick=()=>change('technical');$('#present').onclick=()=>change('present');
 const fs=$('#full');if(!document.fullscreenEnabled)fs.hidden=true;
 fs.onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{fs.hidden=true}};
 document.addEventListener('fullscreenchange',()=>{fs.title=document.fullscreenElement?'Salir de pantalla completa':'Pantalla completa';fs.setAttribute('aria-label',fs.title)});
 if(location.hash==='#presentacion') change('present');
 const originalStart=flight.opts.onStart,originalEnd=flight.opts.onEnd;
 flight.opts.onStart=()=>{originalStart();flightName(true);mobileClose()};
 flight.opts.onEnd=()=>{originalEnd();flightName(false);S.viewPreset('pit',false)};
 $('#flight').onclick=()=>{if(flight.active)flight.stop();else{preset('pit');flight.start()}};
 document.addEventListener('keydown',e=>{
  if(e.key==='Escape'&&narrow.matches&&open)drawer(false);
  if(e.target.closest('input,button,dialog')||e.altKey||e.ctrlKey||e.metaKey||$('#info-dialog').open)return;
  if(e.key==='ArrowLeft'||e.key==='ArrowRight'){pause();ui.h.onState(Math.min(6,Math.max(0,ui.state+(e.key==='ArrowRight'?1:-1))))}
 });
 show('summary');drawer(!narrow.matches && mode==='technical');markPreset('pit');render();
 requestAnimationFrame(()=>{S.resize();S.viewPreset('pit',false)})
}
