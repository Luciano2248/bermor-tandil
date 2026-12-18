const $=s=>document.querySelector(s), WA='https://wa.me/5492494310064';
let catalog=[], category='Todas', limit=12, current=null;
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const status=item=>!item.enabled?'No disponible':item.status||'Consultar';
async function init(){
  try {let r=await fetch('/api/catalog',{cache:'no-store'});if(!r.ok)throw Error();let body=await r.json(); catalog=body.items;}
  catch {catalog=(await fetch('/data/catalog.json').then(r=>r.json())).map(i=>({...i,enabled:false}));$('#catalog-status').textContent='No se pudo comprobar la disponibilidad';}
  filters();render();
}
function filters(){
  const categories=['Todas',...new Set(catalog.map(i=>i.category))];
  $('#filters').innerHTML=categories.map(c=>`<button type="button" data-category="${safe(c)}" class="${c===category?'active':''}" aria-pressed="${c===category}">${safe(c)}</button>`).join('');
  $('#filters').querySelectorAll('button').forEach(b=>b.onclick=()=>{category=b.dataset.category;limit=12;filters();render();});
}
function render(){
  let q=norm($('#search').value), av=$('#availability').value;
  let result=catalog.filter(i=>(category==='Todas'||category===i.category)&&norm(i.name+' '+i.description+' '+i.category).includes(q)&&(av==='all'||(av==='available'?i.enabled:!i.enabled)));
  $('#resultcount').textContent=`${result.length} herramienta${result.length!==1?'s':''}`;
  $('#catalog-grid').innerHTML=result.slice(0,limit).map(i=>`<article class="card"><div class="cardimg">${i.image?`<img loading="lazy" src="${safe(i.image)}" alt="${safe(i.name)}" onerror="this.style.display='none'">`:'<span class="placeholder">⚒</span>'}<span class="tag ${!i.enabled?'disabled':i.status==='Disponible'?'available':''}">${safe(status(i))}</span></div><div class="cardbody"><div class="category">${safe(i.category)}</div><h3>${safe(i.name)}</h3><p>${safe(i.description)}</p><div class="price">${i.price?safe(i.price):'Precio a consultar'}</div><button class="btn yellow" data-quote="${safe(i.id)}" ${!i.enabled?'disabled':''}>${i.enabled?'Consultar alquiler ↗':'No disponible'}</button>${i.source?`<a class="source" href="${safe(i.source)}" target="_blank" rel="noopener">Ver publicación original</a>`:''}</div></article>`).join('')||'<div class="empty">No encontramos herramientas con esos filtros.</div>';
  $('#showMore').hidden=result.length<=limit;
  document.querySelectorAll('[data-quote]').forEach(b=>b.onclick=()=>openQuote(b.dataset.quote));
}
function openQuote(id){current=catalog.find(i=>i.id===id);if(!current?.enabled)return;$('#quote-name').textContent=current.name;let f=$('#quote-form');f.reset();let now=new Date();now.setMinutes(now.getMinutes()-now.getTimezoneOffset());let today=now.toISOString().slice(0,10);f.start.min=f.end.min=today;f.start.value=f.end.value=today;$('#quote').showModal();}
$('#quote-form').start.onchange=e=>{let f=$('#quote-form');f.end.min=e.target.value;if(f.end.value<e.target.value)f.end.value=e.target.value};
$('#quote-form').onsubmit=e=>{e.preventDefault();if(!current?.enabled)return;let f=new FormData(e.target);if(f.get('end')<f.get('start'))return;let msg=`Hola BerMor! Quiero consultar por el alquiler de ${current.name}.\nNombre: ${f.get('name')}\nDesde: ${f.get('start')}\nHasta: ${f.get('end')}\nModalidad: ${f.get('delivery')}\n${f.get('notes')?'Comentario: '+f.get('notes'):''}\n¿Me confirman disponibilidad y precio?`;window.open(WA+'?text='+encodeURIComponent(msg),'_blank','noopener');$('#quote').close()};
$('.close').onclick=()=>$('#quote').close();$('#quote').onclick=e=>{if(e.target===$('#quote'))$('#quote').close()};
$('#search').oninput=()=>{limit=12;render()};$('#availability').onchange=()=>{limit=12;render()};$('#showMore').onclick=()=>{limit+=12;render()};
$('.mobile-menu').onclick=()=>{let nav=$('nav');nav.classList.toggle('open');$('.mobile-menu').setAttribute('aria-expanded',nav.classList.contains('open'))};document.querySelectorAll('nav a').forEach(a=>a.onclick=()=>{$('nav').classList.remove('open');$('.mobile-menu').setAttribute('aria-expanded','false')});
init();

