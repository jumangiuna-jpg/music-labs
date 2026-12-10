'use strict';
const $=s=>document.querySelector(s),$$=s=>[...document.querySelectorAll(s)];
const I={play:'M8 5v14l11-7z',pause:'M6 19h4V5H6v14zm8-14v14h4V5h-4z',next:'M6 18l8.5-6L6 6v12zM16 6v12h2V6h-2z',prev:'M6 6h2v12H6zm3.5 6l8.5 6V6z',
shuffle:'M10.59 9.17L5.41 4 4 5.41l5.17 5.17 1.42-1.41zM14.5 4l2.04 2.04L4 18.59 5.41 20 17.96 7.46 20 9.5V4h-5.5zm.33 9.41l-1.41 1.41 3.13 3.13L14.5 20H20v-5.5l-2.04 2.04-3.13-3.13z',
rep:'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4z',
rep1:'M7 7h10v3l4-4-4-4v3H5v6h2V7zm10 10H7v-3l-4 4 4 4v-3h12v-6h-2v4zm-4-2V9h-1l-2 1v1h1.5v4H13z',
heart:'M12 21.35l-1.45-1.32C5.4 15.36 2 12.28 2 8.5 2 5.42 4.42 3 7.5 3c1.74 0 3.41.81 4.5 2.09C13.09 3.81 14.76 3 16.5 3 19.58 3 22 5.42 22 8.5c0 3.78-3.4 6.86-8.55 11.54L12 21.35z',
home:'M10 20v-6h4v6h5v-8h3L12 3 2 12h3v8z',
search:'M15.5 14h-.79l-.28-.27A6.47 6.47 0 0016 9.5 6.5 6.5 0 109.5 16c1.61 0 3.09-.59 4.23-1.57l.27.28v.79l5 4.99L20.49 19l-4.99-5zm-6 0C7.01 14 5 11.99 5 9.5S7.01 5 9.5 5 14 7.01 14 9.5 11.99 14 9.5 14z',
lib:'M20 2H8c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h12c1.1 0 2-.9 2-2V4c0-1.1-.9-2-2-2zm-2 5h-3v5.5a2.5 2.5 0 11-2.5-2.5c.57 0 1.08.19 1.5.51V5h4v2zM4 6H2v14c0 1.1.9 2 2 2h14v-2H4V6z',
plus:'M19 13h-6v6h-2v-6H5v-2h6V5h2v6h6v2z',down:'M7.41 8.59L12 13.17l4.59-4.58L18 10l-6 6-6-6 1.41-1.41z',
trash:'M6 19c0 1.1.9 2 2 2h8c1.1 0 2-.9 2-2V7H6v12zM19 4h-3.5l-1-1h-5l-1 1H5v2h14V4z',
note:'M12 3v10.55A4 4 0 1014 17V7h4V3h-6z'};
const ico=(p,s=24,x='')=>`<svg width="${s}" height="${s}" viewBox="0 0 24 24" ${x}><path d="${p}"/></svg>`;
const heart=(on,s=24)=>on?ico(I.heart,s,'style="color:#ff1744"'):ico(I.heart,s,'fill="none" stroke="currentColor" stroke-width="2"');
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const fmt=t=>{if(!isFinite(t))t=0;return (t/60|0)+':'+String(t%60|0).padStart(2,'0')};
const toast=m=>{const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.i);toast.i=setTimeout(()=>t.classList.remove('on'),2200)};

/* ---------- Base de datos local (IndexedDB) ---------- */
const db=new Promise((ok,no)=>{const r=indexedDB.open('musiclabs',1);r.onupgradeneeded=()=>r.result.createObjectStore('songs',{keyPath:'id'});r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)});
const tx=async(m,f)=>{const d=await db;return new Promise((ok,no)=>{const t=d.transaction('songs',m);const r=f(t.objectStore('songs'));t.oncomplete=()=>ok(r&&r.result);t.onerror=()=>no(t.error)})};
const put=s=>tx('readwrite',st=>st.put(s)),del=id=>tx('readwrite',st=>st.delete(id)),all=()=>tx('readonly',st=>st.getAll());

/* ---------- Estado ---------- */
let songs=[],queue=[],qi=-1,shuffle=false,repeat=0,tab='home',filter='all',url=null,lists={},seeking=false,lastSave=0;
const au=new Audio();au.preload='auto';
const cur=()=>songs.find(s=>s.id===queue[qi]);
const byTitle=()=>[...songs].sort((a,b)=>a.title.localeCompare(b.title));
const hue=s=>{let h=0;for(const c of s.artist+s.title)h=(h*31+c.charCodeAt(0))%360;return h};
const grad=s=>`linear-gradient(135deg,hsl(${hue(s)} 65% 45%),hsl(${(hue(s)+50)%360} 65% 22%))`;
const ltr=s=>esc((s.title[0]||'♪').toUpperCase());
const cv=s=>`<div class="cv" style="background:${grad(s)}">${ltr(s)}</div>`;
const art=s=>{const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');const g=x.createLinearGradient(0,0,256,256);g.addColorStop(0,`hsl(${hue(s)} 65% 45%)`);g.addColorStop(1,`hsl(${(hue(s)+50)%360} 65% 22%)`);x.fillStyle=g;x.fillRect(0,0,256,256);x.fillStyle='#fff';x.font='bold 120px sans-serif';x.textAlign='center';x.textBaseline='middle';x.fillText((s.title[0]||'♪').toUpperCase(),128,138);return c.toDataURL('image/png')};

/* ---------- Agregar archivos ---------- */
async function addFiles(files){
  let n=0;
  for(const f of files){
    if(!f.type.startsWith('audio')&&!/\.(mp3|m4a|ogg|opus|wav|flac|aac)$/i.test(f.name))continue;
    const id=f.name+'|'+f.size;
    if(songs.some(s=>s.id===id))continue;
    const base=f.name.replace(/\.[^.]+$/,'').replace(/_/g,' ').trim();
    const p=base.includes(' - ')?base.split(/ - (.+)/):['Artista desconocido',base];
    const s={id,title:(p[1]||base).trim(),artist:p[0].trim(),blob:f,fav:0,plays:0,last:0,added:Date.now()+n};
    await put(s);songs.push(s);n++;
  }
  render();toast(n?`${n} canción(es) agregada(s)`:'No se agregó nada nuevo');
}
document.addEventListener('change',e=>{if(e.target.type==='file'){const f=[...e.target.files];e.target.value='';addFiles(f)}});

/* ---------- Render ---------- */
const cards=(l,k)=>{lists[k]=l;return l.map((s,i)=>`<div class="card" data-l="${k}" data-i="${i}">${cv(s)}<b>${esc(s.title)}</b><small>${esc(s.artist)}</small></div>`).join('')};
const rows=(l,k)=>{lists[k]=l;return l.map((s,i)=>`<div class="row" data-l="${k}" data-i="${i}">${cv(s)}<div class="t"><b>${esc(s.title)}</b><small>${esc(s.artist)}</small></div><button data-a="fav" data-l="${k}" data-i="${i}">${heart(s.fav,22)}</button><button data-a="del" data-l="${k}" data-i="${i}">${ico(I.trash,20)}</button></div>`).join('')};
const empty=`<div class="empty">${ico(I.note,64)}<h2>Tu biblioteca está vacía</h2><p>Agrega canciones de tu teléfono. Se guardan dentro de la app y suenan sin internet.</p><label class="pill w">${ico(I.plus,20)} Agregar música<input type="file" multiple accept="audio/*,.mp3,.m4a,.flac,.ogg,.opus,.wav,.aac" hidden></label></div>`;
const acts=k=>`<div class="acts"><button class="pill w" data-p="play" data-l="${k}">${ico(I.play,20)} Reproducir</button><button class="pill" data-p="shuf" data-l="${k}">${ico(I.shuffle,20)} Aleatorio</button></div>`;

function render(){
  lists={};
  const played=[...songs].filter(s=>s.last).sort((a,b)=>b.last-a.last);
  $('#home').innerHTML=!songs.length?empty:
    acts('all')+
    (played.length?`<h2>Escuchar de nuevo</h2><div class="h">${cards(played.slice(0,12),'rec')}</div>`:'')+
    `<h2>Añadidas recientemente</h2><div class="h">${cards([...songs].sort((a,b)=>b.added-a.added).slice(0,12),'new')}</div>`+
    `<h2>Tus canciones</h2>`+rows(byTitle(),'all');
  let l=byTitle();
  if(filter==='fav')l=l.filter(s=>s.fav);
  if(filter==='top')l=l.filter(s=>s.plays).sort((a,b)=>b.plays-a.plays);
  $('#lib').innerHTML=!songs.length?empty:
    `<div class="chips">${[['all','Todo'],['fav','Favoritas'],['top','Más escuchadas']].map(([k,n])=>`<button class="chip${filter===k?' on':''}" data-f="${k}">${n}</button>`).join('')}</div>`+
    acts('lib')+`<h2>${l.length} canciones</h2>`+rows(l,'lib')+
    `<p class="tip">Consejo: en Chrome abre el menú ⋮ y elige «Instalar app» para usar Music Labs como aplicación, sin internet y en segundo plano.</p>`;
  search();ui();
}
function search(){
  const q=$('#q').value.trim().toLowerCase();
  const l=q?byTitle().filter(s=>(s.title+' '+s.artist).toLowerCase().includes(q)):[];
  $('#res').innerHTML=q?(l.length?rows(l,'q'):'<p class="tip">Sin resultados</p>'):'<p class="tip">Escribe para buscar en tu música.</p>';
}
$('#q').oninput=search;

/* ---------- Reproducción ---------- */
function play(list,i){queue=list.map(s=>s.id);qi=i;load(true)}
function load(auto,t=0){
  const s=cur();if(!s)return;
  if(url)URL.revokeObjectURL(url);
  url=URL.createObjectURL(s.blob);au.src=url;
  if(auto){au.play().catch(()=>{});s.plays++;s.last=Date.now();put(s)}
  else if(t)au.addEventListener('loadedmetadata',()=>au.currentTime=t,{once:true});
  meta(s);ui();
}
function next(auto){
  if(!queue.length)return;
  if(repeat===2&&auto){au.currentTime=0;au.play();return}
  if(shuffle&&queue.length>1){let n;do n=Math.random()*queue.length|0;while(n===qi);qi=n}
  else if(qi<queue.length-1)qi++;
  else if(repeat===1||!auto)qi=0;
  else{ui();return}
  load(true);
}
function prev(){if(!queue.length)return;if(au.currentTime>3)au.currentTime=0;else{qi=(qi-1+queue.length)%queue.length;load(true)}}
const toggle=()=>{if(!cur())return;au.paused?au.play():au.pause()};
au.onended=()=>next(true);
au.onplay=au.onpause=()=>ui();
au.onerror=()=>{toast('No se pudo reproducir este archivo');setTimeout(()=>next(true),800)};
au.ontimeupdate=()=>{
  const d=au.duration||0,t=au.currentTime;
  $('#bar').style.width=d?t/d*100+'%':'0';
  if(!seeking)$('#seek').value=d?t/d*1000:0;
  $('#tc').textContent=fmt(t);$('#td').textContent=fmt(d);
  if(navigator.mediaSession&&d&&isFinite(d))try{navigator.mediaSession.setPositionState({duration:d,position:Math.min(t,d),playbackRate:au.playbackRate})}catch{}
  if(Date.now()-lastSave>3000){lastSave=Date.now();const s=cur();if(s)localStorage.ml=JSON.stringify({id:s.id,t})}
};
$('#seek').oninput=e=>{seeking=true;if(au.duration)au.currentTime=e.target.value/1000*au.duration};
$('#seek').onchange=()=>seeking=false;

function ui(){
  const s=cur();
  $('#mini').classList.toggle('on',!!s);
  const pi=ico(au.paused?I.play:I.pause,28),pb=ico(au.paused?I.play:I.pause,40);
  $('#mplay').innerHTML=pi;$('#fplay').innerHTML=pb;
  $('#fsh').innerHTML=ico(I.shuffle,26);$('#fsh').classList.toggle('on-r',shuffle);
  $('#frep').innerHTML=ico(repeat===2?I.rep1:I.rep,26);$('#frep').classList.toggle('on-r',repeat>0);
  if(s){
    $('#mt').textContent=$('#ft').textContent=s.title;
    $('#ma').textContent=$('#fa').textContent=s.artist;
    $('#mcv').style.background=$('#fcv').style.background=grad(s);
    $('#mcv').textContent=$('#fcv').textContent=(s.title[0]||'♪').toUpperCase();
    $('#ffav').innerHTML=heart(s.fav,28);
    $('#full').style.background=`linear-gradient(hsl(${hue(s)} 50% 25%),#111 75%)`;
  }
  $$('.row').forEach(r=>{const x=lists[r.dataset.l]&&lists[r.dataset.l][r.dataset.i];r.classList.toggle('now',!!(x&&s&&x.id===s.id))});
}

/* ---------- Segundo plano / pantalla de bloqueo ---------- */
function meta(s){
  if(!navigator.mediaSession)return;
  navigator.mediaSession.metadata=new MediaMetadata({title:s.title,artist:s.artist,album:'Music Labs',artwork:[{src:art(s),sizes:'256x256',type:'image/png'}]});
}
if(navigator.mediaSession)[['play',()=>au.play()],['pause',()=>au.pause()],['previoustrack',prev],['nexttrack',()=>next()],['seekbackward',()=>au.currentTime-=10],['seekforward',()=>au.currentTime+=10],['seekto',e=>au.currentTime=e.seekTime]]
  .forEach(([a,f])=>{try{navigator.mediaSession.setActionHandler(a,f)}catch{}});

/* ---------- Eventos de la interfaz ---------- */
$$('[data-i]').forEach(e=>e.innerHTML=ico(I[e.dataset.i],+e.dataset.s||24));
$('main').onclick=e=>{
  const f=e.target.closest('[data-f]');if(f){filter=f.dataset.f;render();return}
  const p=e.target.closest('[data-p]');
  if(p){const l=lists[p.dataset.l]||[];if(!l.length)return;shuffle=p.dataset.p==='shuf';play(l,shuffle?Math.random()*l.length|0:0);return}
  const a=e.target.closest('[data-a]');
  if(a){const s=lists[a.dataset.l][a.dataset.i];
    if(a.dataset.a==='fav'){s.fav=s.fav?0:1;put(s);render()}
    else if(confirm('¿Eliminar "'+s.title+'" de la biblioteca?')){
      if(cur()&&cur().id===s.id){au.pause();au.removeAttribute('src');queue=[];qi=-1}
      del(s.id);songs=songs.filter(x=>x.id!==s.id);render()}
    return}
  const r=e.target.closest('[data-l]');if(r)play(lists[r.dataset.l],+r.dataset.i);
};
$$('nav button').forEach(b=>b.onclick=()=>{tab=b.dataset.t;$$('nav button').forEach(x=>x.classList.toggle('on',x===b));$$('section').forEach(x=>x.classList.toggle('on',x.id===tab))});
$('#mopen').onclick=()=>$('#full').classList.add('open');
$('#fclose').onclick=()=>$('#full').classList.remove('open');
$('#mplay').onclick=$('#fplay').onclick=toggle;
$('#mprev').onclick=$('#fprev').onclick=prev;
$('#mnext').onclick=$('#fnext').onclick=()=>next();
$('#fsh').onclick=()=>{shuffle=!shuffle;ui()};
$('#frep').onclick=()=>{repeat=(repeat+1)%3;ui()};
$('#ffav').onclick=()=>{const s=cur();if(s){s.fav=s.fav?0:1;put(s);render()}};

/* ---------- Inicio ---------- */
(async()=>{
  try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch{}
  if('serviceWorker' in navigator)navigator.serviceWorker.register('sw.js').catch(()=>{});
  songs=await all();render();
  try{const st=JSON.parse(localStorage.ml||'null');
    if(st){const l=byTitle(),i=l.findIndex(s=>s.id===st.id);if(i>=0){queue=l.map(s=>s.id);qi=i;load(false,st.t||0)}}}catch{}
})();
