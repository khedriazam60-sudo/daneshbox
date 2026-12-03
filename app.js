let products = Array.from(document.querySelectorAll('.product-card'));
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const emptyState = document.getElementById('emptyState');
const menu = document.querySelector('.nav nav');
let selectedField = 'all';
const CART_KEY='daneshbox_cart_v1';
let cart=(()=>{try{const v=JSON.parse(localStorage.getItem(CART_KEY)||'[]');return Array.isArray(v)?v:[]}catch{return[]}})();
function saveCart(){localStorage.setItem(CART_KEY,JSON.stringify(cart));renderCart()}
function renderCart(){const count=document.getElementById('dbxCartCount'),list=document.getElementById('dbxCartItems'),total=document.getElementById('dbxCartTotal');if(!count||!list||!total)return;count.textContent=String(cart.reduce((n,x)=>n+x.quantity,0));list.innerHTML=cart.length?cart.map(x=>'<div class="dbx-cart-item"><div><b>'+escapeHTML(x.title)+'</b><small>'+money(x.price)+' × '+x.quantity+'</small></div><div class="dbx-cart-actions"><button type="button" data-dec="'+escapeHTML(x.id)+'">−</button><button type="button" data-inc="'+escapeHTML(x.id)+'">+</button><button type="button" data-remove="'+escapeHTML(x.id)+'">حذف</button></div></div>').join(''):'<p class="dbx-cart-empty">سبد خرید شما خالی است.</p>';total.textContent=money(cart.reduce((n,x)=>n+x.price*x.quantity,0));list.querySelectorAll('[data-inc]').forEach(b=>b.onclick=()=>changeCart(b.dataset.inc,1));list.querySelectorAll('[data-dec]').forEach(b=>b.onclick=()=>changeCart(b.dataset.dec,-1));list.querySelectorAll('[data-remove]').forEach(b=>b.onclick=()=>{cart=cart.filter(x=>x.id!==b.dataset.remove);saveCart()})}
function changeCart(id,d){const x=cart.find(y=>y.id===id);if(!x)return;x.quantity+=d;if(x.quantity<1)cart=cart.filter(y=>y.id!==id);saveCart()}
function addToCart(p){const x=cart.find(y=>y.id===p.id);if(x)x.quantity++;else cart.push({...p,quantity:1});saveCart();document.getElementById('dbxCartDialog')?.showModal()}
document.getElementById('dbxCartButton')?.addEventListener('click',()=>document.getElementById('dbxCartDialog')?.showModal());
document.getElementById('dbxCartClose')?.addEventListener('click',()=>document.getElementById('dbxCartDialog')?.close());
document.getElementById('dbxCartContinue')?.addEventListener('click',()=>document.getElementById('dbxCartDialog')?.close());
document.getElementById('dbxCheckoutClose')?.addEventListener('click',()=>document.getElementById('dbxCheckoutDialog')?.close());
document.getElementById('dbxCheckoutStart')?.addEventListener('click',async()=>{
  if(!cart.length){alert('سبد خرید خالی است.');return;}
  if(!window.supabase?.createClient){alert('اتصال فروشگاه در دسترس نیست؛ صفحه را تازه‌سازی کنید.');return;}
  const client=window.supabase.createClient(DB_URL,DB_KEY);
  const {data:{session}}=await client.auth.getSession();
  if(!session?.access_token){
    document.getElementById('dbxCartDialog')?.close();
    document.getElementById('dbxAccountButton')?.click();
    return;
  }
  document.getElementById('dbxCartDialog')?.close();
  document.getElementById('dbxCheckoutMessage').textContent='';
  document.getElementById('dbxCheckoutDialog')?.showModal();
});
document.getElementById('dbxCheckoutForm')?.addEventListener('submit',async event=>{
  event.preventDefault();
  const form=event.currentTarget;
  if(!form.reportValidity()||!cart.length)return;
  const button=form.querySelector('button[type="submit"]');
  const message=document.getElementById('dbxCheckoutMessage');
  const values=Object.fromEntries(new FormData(form).entries());
  button.disabled=true;
  button.textContent='در حال ثبت سفارش...';
  message.textContent='';
  try{
    const client=window.supabase.createClient(DB_URL,DB_KEY);
    const {data:{session}}=await client.auth.getSession();
    if(!session?.access_token)throw new Error('نشست شما منقضی شده است؛ دوباره وارد حساب شوید.');
    const response=await fetch('https://xurcbsfxtzlzqgwwglkc.supabase.co/functions/v1/create-product-order',{
      method:'POST',
      headers:{'Content-Type':'application/json','apikey':DB_KEY,'Authorization':'Bearer '+session.access_token},
      body:JSON.stringify({
        customer_name:values.customer_name,
        customer_phone:values.customer_phone,
        customer_note:values.customer_note,
        items:cart.map(item=>({id:item.id,quantity:item.quantity}))
      })
    });
    const result=await response.json();
    if(!response.ok)throw new Error(result.error||'ثبت سفارش ناموفق بود.');
    if(!result.payment_url)throw new Error('نشانی پرداخت از زرین‌پال دریافت نشد.');
    cart=[];
    saveCart();
    form.reset();
    message.textContent='در حال انتقال به درگاه امن زرین‌پال برای سفارش '+result.order_number+'...';
    message.className='dbx-checkout-result success';
    button.textContent='در حال انتقال به درگاه...';
    window.location.assign(result.payment_url);
  }catch(error){
    message.textContent=error.message||'خطا در ثبت سفارش.';
    message.className='dbx-checkout-result error';
    button.disabled=false;
    button.textContent='ثبت سفارش و دریافت شماره پیگیری';
  }
});

document.getElementById('dbxProductClose')?.addEventListener('click',()=>document.getElementById('dbxProductDialog')?.close());
function openProductDetails(product) {
  const dialog = document.getElementById('dbxProductDialog');
  const panel = document.getElementById('dbxProductDetail');
  if (!dialog || !panel || !product) return;
  const category = Array.isArray(product.categories) ? product.categories[0] : product.categories;
  panel.replaceChildren();
  if (product.file_path || product.external_file_url) {
    const fileCard = document.createElement('div');
    fileCard.className = 'dbx-file-product-visual';
    const ext = product.file_path ? (product.file_path.split('.').pop() || 'FILE').toUpperCase() : 'LINK';
    fileCard.innerHTML = '<span class="dbx-file-icon">↓</span><strong>فایل دیجیتال پیوست‌شده</strong><small>' + escapeHTML(ext) + ' · فایل آماده فروش</small>';
    panel.append(fileCard);
  } else if (product.cover_image_url) {
    const image = document.createElement('img');
    image.src = product.cover_image_url;
    image.alt = product.title || 'تصویر محصول';
    image.loading = 'lazy';
    panel.append(image);
  }
  const tag = document.createElement('span');
  tag.className = 'tag';
  tag.textContent = category?.name || 'محصول آموزشی';
  const title = document.createElement('h2');
  title.textContent = product.title || 'جزئیات محصول';
  const description = document.createElement('p');
  description.textContent = product.description || 'برای این محصول توضیحات بیشتری ثبت نشده است.';
  const meta = document.createElement('p');
  meta.className = 'dbx-product-meta';
  meta.textContent = [product.field_of_study, product.product_type].filter(Boolean).join(' · ');
  if (product.file_path || product.external_file_url) {
    const fileNote = document.createElement('p');
    fileNote.className = 'dbx-file-availability';
    fileNote.textContent = 'این محصول شامل فایل دیجیتال است.';
    panel.append(fileNote);
  }
  const price = document.createElement('strong');
  price.className = 'dbx-product-detail-price';
  price.textContent = Number(product.price) > 0 ? money(product.price) : 'قیمت هنوز تعیین نشده است';
  panel.append(tag,title,description,meta,price);
  dialog.showModal();
}


function filterProducts() {
  products = Array.from(document.querySelectorAll('.product-card'));
  const term = searchInput.value.trim().toLocaleLowerCase('fa');
  const category = categoryFilter.value;
  let visible = 0;
  products.forEach((card) => {
    const haystack = (card.dataset.search + ' ' + card.innerText).toLocaleLowerCase('fa');
    const matchesText = !term || haystack.includes(term);
    const matchesCategory = category === 'all' || card.dataset.category === category;
    const matchesField = selectedField === 'all' || card.dataset.field === selectedField || card.dataset.field === 'all';
    card.hidden = !(matchesText && matchesCategory && matchesField);
    if (!card.hidden) visible++;
  });
  emptyState.hidden = visible !== 0;
}
searchInput.addEventListener('input', filterProducts);
categoryFilter.addEventListener('change', filterProducts);

document.querySelectorAll('.field-card[data-field]').forEach((link) => {
  link.addEventListener('click', () => {
    selectedField = link.dataset.field || 'all';
    searchInput.value = '';
    categoryFilter.value = 'all';
    filterProducts();
  });
});
document.querySelectorAll('.nav nav a').forEach((link) => link.addEventListener('click', () => menu.classList.remove('open')));
document.getElementById('menuToggle').addEventListener('click', () => {
  const isOpen = menu.classList.toggle('open');
  document.getElementById('menuToggle').setAttribute('aria-expanded', String(isOpen));
});

const ORDER_ENDPOINT = 'https://xurcbsfxtzlzqgwwglkc.supabase.co/functions/v1/submit-order';
const form = document.getElementById('customOrderForm');
const submitButton = form.querySelector('button[type="submit"]');
const message = document.getElementById('formMessage');

// Until private file storage is configured, do not imply that attachments are uploaded.
const uploadLabel = form.querySelector('.upload-label');
if (uploadLabel) {
  uploadLabel.innerHTML = 'بارگذاری فایل در مرحله بعد فعال می‌شود؛ فعلاً مشخصات و شرح درخواست ثبت می‌شود.';
  uploadLabel.classList.remove('upload-label');
}
const note = form.querySelector('.form-note');
if (note) note.textContent = 'درخواست شما در پایگاه داده ثبت می‌شود و در پنل مدیریت قابل مشاهده خواهد بود.';

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  if (!form.reportValidity()) return;
  const payload = Object.fromEntries(new FormData(form).entries());
  delete payload.attachment;
  submitButton.disabled = true;
  submitButton.textContent = 'در حال ثبت درخواست...';
  message.textContent = '';
  try {
    const response = await fetch(ORDER_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.error || 'ثبت درخواست ناموفق بود.');
    message.textContent = `درخواست شما با شماره ${result.order_number} ثبت شد. کارشناسان ما آن را بررسی می‌کنند.`;
    message.style.color = '#18794e';
    form.reset();
  } catch (error) {
    message.textContent = error.message || 'ارتباط با سرور برقرار نشد. لطفاً دوباره تلاش کنید.';
    message.style.color = '#b42318';
  } finally {
    submitButton.disabled = false;
    submitButton.innerHTML = 'ثبت درخواست <b>←</b>';
  }
});

const DB_URL = 'https://xurcbsfxtzlzqgwwglkc.supabase.co';
const DB_KEY = 'sb_publishable_zNm0NqloNGzdojnqcJJT6A_EkJ7wW2D';
const escapeHTML = value => String(value ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const money = value => new Intl.NumberFormat('fa-IR').format(Number(value || 0)) + ' تومان';
renderCart();

async function loadPublicCatalog() {
  try {
    if (!window.supabase?.createClient) throw new Error('Supabase client library is not loaded.');
    const client = window.supabase.createClient(DB_URL, DB_KEY);
    const [categoryResult, productResult] = await Promise.all([
      client.from('categories').select('id,name,slug,sort_order').eq('is_active', true).order('sort_order'),
      client.from('products').select('id,title,description,field_of_study,price,compare_at_price,cover_image_url,product_type,file_path,file_storage,external_file_url,categories(name,slug)').eq('is_published', true).order('created_at', {ascending:false})
    ]);
    if (categoryResult.error) throw categoryResult.error;
    if (productResult.error) throw productResult.error;
    if (categoryResult.data?.length) {
      categoryFilter.innerHTML = '<option value="all">همه دسته‌ها</option>' +
        categoryResult.data.map(c => '<option value="' + escapeHTML(c.slug) + '">' + escapeHTML(c.name) + '</option>').join('');
    }
    const grid = document.getElementById('productGrid');
    const liveProducts = productResult.data || [];
    if (liveProducts.length) {
      grid.innerHTML = '';
      const cards = liveProducts.map(p => {
        const cat = Array.isArray(p.categories) ? p.categories[0] : p.categories;
        const attachedFile = Boolean(p.file_path || p.external_file_url);
        const ext = p.file_path ? (p.file_path.split('.').pop() || 'FILE').toUpperCase() : 'LINK';
        const image = attachedFile
          ? '<div class="dbx-file-product-cover"><span class="dbx-file-icon">↓</span><strong>فایل قابل خرید</strong><small>' + escapeHTML(ext) + ' · فایل دیجیتال</small></div>'
          : p.cover_image_url
            ? '<img src="' + escapeHTML(p.cover_image_url) + '" alt="' + escapeHTML(p.title) + '" loading="lazy">'
            : '<div class="product-cover cover-gold"><span>DANESHBOX</span><strong>' + escapeHTML((p.title || 'PRODUCT').slice(0,42)) + '</strong><small>محصول دیجیتال</small></div>';
        const price = Number(p.price) > 0 ? money(p.price) : 'برای اطلاع از قیمت تماس بگیرید';
        const oldPrice = Number(p.compare_at_price) > Number(p.price) ? '<del>' + money(p.compare_at_price) + '</del>' : '';
        return '<article class="product-card" data-category="' + escapeHTML(cat?.slug || '') + '" data-field="all" data-search="' + escapeHTML([p.title,p.description,p.field_of_study,cat?.name].join(' ')) + '">' +
          image + '<div class="product-info"><span class="tag">' + escapeHTML(cat?.name || 'محصول') + '</span><h3>' + escapeHTML(p.title) + '</h3><p>' + escapeHTML(p.description || p.field_of_study || 'محصول آموزشی و دانشگاهی') + '</p><div class="product-bottom"><b>' + price + oldPrice + '</b><div class="dbx-product-actions"><button class="dbx-view-product" type="button" data-view-product="' + escapeHTML(p.id) + '">جزئیات</button><button class="dbx-add-cart" type="button" data-add-cart="' + escapeHTML(p.id) + '">افزودن به سبد</button></div></div></div></article>';
      }).join('');
      grid.insertAdjacentHTML('afterbegin', cards);
      grid.querySelectorAll('[data-view-product]').forEach(b=>b.addEventListener('click',()=>{const p=liveProducts.find(x=>x.id===b.dataset.viewProduct);openProductDetails(p);}));
      grid.querySelectorAll('[data-add-cart]').forEach(b=>b.addEventListener('click',()=>{const p=liveProducts.find(x=>x.id===b.dataset.addCart);if(!p)return;if(Number(p.price)<=0){alert('ابتدا قیمت این محصول را در پنل مدیریت تعیین کنید.');return;}addToCart({id:p.id,title:p.title,price:Number(p.price)});}));
    }
    filterProducts();
  } catch (error) {
    console.warn('DANESHBOX public catalog could not load:', error.message || error);
  }
}
loadPublicCatalog();

window.filterProducts = filterProducts;


(() => {
  const url = new URL(window.location.href);
  const payment = url.searchParams.get("payment");
  if (!payment) return;
  const order = url.searchParams.get("order");
  const messages = {
    success: "پرداخت با موفقیت تأیید شد." + (order ? " شماره سفارش: " + order : ""),
    cancelled: "پرداخت لغو شد؛ سفارش در وضعیت پرداخت ناموفق قرار گرفت.",
    failed: "زرین‌پال پرداخت را تأیید نکرد. در صورت کسر وجه، با پشتیبانی تماس بگیرید.",
    verification_error: "تأیید پرداخت موقتاً با خطا روبه‌رو شد. از پرداخت مجدد خودداری کنید و با پشتیبانی تماس بگیرید.",
    configuration_error: "تنظیمات درگاه کامل نیست.",
    not_found: "سفارش مرتبط با این تراکنش پیدا نشد.",
    invalid: "اطلاعات بازگشت از درگاه معتبر نیست."
  };
  window.setTimeout(() => window.alert(messages[payment] || "وضعیت پرداخت مشخص نیست."), 250);
  url.searchParams.delete("payment");
  url.searchParams.delete("order");
  window.history.replaceState({}, "", url.pathname + url.search + url.hash);
})();


/* Public academic library and contribution form */
(async function initAcademicLibrary(){
 const list=document.getElementById('academicWorksList');
 const form=document.getElementById('academicSubmissionForm');
 if(!list||!form||!window.supabase?.createClient)return;
 const client=window.supabase.createClient(DB_URL,DB_KEY);
 const labels={thesis:'پایان‌نامه',article:'مقاله',project:'پروژه'};
 let works=[];
 const render=()=>{
  const q=(document.getElementById('academicSearch')?.value||'').trim().toLocaleLowerCase('fa');
  const type=document.getElementById('academicTypeFilter')?.value||'all';
  const filtered=works.filter(w=>(type==='all'||w.submission_type===type)&&[w.title,w.field_of_study,w.keywords,w.abstract].join(' ').toLocaleLowerCase('fa').includes(q));
  list.innerHTML=filtered.length?filtered.map(w=>'<article class="academic-work-card"><div class="academic-work-meta"><span>'+escapeHTML(labels[w.submission_type]||'اثر علمی')+'</span><small>'+escapeHTML(w.field_of_study||'')+'</small></div><h3>'+escapeHTML(w.title)+'</h3><p>'+escapeHTML(w.abstract)+'</p><div class="academic-work-foot"><span>نویسنده: '+escapeHTML(w.author_name)+'</span>'+(w.degree_level?'<span>'+escapeHTML(w.degree_level)+'</span>':'')+'</div>'+(w.keywords?'<div class="academic-keywords">'+escapeHTML(w.keywords)+'</div>':'')+(w.source_url?'<a class="academic-source-link" href="'+escapeHTML(w.source_url)+'" target="_blank" rel="noopener noreferrer">مشاهده منبع و متن اصلی ↗</a>':'')+'</article>').join(''):'<div class="academic-empty">اثری با این عبارت پیدا نشد.</div>';
 };
 try{
  const {data,error}=await client.from('academic_submissions').select('id,submission_type,title,author_name,field_of_study,degree_level,abstract,keywords,source_url,created_at').eq('status','approved').order('created_at',{ascending:false}).limit(100);
  if(error)throw error;
  works=data||[];
  render();
 }catch(e){list.innerHTML='<div class="academic-empty">دریافت فهرست آثار در حال حاضر ممکن نیست.</div>';console.warn('academic library:',e.message);}
 document.getElementById('academicSearch')?.addEventListener('input',render);
 document.getElementById('academicTypeFilter')?.addEventListener('change',render);
 form.addEventListener('submit',async e=>{
  e.preventDefault();if(!form.reportValidity())return;
  const btn=form.querySelector('button[type="submit"]'),msg=document.getElementById('academicSubmissionMessage');
  const payload=Object.fromEntries(new FormData(form).entries());
  btn.disabled=true;btn.textContent='در حال ثبت...';msg.textContent='';
  try{
   const response=await fetch('https://xurcbsfxtzlzqgwwglkc.supabase.co/functions/v1/submit-academic-work',{method:'POST',headers:{'Content-Type':'application/json','apikey':DB_KEY},body:JSON.stringify(payload)});
   const result=await response.json();
   if(!response.ok)throw new Error(result.error||'ثبت اثر انجام نشد.');
   msg.textContent='اثر شما با موفقیت برای بررسی ثبت شد. پس از تأیید مدیر در بانک آثار نمایش داده می‌شود.';
   msg.className='academic-form-message success';form.reset();
  }catch(err){msg.textContent=err.message||'خطا در ثبت اثر. دوباره تلاش کنید.';msg.className='academic-form-message error';}
  finally{btn.disabled=false;btn.innerHTML='ثبت برای بررسی و انتشار <b>←</b>';}
 });
})();