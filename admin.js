const K={p:'dbx_admin_products',c:'dbx_admin_categories',o:'dbx_admin_orders'};
const defaults=['فنی و مهندسی','پزشکی و علوم سلامت','مدیریت و اقتصاد','علوم انسانی و اجتماعی','علوم پایه','علوم تربیتی','هنر و معماری','کشاورزی و محیط زیست','پاورپوینت','کتاب و جزوه','پژوهش و مقاله'];
const samples=[{id:'s1',name:'قالب حرفه‌ای دفاع پایان‌نامه',category:'پاورپوینت',field:'همه رشته‌ها',price:'',status:'پیش‌نویس',description:'نمونه نمایشی؛ فایل واقعی هنوز اضافه نشده است.'},{id:'s2',name:'راهنمای روش تحقیق',category:'پژوهش و مقاله',field:'مدیریت و اقتصاد',price:'',status:'پیش‌نویس',description:'نمونه نمایشی؛ محتوای واقعی باید اضافه شود.'},{id:'s3',name:'مجموعه جزوات دانشگاهی',category:'کتاب و جزوه',field:'علوم پایه',price:'',status:'پیش‌نویس',description:'نمونه نمایشی؛ فایل واقعی هنوز اضافه نشده است.'}];
const read=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
let products=read(K.p,samples),cats=read(K.c,defaults),orders=read(K.o,[]);
const $=id=>document.getElementById(id),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function save(){localStorage.setItem(K.p,JSON.stringify(products));localStorage.setItem(K.c,JSON.stringify(cats));localStorage.setItem(K.o,JSON.stringify(orders))}
function toast(s){$('toast').textContent=s;$('toast').classList.add('show');setTimeout(()=>$('toast').classList.remove('show'),2200)}
function go(v){document.querySelectorAll('.view').forEach(x=>x.classList.toggle('active',x.id===v));document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x.dataset.view===v));$('title').textContent=({overview:'نمای کلی',products:'محصولات',categories:'دسته‌بندی‌ها',orders:'سفارش‌ها'})[v];$('sidebar').classList.remove('open');render()}
document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>go(b.dataset.view));
document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
$('menu').onclick=()=>$('sidebar').classList.toggle('open');
document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
function pill(s){return `<span class="pill ${s==='فعال'||s==='تکمیل‌شده'?'ok':s==='ناموجود'||s==='لغوشده'?'no':''}">${esc(s||'جدید')}</span>`}
function render(){
$('nProducts').textContent=products.length;$('nOrders').textContent=orders.length;$('nPending').textContent=orders.filter(o=>['جدید','در حال بررسی'].includes(o.status)).length;$('nCats').textContent=cats.length;$('badge').textContent=orders.filter(o=>o.status==='جدید').length;
$('recent').innerHTML=[...orders].slice(-5).reverse().map(o=>`<tr><td>${esc(o.name)}</td><td>${esc(o.service)}</td><td>${new Date(o.createdAt).toLocaleDateString('fa-IR')}</td><td>${pill(o.status)}</td></tr>`).join('');$('recentEmpty').hidden=orders.length>0;
$('pCat').innerHTML='<option value="all">همه دسته‌ها</option>'+cats.map(c=>`<option>${esc(c)}</option>`).join('');
$('productForm').elements.category.innerHTML=cats.map(c=>`<option>${esc(c)}</option>`).join('');
const term=$('pSearch').value.toLocaleLowerCase('fa'),cat=$('pCat').value;
const ps=products.filter(p=>(p.name+' '+p.field).toLocaleLowerCase('fa').includes(term)&&(cat==='all'||p.category===cat));
$('pTable').innerHTML=ps.map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.category)}</td><td>${esc(p.field)}</td><td>${p.price?Number(p.price).toLocaleString('fa-IR')+' تومان':'تعیین نشده'}</td><td>${pill(p.status)}</td><td><button class="action" data-edit="${esc(p.id)}">ویرایش</button><button class="delete" data-del="${esc(p.id)}">حذف</button></td></tr>`).join('');$('pEmpty').hidden=ps.length>0;
$('catList').innerHTML=cats.map(c=>`<div class="category"><span>${esc(c)}</span><button data-catdel="${esc(c)}">حذف</button></div>`).join('');
const ot=$('oSearch').value.toLocaleLowerCase('fa'),st=$('oStatus').value;
const os=orders.filter(o=>(o.name+' '+o.contact).toLocaleLowerCase('fa').includes(ot)&&(st==='all'||o.status===st));
$('oTable').innerHTML=os.map(o=>`<tr><td>${esc(o.name)}</td><td>${esc(o.contact)}</td><td>${esc(o.service)}</td><td>${new Date(o.createdAt).toLocaleDateString('fa-IR')}</td><td><select data-status="${esc(o.id)}">${['جدید','در حال بررسی','تکمیل‌شده','لغوشده'].map(s=>`<option ${o.status===s?'selected':''}>${s}</option>`).join('')}</select></td><td><button class="action" data-detail="${esc(o.id)}">مشاهده</button></td></tr>`).join('');$('oEmpty').hidden=os.length>0;
}
$('add').onclick=()=>openProduct();function openProduct(p){const f=$('productForm');f.reset();f.elements.id.value=p?.id||'';f.elements.name.value=p?.name||'';f.elements.category.value=p?.category||cats[0];f.elements.field.value=p?.field||'';f.elements.price.value=p?.price||'';f.elements.status.value=p?.status||'پیش‌نویس';f.elements.description.value=p?.description||'';$('modalTitle').textContent=p?'ویرایش محصول':'افزودن محصول';$('productModal').showModal()}
$('productForm').onsubmit=e=>{e.preventDefault();const f=e.target,p={id:f.elements.id.value||'p'+Date.now(),name:f.elements.name.value.trim(),category:f.elements.category.value,field:f.elements.field.value,price:f.elements.price.value,status:f.elements.status.value,description:f.elements.description.value};const i=products.findIndex(x=>x.id===p.id);if(i<0)products.push(p);else products[i]=p;save();$('productModal').close();render();toast('محصول ذخیره شد.')};
$('pTable').onclick=e=>{const edit=e.target.closest('[data-edit]'),del=e.target.closest('[data-del]');if(edit)openProduct(products.find(p=>p.id===edit.dataset.edit));if(del&&confirm('محصول حذف شود؟')){products=products.filter(p=>p.id!==del.dataset.del);save();render();toast('محصول حذف شد.')}};
$('catForm').onsubmit=e=>{e.preventDefault();const n=e.target.elements.name.value.trim();if(!n||cats.includes(n)){toast('نام دسته‌بندی تکراری یا خالی است.');return}cats.push(n);e.target.reset();save();render();toast('دسته‌بندی اضافه شد.')};
$('catList').onclick=e=>{const b=e.target.closest('[data-catdel]');if(!b)return;const n=b.dataset.catdel;if(products.some(p=>p.category===n)){toast('ابتدا محصولات این دسته را منتقل کنید.');return}if(confirm('دسته‌بندی حذف شود؟')){cats=cats.filter(c=>c!==n);save();render()}};
$('oTable').onchange=e=>{const s=e.target.closest('[data-status]');if(!s)return;const o=orders.find(x=>x.id===s.dataset.status);if(o){o.status=s.value;save();render();toast('وضعیت سفارش به‌روزرسانی شد.')}};
$('oTable').onclick=e=>{const b=e.target.closest('[data-detail]');if(!b)return;const o=orders.find(x=>x.id===b.dataset.detail);$('detail').innerHTML=Object.entries(o).filter(([k])=>k!=='id').map(([k,v])=>`<p><b>${esc(k)}:</b> ${esc(v)}</p>`).join('');$('detailModal').showModal()};
$('clear').onclick=()=>{if(confirm('همه سفارش‌های آزمایشی پاک شوند؟')){orders=[];save();render();toast('سفارش‌ها پاک شدند.')}};
['pSearch','pCat','oSearch','oStatus'].forEach(id=>$(id).addEventListener('input',render));
/* Bridge for later backend integration; the current public form does not call this function. */
window.addDemoOrder=o=>{orders.push({...o,id:'o'+Date.now(),createdAt:new Date().toISOString(),status:'جدید'});save();render()};
render();