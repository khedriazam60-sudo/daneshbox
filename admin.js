(() => {
  const SUPABASE_URL = 'https://xurcbsfxtzlzqgwwglkc.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_zNm0NqloNGzdojnqcJJT6A_EkJ7wW2D';
  const $ = (id) => document.getElementById(id);
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  let db, products = [], cats = [], orders = [], academicSubmissions = [];
  let authUser = null;

  function addStyles() {
    const s = document.createElement('style');
    s.textContent = `
      #dbxAuth{position:fixed;inset:0;z-index:99999;background:#101a2d;display:grid;place-items:center;padding:20px;font-family:Vazirmatn,Tahoma,sans-serif}
      #dbxAuth .card{width:min(420px,100%);background:#fff;border-radius:16px;padding:30px;box-shadow:0 24px 80px #0005}
      #dbxAuth h2{margin:0 0 8px;color:#172238}#dbxAuth p{color:#758095;font-size:13px;line-height:1.9}
      #dbxAuth label{display:block;font-size:12px;margin:15px 0 6px}#dbxAuth input{width:100%;box-sizing:border-box;padding:12px;border:1px solid #e1e5eb;border-radius:7px;font:inherit}
      #dbxAuth button{width:100%;margin-top:18px;padding:12px;background:#d8b46b;color:#172238;border:0;border-radius:7px;font:700 14px inherit;cursor:pointer}
      #dbxAuth .err{color:#b42318;min-height:22px}#dbxAuth .brand{direction:ltr;display:block;font-weight:800;margin-bottom:22px;color:#172238}
      #dbxAuth .brand span{color:#b18a4a}#dbxAuth .hint{font-size:11px;color:#758095}
      #dbxExit{position:fixed;left:18px;top:18px;z-index:50;padding:8px 12px;border:1px solid #d8b46b;background:#fff;color:#172238;border-radius:6px;cursor:pointer;font:12px Vazirmatn,Tahoma,sans-serif}
      .env.connected{color:#18794e;background:#e8f5ed!important}
    `;
    document.head.appendChild(s);
  }

  function showLogin(message='') {
    document.querySelector('.layout')?.setAttribute('hidden','');
    let layer = $('dbxAuth');
    if (!layer) {
      layer = document.createElement('div'); layer.id = 'dbxAuth';
      layer.innerHTML = `<div class="card"><span class="brand">DANESH<span>BOX</span> / ADMIN</span><h2>ورود مدیر فروشگاه</h2><p>برای دسترسی به اطلاعات فروشگاه با حساب مدیر وارد شوید.</p><form id="dbxLogin"><label>ایمیل مدیر</label><input name="email" type="email" autocomplete="username" required value="adlloonima@gmail.com"><label>رمز عبور</label><input name="password" type="password" autocomplete="current-password" required><button type="submit">ورود امن</button><p class="err" id="dbxErr" role="alert"></p></form><p class="hint">رمز عبور فقط در ارتباط امن با Supabase بررسی می‌شود و در سایت ذخیره نمی‌شود.</p></div>`;
      document.body.appendChild(layer);
      $('dbxLogin').addEventListener('submit', async e => {
        e.preventDefault();
        const f = new FormData(e.currentTarget);
        $('dbxErr').textContent = 'در حال بررسی اطلاعات...';
        const {data,error} = await db.auth.signInWithPassword({email:f.get('email'),password:f.get('password')});
        if(error){$('dbxErr').textContent='ورود ناموفق: '+error.message;return;}
        if(data.user?.app_metadata?.role !== 'admin'){
          await db.auth.signOut();
          $('dbxErr').textContent='این حساب دسترسی مدیر ندارد. نقش حساب باید در app_metadata برابر admin باشد.';
          return;
        }
        authUser=data.user; layer.remove(); document.querySelector('.layout')?.removeAttribute('hidden');
        await loadAll();
        addExit();
      });
    }
    $('dbxErr').textContent = message;
  }

  function addExit(){
    if($('dbxExit')) return;
    const b=document.createElement('button');b.id='dbxExit';b.textContent='خروج مدیر';
    b.onclick=async()=>{await db.auth.signOut();location.reload();};
    document.body.appendChild(b);
  }

  const slugify = (s) => String(s||'item').trim().toLowerCase().replace(/[^\p{L}\p{N}]+/gu,'-').replace(/^-|-$/g,'')+'-'+Math.random().toString(36).slice(2,7);
  const productFromDb = p => ({id:p.id,name:p.title,slug:p.slug,category_id:p.category_id,category:cats.find(c=>c.id===p.category_id)?.name||'بدون دسته',field:p.field_of_study||'',price:p.price??'',status:p.is_published?'فعال':'پیش‌نویس',description:p.description||'',product_type:p.product_type||'digital',cover_image_url:p.cover_image_url||'',compare_at_price:p.compare_at_price??'',file_path:p.file_path||'',file_storage:p.file_storage||'supabase',external_file_url:p.external_file_url||''});
  const orderFromDb = o => ({id:o.id,order_number:o.order_number,name:o.customer_name,email:o.customer_email,phone:o.customer_phone||'',contact:o.customer_phone||o.customer_email||'',service:(Array.isArray(o.items)?o.items:[]).map(x=>x.title||x.name||'').join('، ')||'سفارش ثبت‌شده',createdAt:o.created_at,status:({new:'جدید',processing:'در حال بررسی',completed:'تکمیل‌شده',cancelled:'لغوشده'})[o.order_status]||'جدید',order_status:o.order_status,payment_status:o.payment_status,total_amount:o.total_amount,customer_note:o.customer_note,items:Array.isArray(o.items)?o.items:[]});

  async function loadAll(){
    const [cr,pr,or,ar]=await Promise.all([
      db.from('categories').select('*').order('sort_order'),
      db.from('products').select('*').order('created_at',{ascending:false}),
      db.from('orders').select('*').order('created_at',{ascending:false}),
      db.from('academic_submissions').select('*').order('created_at',{ascending:false})
    ]);
    const err=[cr.error,pr.error,or.error,ar.error].find(Boolean);
    if(err){alert('خطا در دریافت اطلاعات از دیتابیس: '+err.message);return;}
    cats=cr.data||[];products=(pr.data||[]).map(productFromDb);orders=(or.data||[]).map(orderFromDb);academicSubmissions=ar.data||[];
    render();
    const env=document.querySelector('.env');if(env){env.textContent='● متصل به دیتابیس';env.classList.add('connected');}
    const side=document.querySelector('.sidefoot');if(side)side.innerHTML='<b>اتصال امن برقرار است</b><p>اطلاعات از پایگاه داده DANESHBOX دریافت می‌شود.</p><a href="index.html">← بازگشت به فروشگاه</a>';
  }

  function toast(s){const t=$('toast');if(t){t.textContent=s;t.classList.add('show');setTimeout(()=>t.classList.remove('show'),2500)}else alert(s)}
  function go(v){document.querySelectorAll('.view').forEach(x=>x.classList.toggle('active',x.id===v));document.querySelectorAll('nav button').forEach(x=>x.classList.toggle('active',x.dataset.view===v));$('title').textContent=({overview:'نمای کلی',products:'محصولات',categories:'دسته‌بندی‌ها',orders:'سفارش‌ها',academic:'بانک مقالات و پایان‌نامه‌ها'})[v];$('sidebar').classList.remove('open');render()}
  function pill(s){return `<span class="pill ${s==='فعال'||s==='تکمیل‌شده'?'ok':s==='ناموجود'||s==='لغوشده'?'no':''}">${esc(s||'جدید')}</span>`}

  function render(){
    $('nProducts').textContent=products.length;$('nOrders').textContent=orders.length;$('nPending').textContent=orders.filter(o=>['جدید','در حال بررسی'].includes(o.status)).length;$('nCats').textContent=cats.length;$('badge').textContent=orders.filter(o=>o.status==='جدید').length;
    $('recent').innerHTML=orders.slice(0,5).map(o=>`<tr><td>${esc(o.name)}</td><td>${esc(o.service)}</td><td>${new Date(o.createdAt).toLocaleDateString('fa-IR')}</td><td>${pill(o.status)}</td></tr>`).join('');$('recentEmpty').hidden=orders.length>0;
    $('pCat').innerHTML='<option value="all">همه دسته‌ها</option>'+cats.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    $('productForm').elements.category.innerHTML=cats.map(c=>`<option value="${esc(c.id)}">${esc(c.name)}</option>`).join('');
    const term=$('pSearch').value.toLocaleLowerCase('fa'),cat=$('pCat').value;
    const ps=products.filter(p=>(p.name+' '+p.field).toLocaleLowerCase('fa').includes(term)&&(cat==='all'||p.category_id===cat));
    $('pTable').innerHTML=ps.map(p=>`<tr><td>${esc(p.name)}</td><td>${esc(p.category)}</td><td>${esc(p.field)}</td><td>${p.price?Number(p.price).toLocaleString('fa-IR')+' تومان':'تعیین نشده'}</td><td>${pill(p.status)}</td><td><button class="action" data-edit="${esc(p.id)}">ویرایش</button><button class="delete" data-del="${esc(p.id)}">حذف</button></td></tr>`).join('');$('pEmpty').hidden=ps.length>0;
    $('catList').innerHTML=cats.map(c=>`<div class="category"><span>${esc(c.name)}</span><button data-catdel="${esc(c.id)}">حذف</button></div>`).join('');
    const academicTerm=($('academicAdminSearch')?.value||'').toLocaleLowerCase('fa'),academicStatus=$('academicAdminStatus')?.value||'all';
    const academicRows=academicSubmissions.filter(x=>(academicStatus==='all'||x.status===academicStatus)&&[x.title,x.author_name,x.field_of_study,x.keywords].join(' ').toLocaleLowerCase('fa').includes(academicTerm));
    const academicLabels={thesis:'پایان‌نامه',article:'مقاله',project:'پروژه'},academicStatusLabels={pending:'در انتظار بررسی',approved:'منتشرشده',rejected:'ردشده'};
    $('academicAdminTable').innerHTML=academicRows.map(x=>'<tr><td>'+esc(academicLabels[x.submission_type]||x.submission_type)+'</td><td><b>'+esc(x.title)+'</b><details><summary>مشاهده چکیده</summary><p style="white-space:pre-wrap;max-width:480px;line-height:2">'+esc(x.abstract)+'</p><p>کلیدواژه‌ها: '+esc(x.keywords||'—')+'</p><p>ایمیل: '+esc(x.contact_email||'—')+'</p></details></td><td>'+esc(x.author_name)+'</td><td>'+esc(x.field_of_study)+'</td><td>'+new Date(x.created_at).toLocaleDateString('fa-IR')+'</td><td>'+pill(academicStatusLabels[x.status]||x.status)+'</td><td><button class="action" data-academic-status="approved" data-academic-id="'+esc(x.id)+'">انتشار</button><button class="delete" data-academic-status="rejected" data-academic-id="'+esc(x.id)+'">رد</button></td></tr>').join('');
    $('academicAdminEmpty').hidden=academicRows.length>0;
    $('academicBadge').textContent=academicSubmissions.filter(x=>x.status==='pending').length;

    const ot=$('oSearch').value.toLocaleLowerCase('fa'),st=$('oStatus').value,pst=$('oPayment').value;
    const os=orders.filter(o=>(o.name+' '+o.contact+' '+o.email+' '+o.order_number).toLocaleLowerCase('fa').includes(ot)&&(st==='all'||o.status===st)&&(pst==='all'||o.payment_status===pst));
    const paymentLabels={pending:'در انتظار پرداخت',paid:'پرداخت‌شده',failed:'ناموفق',refunded:'بازپرداخت‌شده'};
    $('oTable').innerHTML=os.map(o=>`<tr><td>${esc(o.order_number||'—')}</td><td>${esc(o.name)}</td><td>${esc(o.contact)}</td><td>${Number(o.total_amount||0).toLocaleString('fa-IR')} تومان</td><td>${pill(paymentLabels[o.payment_status]||'نامشخص')}</td><td><select data-status="${esc(o.id)}">${['جدید','در حال بررسی','تکمیل‌شده','لغوشده'].map(s=>`<option ${o.status===s?'selected':''}>${s}</option>`).join('')}</select></td><td>${new Date(o.createdAt).toLocaleDateString('fa-IR')}</td><td><button class="action" data-detail="${esc(o.id)}">مشاهده</button></td></tr>`).join('');$('oEmpty').hidden=os.length>0;
  }

  function openProduct(p){const f=$('productForm');f.reset();f.elements.id.value=p?.id||'';f.elements.name.value=p?.name||'';f.elements.category.value=p?.category_id||cats[0]?.id||'';f.elements.field.value=p?.field||'';f.elements.price.value=p?.price||'';f.elements.status.value=p?.status||'پیش‌نویس';f.elements.description.value=p?.description||'';f.elements.product_type.value=p?.product_type||'digital';f.elements.cover_image_url.value=p?.cover_image_url||'';f.elements.compare_at_price.value=p?.compare_at_price||'';f.elements.file_storage.value=p?.file_storage||'supabase';f.elements.external_file_url.value=p?.external_file_url||'';$('fileStatus').innerHTML=p?.file_storage==='picofile'?'لینک Picofile برای این محصول ثبت شده است.':p?.file_path?'فایل فعلی در فضای خصوصی ثبت شده است. <button type="button" class="action" id="previewProductFile">مشاهده امن فایل (۶۰ ثانیه)</button> برای جایگزینی، فایل جدید انتخاب کن.':'فایلی ثبت نشده است.';$('modalTitle').textContent=p?'ویرایش محصول':'افزودن محصول';$('productModal').showModal()}

  async function bind(){
    document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>go(b.dataset.view));
    document.querySelectorAll('[data-go]').forEach(b=>b.onclick=()=>go(b.dataset.go));
    $('menu').onclick=()=>$('sidebar').classList.toggle('open');
    document.querySelectorAll('[data-close]').forEach(b=>b.onclick=()=>b.closest('dialog').close());
    $('add').onclick=()=>openProduct();
    $('productForm').onsubmit=async e=>{
      e.preventDefault();const f=e.target;
      const saveButton=f.querySelector('button.gold');saveButton.disabled=true;saveButton.textContent='در حال ذخیره...';
      try{
        const id=f.elements.id.value;
        const current=products.find(p=>p.id===id);
        const row={title:f.elements.name.value.trim(),slug:id?(current?.slug||slugify(f.elements.name.value)):slugify(f.elements.name.value),category_id:f.elements.category.value||null,field_of_study:f.elements.field.value.trim(),price:Number(f.elements.price.value||0),compare_at_price:f.elements.compare_at_price.value?Number(f.elements.compare_at_price.value):null,description:f.elements.description.value.trim(),product_type:f.elements.product_type.value||'digital',cover_image_url:f.elements.cover_image_url.value.trim()||null,is_published:f.elements.status.value==='فعال',file_storage:f.elements.file_storage.value||'supabase',external_file_url:null};
        const storage=f.elements.file_storage.value||'supabase';
        const externalUrl=f.elements.external_file_url.value.trim();
        if(storage==='picofile'){
          if(!externalUrl)throw new Error('لینک Picofile را وارد کنید.');
          const parsed=new URL(externalUrl);
          if(!['picofile.com','www.picofile.com'].includes(parsed.hostname.toLowerCase()))throw new Error('لطفاً لینک معتبر picofile.com وارد کنید.');
          row.external_file_url=externalUrl;
        }else{
          row.external_file_url=null;
        }
        const file=f.elements.product_file.files?.[0];
        if(file){
          const allowed=['application/pdf','application/vnd.ms-powerpoint','application/vnd.openxmlformats-officedocument.presentationml.presentation','application/msword','application/vnd.openxmlformats-officedocument.wordprocessingml.document','application/zip','application/x-zip-compressed','application/epub+zip','text/plain'];
          const ext=file.name.split('.').pop().toLowerCase();
          if(!['pdf','ppt','pptx','doc','docx','zip','epub','txt'].includes(ext))throw new Error('فرمت فایل مجاز نیست.');
          if(file.size>50*1024*1024)throw new Error('حداکثر حجم فایل ۵۰ مگابایت است.');
          const safeName=file.name.replace(/[^\p{L}\p{N}._-]+/gu,'-').slice(-100);
          const path=(id||crypto.randomUUID())+'/'+Date.now()+'-'+safeName;
          const {error:uploadError}=await db.storage.from('product-files').upload(path,file,{upsert:false,contentType:file.type||'application/octet-stream'});
          if(uploadError)throw uploadError;
          row.file_path=path;
          row.file_storage='supabase';
          row.external_file_url=null;
        }
        const q=id?db.from('products').update(row).eq('id',id):db.from('products').insert(row);
        const {error}=await q;if(error)throw error;
        $('productModal').close();await loadAll();toast('محصول و اطلاعات فایل ذخیره شد.');
      }catch(error){toast('ذخیره انجام نشد: '+(error.message||'خطای نامشخص'));}
      finally{saveButton.disabled=false;saveButton.textContent='ذخیره محصول';}
    };
    $('fileStatus').onclick=async e=>{const b=e.target.closest('#previewProductFile');if(!b)return;const p=products.find(x=>x.id===$('productForm').elements.id.value);if(p?.file_storage==='picofile'){if(p.external_file_url)window.open(p.external_file_url,'_blank','noopener');else toast('لینک Picofile ثبت نشده است.');return;}if(!p?.file_path){toast('مسیر فایل ثبت نشده است.');return;}b.disabled=true;try{const {data,error}=await db.storage.from('product-files').createSignedUrl(p.file_path,60);if(error)throw error;window.open(data.signedUrl,'_blank','noopener');}catch(error){toast('ساخت لینک امن فایل ناموفق بود: '+error.message);}finally{b.disabled=false;}};
    $('pTable').onclick=async e=>{const edit=e.target.closest('[data-edit]'),del=e.target.closest('[data-del]');if(edit)openProduct(products.find(p=>p.id===edit.dataset.edit));if(del&&confirm('محصول حذف شود؟')){const {error}=await db.from('products').delete().eq('id',del.dataset.del);if(error)toast(error.message);else{await loadAll();toast('محصول حذف شد.')}}};
    $('catForm').onsubmit=async e=>{e.preventDefault();const name=e.target.elements.name.value.trim();if(!name)return;const {error}=await db.from('categories').insert({name,slug:slugify(name),sort_order:cats.length,is_active:true});if(error){toast('دسته‌بندی ذخیره نشد: '+error.message);return;}e.target.reset();await loadAll();toast('دسته‌بندی اضافه شد.')};
    $('catList').onclick=async e=>{const b=e.target.closest('[data-catdel]');if(!b)return;if(!confirm('دسته‌بندی حذف شود؟'))return;const {error}=await db.from('categories').delete().eq('id',b.dataset.catdel);if(error)toast(error.message);else{await loadAll();toast('دسته‌بندی حذف شد.')}};

    $('academicAdminTable').onclick=async e=>{
      const b=e.target.closest('[data-academic-status]');if(!b)return;
      const next=b.dataset.academicStatus;
      if(next==='rejected'&&!confirm('این اثر رد شود؟'))return;
      b.disabled=true;
      const {error}=await db.from('academic_submissions').update({status:next,updated_at:new Date().toISOString()}).eq('id',b.dataset.academicId);
      if(error){toast('به‌روزرسانی انجام نشد: '+error.message);b.disabled=false;return;}
      await loadAll();toast(next==='approved'?'اثر در بانک عمومی منتشر شد.':'اثر رد شد.');
    };
    ['academicAdminSearch','academicAdminStatus'].forEach(id=>$(id)?.addEventListener('input',render));
    $('refreshAcademic')?.addEventListener('click',async()=>{await loadAll();toast('فهرست آثار علمی بروزرسانی شد.');});
    $('oTable').onchange=async e=>{const s=e.target.closest('[data-status]');if(!s)return;const status=({'جدید':'new','در حال بررسی':'processing','تکمیل‌شده':'completed','لغوشده':'cancelled'})[s.value];const {error}=await db.from('orders').update({order_status:status}).eq('id',s.dataset.status);if(error)toast(error.message);else{await loadAll();toast('وضعیت سفارش به‌روزرسانی شد.')}};
    $('oTable').onclick=e=>{const b=e.target.closest('[data-detail]');if(!b)return;const o=orders.find(x=>x.id===b.dataset.detail);if(!o)return;const paymentLabels={pending:'در انتظار پرداخت',paid:'پرداخت‌شده',failed:'پرداخت ناموفق',refunded:'بازپرداخت‌شده'};const itemRows=o.items.map(item=>`<tr><td>${esc(item.title||item.name||'محصول')}</td><td>${Number(item.quantity||0).toLocaleString('fa-IR')}</td><td>${Number(item.unit_price||0).toLocaleString('fa-IR')} تومان</td></tr>`).join('');$('detail').innerHTML=`<div class="order-detail-grid"><p><b>شماره سفارش:</b> ${esc(o.order_number||'—')}</p><p><b>مشتری:</b> ${esc(o.name)}</p><p><b>ایمیل:</b> ${esc(o.email||'—')}</p><p><b>تلفن:</b> ${esc(o.phone||'—')}</p><p><b>تاریخ:</b> ${esc(new Date(o.createdAt).toLocaleString('fa-IR'))}</p><p><b>مبلغ کل:</b> ${Number(o.total_amount||0).toLocaleString('fa-IR')} تومان</p><p><b>وضعیت پرداخت:</b> ${esc(paymentLabels[o.payment_status]||'نامشخص')}</p><p><b>وضعیت سفارش:</b> ${esc(o.status)}</p></div><h3>اقلام سفارش</h3><div class="tablewrap"><table><thead><tr><th>محصول</th><th>تعداد</th><th>قیمت واحد</th></tr></thead><tbody>${itemRows||'<tr><td colspan="3">جزئیاتی ثبت نشده است.</td></tr>'}</tbody></table></div><h3>یادداشت مشتری</h3><p>${esc(o.customer_note||'یادداشتی ثبت نشده است.')}</p><p class="hint">وضعیت پرداخت فقط پس از تأیید سمت سرور توسط درگاه قابل تغییر است.</p>`;$('detailModal').showModal()};
    const clearButton=$('clear');if(clearButton)clearButton.onclick=()=>toast('برای حفظ سوابق، حذف گروهی سفارش‌ها از این پنل غیرفعال است.');
    ['pSearch','pCat','oSearch','oStatus','oPayment'].forEach(id=>$(id)?.addEventListener('input',render));
    $('refreshOrders')?.addEventListener('click',async()=>{await loadAll();toast('فهرست سفارش‌ها بروزرسانی شد.');});
  }

  async function start(){
    addStyles();
    if(!window.supabase?.createClient){
      const s=document.createElement('script');s.src='https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';s.onload=start;s.onerror=()=>showLogin('بارگذاری کتابخانه اتصال ناموفق بود. اتصال اینترنت را بررسی کنید.');document.head.appendChild(s);return;
    }
    db=window.supabase.createClient(SUPABASE_URL,SUPABASE_KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    await bind();
    const {data:{session}}=await db.auth.getSession();
    if(session?.user?.app_metadata?.role==='admin'){authUser=session.user;document.querySelector('.layout')?.removeAttribute('hidden');await loadAll();addExit();}
    else {if(session)await db.auth.signOut();showLogin();}
  }
  start().catch(e=>showLogin('خطای راه‌اندازی: '+e.message));
})();