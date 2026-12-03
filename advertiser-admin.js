/* Compatibility patch: preserve the existing admin dashboard and guard optional legacy controls. */
(() => {
  const script = document.createElement('script');
  script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
  script.onload = () => {
    const URL = 'https://xurcbsfxtzlzqgwwglkc.supabase.co';
    const KEY = 'sb_publishable_zNm0NqloNGzdojnqcJJT6A_EkJ7wW2D';
    const client = window.supabase.createClient(URL, KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });
    const $ = id => document.getElementById(id);
    const labels = {new:'جدید',reviewing:'در حال بررسی',approved:'تأییدشده',rejected:'ردشده',completed:'تکمیل‌شده'};
    const placements = {homepage_banner:'بنر اصلی صفحه نخست',category:'تبلیغ دسته‌بندی',sponsor:'حمایت مالی و معرفی ویژه'};
    let rows = [], ready = false, bound = false;
    const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
    const toast = msg => {
      const t = $('toast');
      if (!t) return alert(msg);
      t.textContent = msg; t.classList.add('show');
      setTimeout(() => t.classList.remove('show'), 2600);
    };
    async function load() {
      if (!ready) return;
      $('adRequestsEmpty').hidden = false;
      $('adRequestsEmpty').textContent = 'در حال دریافت درخواست‌ها...';
      const {data,error} = await client.from('advertiser_requests').select('*').order('created_at',{ascending:false});
      if (error) { $('adRequestsEmpty').textContent = 'خطا در دریافت: '+error.message; toast('دریافت درخواست‌ها ناموفق بود'); return; }
      rows = data || []; render();
    }
    function render() {
      const count = s => rows.filter(r=>r.status===s).length;
      $('adTotal').textContent = rows.length;
      $('adNew').textContent = count('new');
      $('adReview').textContent = count('reviewing');
      $('adApproved').textContent = count('approved');
      $('adBadge').textContent = count('new');
      const term = ($('adSearch').value||'').trim().toLocaleLowerCase('fa');
      const status = $('adStatus').value;
      const shown = rows.filter(r => (status==='all'||r.status===status) &&
        [r.business_name,r.campaign_title,r.email,r.request_number].join(' ').toLocaleLowerCase('fa').includes(term));
      $('adRequestsTable').innerHTML = shown.map(r=>`<tr>
        <td>${esc(r.business_name)}</td><td>${esc(r.campaign_title)}</td>
        <td>${esc(placements[r.placement]||r.placement)}</td>
        <td>${new Date(r.created_at).toLocaleDateString('fa-IR')}</td>
        <td><select class="ad-status-select" data-status-id="${esc(r.id)}">${Object.entries(labels).map(([v,l])=>`<option value="${v}" ${r.status===v?'selected':''}>${l}</option>`).join('')}</select></td>
        <td><button class="action" data-detail-id="${esc(r.id)}">مشاهده</button></td></tr>`).join('');
      $('adRequestsEmpty').hidden = shown.length > 0;
      if (!shown.length) $('adRequestsEmpty').textContent = 'هنوز درخواست تبلیغاتی ثبت نشده است.';
    }
    function openDetail(r) {
      $('adRequestDetail').innerHTML = `<div class="ad-detail-grid">
        <p><b>شماره درخواست:</b><br>${esc(r.request_number)}</p>
        <p><b>وضعیت:</b><br>${esc(labels[r.status]||r.status)}</p>
        <p><b>نام مسئول:</b><br>${esc(r.contact_name)}</p><p><b>مجموعه:</b><br>${esc(r.business_name)}</p>
        <p><b>ایمیل:</b><br><a class="ad-link" href="mailto:${esc(r.email)}">${esc(r.email)}</a></p>
        <p><b>تلفن:</b><br>${esc(r.phone||'ثبت نشده')}</p>
        <p><b>جایگاه:</b><br>${esc(placements[r.placement]||r.placement)}</p>
        <p><b>عنوان کمپین:</b><br>${esc(r.campaign_title)}</p>
        <p class="ad-detail-wide"><b>توضیحات:</b><br>${esc(r.campaign_description)}</p>
        <p class="ad-detail-wide"><b>لینک مقصد:</b><br>${r.destination_url?`<a class="ad-link" target="_blank" rel="noopener noreferrer" href="${esc(r.destination_url)}">${esc(r.destination_url)}</a>`:'ثبت نشده'}</p>
        <p class="ad-detail-wide"><b>بودجه:</b><br>${esc(r.budget_note||'ثبت نشده')}</p></div>
        <label>یادداشت مدیر<textarea id="adNote" class="ad-note" rows="3">${esc(r.admin_note||'')}</textarea></label>
        <button class="gold" id="saveAdNote">ذخیره یادداشت</button>`;
      $('adRequestModal').showModal();
      $('saveAdNote').onclick = async () => {
        const {error}=await client.from('advertiser_requests').update({admin_note:$('adNote').value.trim(),updated_at:new Date().toISOString()}).eq('id',r.id);
        if(error) return toast('ذخیره یادداشت ناموفق بود: '+error.message);
        r.admin_note=$('adNote').value.trim(); toast('یادداشت ذخیره شد.');
      };
    }
    function bind() {
      if (bound) return; bound = true;
      $('adRequestsNav')?.addEventListener('click', () => {
        if (!ready) return toast('ابتدا با حساب مدیر وارد شوید.');
        document.querySelectorAll('.view').forEach(v=>v.classList.toggle('active',v.id==='advertiserRequests'));
        document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.id==='adRequestsNav'));
        $('title').textContent='درخواست‌های تبلیغات';
        $('sidebar')?.classList.remove('open'); load();
      });
      $('refreshAdRequests')?.addEventListener('click',load);
      ['adSearch','adStatus'].forEach(id=>$(id)?.addEventListener('input',render));
      $('adRequestsTable')?.addEventListener('change',async e=>{
        const el=e.target.closest('[data-status-id]'); if(!el)return;
        const {error}=await client.from('advertiser_requests').update({status:el.value,updated_at:new Date().toISOString()}).eq('id',el.dataset.statusId);
        if(error){toast('تغییر وضعیت ناموفق بود: '+error.message);return load();}
        const r=rows.find(x=>x.id===el.dataset.statusId); if(r)r.status=el.value;
        render();toast('وضعیت ذخیره شد.');
      });
      $('adRequestsTable')?.addEventListener('click',e=>{
        const b=e.target.closest('[data-detail-id]');if(!b)return;
        const r=rows.find(x=>x.id===b.dataset.detailId);if(r)openDetail(r);
      });
    }
    async function activate(session) {
      ready = session?.user?.app_metadata?.role === 'admin';
      if (ready) { bind(); await load(); }
    }
    client.auth.onAuthStateChange((_event,session)=>{ activate(session); });
    client.auth.getSession().then(({data})=>activate(data.session));
    document.querySelectorAll('[data-close]').forEach(b=>b.addEventListener('click',()=>b.closest('dialog')?.close()));
  };
  script.onerror = () => alert('بارگذاری کتابخانه Supabase ناموفق بود.');
  document.head.appendChild(script);
})();
