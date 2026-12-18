const $=s=>document.querySelector(s);
let items=[],configured=false,busy=false;
const safe=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const norm=s=>String(s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
async function api(body){let r=await fetch('/api/catalog',body?{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)}:{cache:'no-store'});let data=await r.json();if(!r.ok)throw new Error(data.error||'No se pudo completar la operación.');return data}
async function load(){try{let state=await api();items=state.items;configured=state.configured;if(state.authenticated)dashboard();else login()}catch(e){$('#loading').textContent='No pudimos conectar con el servidor. '+e.message}}
function login(){$('#loading').hidden=true;$('#dashboard').hidden=true;$('#logout').hidden=true;$('#login').hidden=false}
function dashboard(){$('#loading').hidden=true;$('#login').hidden=true;$('#dashboard').hidden=false;$('#logout').hidden=false;$('#setup').hidden=configured;$('#create').disabled=!configured;render()}
function render(){
 $('#total').textContent=items.length;$('#enabled').textContent=items.filter(i=>i.enabled).length;$('#disabled').textContent=items.filter(i=>!i.enabled).length;
 let text=norm($('#admin-search').value),filter=$('#filter').value;
 $('#categories').innerHTML=[...new Set(items.map(i=>i.category))].map(c=>`<option value="${safe(c)}"></option>`).join('');
 $('#rows').innerHTML=items.filter(i=>norm(i.name+' '+i.category).includes(text)&&(filter==='all'||String(i.enabled)===filter)).map(i=>`<tr><td><div class="toolcell">${i.image?`<img src="${safe(i.image)}" alt="" loading="lazy">`:'<span class="placeholder">⚒</span>'}<b>${safe(i.name)}</b></div></td><td>${safe(i.category)}</td><td><span class="tag ${!i.enabled?'disabled':i.status==='Disponible'?'available':''}">${safe(i.enabled?i.status:'No disponible')}</span></td><td><button class="switch" role="switch" aria-label="Habilitar ${safe(i.name)}" aria-checked="${i.enabled}" data-toggle="${safe(i.id)}" ${configured&&!busy?'':'disabled'}></button></td><td><button class="editbtn" data-edit="${safe(i.id)}" ${configured?'':'disabled'}>Editar</button></td></tr>`).join('')||'<tr><td colspan="5">No se encontraron herramientas.</td></tr>';
 document.querySelectorAll('[data-toggle]').forEach(b=>b.onclick=()=>toggle(b.dataset.toggle));
 document.querySelectorAll('[data-edit]').forEach(b=>b.onclick=()=>openEdit(b.dataset.edit));
}
async function toggle(id){if(busy)return;let item=items.find(i=>i.id===id);busy=true;render();$('#msg').textContent='Guardando…';try{let r=await api({action:'toggle',id,enabled:!item.enabled});items=r.items;$('#msg').textContent='Disponibilidad actualizada.'}catch(e){$('#msg').textContent=e.message}finally{busy=false;render()}}
function openEdit(id){let i=items.find(i=>i.id===id)||{id:'',name:'',category:'',description:'',image:'',source:'',price:'',status:'Consultar',enabled:true};let f=$('#edit-form');f.reset();for(let [k,v] of Object.entries(i)){if(f.elements[k]){if(k==='enabled')f.elements[k].checked=v;else f.elements[k].value=v}}$('#edit-title').textContent=id?'Editar herramienta':'Nueva herramienta';$('#remove').hidden=!id;$('#edit-error').textContent='';$('#edit').showModal()}
$('#login-form').onsubmit=async e=>{e.preventDefault();$('#login-error').textContent='';let btn=e.target.querySelector('button');btn.disabled=true;try{await api({action:'login',password:new FormData(e.target).get('password')});e.target.reset();await load()}catch(err){$('#login-error').textContent=err.message}finally{btn.disabled=false}};
$('#logout').onclick=async()=>{await api({action:'logout'});login()};
$('#admin-search').oninput=render;$('#filter').onchange=render;
$('#create').onclick=()=>openEdit('');
$('.close').onclick=()=>$('#edit').close();
$('#edit-form').onsubmit=async e=>{e.preventDefault();let f=new FormData(e.target),item=Object.fromEntries(f.entries());item.enabled=f.has('enabled');let btn=e.target.querySelector('[type=submit]');btn.disabled=true;try{let r=await api({action:'update',item});items=r.items;render();$('#edit').close();$('#msg').textContent='Cambios guardados.'}catch(err){$('#edit-error').textContent=err.message}finally{btn.disabled=false}};
$('#remove').onclick=async()=>{let id=$('#edit-form').elements.id.value;if(!confirm('¿Eliminar definitivamente esta herramienta del catálogo?'))return;try{let r=await api({action:'delete',id});items=r.items;render();$('#edit').close();$('#msg').textContent='Herramienta eliminada.'}catch(err){$('#edit-error').textContent=err.message}};
load();
