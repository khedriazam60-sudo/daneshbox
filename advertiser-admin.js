(() => {
  const URL = 'https://xurcbsfxtzlzqgwwglkc.supabase.co';
  const KEY = 'sb_publishable_zNm0NqloNGzdojnqcJJT6A_EkJ7wW2D';
  const $ = id => document.getElementById(id);
  const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const labels = {new:'جدید',reviewing:'در حال بررسی',approved:'تأییدشده',rejected:'ردشده',completed:'تکمیل‌شده'};
  const placementLabels = {homepage_banner:'بنر اصلی صفحه نخست',category:'تبلیغ دسته‌بندی',sponsor:'حمایت مالی و معرفی ویژه'};
  let client, requests = [], ready = false;

  function toast(message) {
    const node = $('toast');
    if (!node) return alert(message);
    node.textContent = message; node.classList.add('show');
    setTimeout(() => node.classList.remove('show'), 2600);
  }
  function showView() {
    document.querySelectorAll('.view').forEach(v => v.classList.toggle('active', v.id === 'advertiserRequests'));
    document.querySelectorAll('nav button').forEach(b => b.classList.toggle('active', b.dataset.view === 'advertiserRequests'));
    $('title').textContent = 'درخواست‌های تبلیغات';
    $('sidebar')?.classList.remove('open');
    loadRequests();
  }
  function render() {
    const count = key => requests.filter(r => r.status === key).length;
    $('adTotal').textContent = requests.length;
    $('adNew').textContent = count('new');
    $('adReview').textContent = count('reviewing');
    $('adApproved').textContent = count('approved');
    $('adBadge').textContent = count('new');
    const term = ($('adSearch').value || '').trim().toLocaleLowerCase('fa');
    const status = $('adStatus').value;
    const rows = requests.filter(r => (status === 'all' || r.status === status) &&
      [r.business_name,r.campaign_title,r.email,r.request_number].join(' ').toLocaleLowerCase('fa').includes(term));
    $('adRequestsTable').innerHTML = rows.map(r => `<tr>
      <td>${esc(r.business_name)}</td><td>${esc(r.campaign_title)}</td>
      <td>${esc(placementLabels[r.placement] || r.placement)}</td>
      <td>${new Date(r.created_at).toLocaleDateString('fa-IR')}</td>
      <td><select class="ad-status-select" data-ad-status="${esc(r.id)}">${Object.entries(labels).map(([v,l])=>`<option value="${v}" ${r.status===v?'selected':''}>${l}</option>`).join('')}</select></td>
      <td><button class="action" data-ad-detail="${esc(r.id)}">مشاهده</button></td></tr>`).join('');
    $('adRequestsEmpty').hidden = rows.length > 0;
  }
  async function loadRequests() {
    if (!ready) return;
    $('adRequestsEmpty').textContent = 'در حال دریافت درخواست‌ها...';
    $('adRequestsEmpty').hidden = false;
    const {data,error} = await client.from('advertiser_requests').select('*').order('created_at',{ascending:false});
    if (error) {
      $('adRequestsEmpty').textContent = 'دریافت درخواست‌ها ناموفق بود: ' + error.message;
      toast('خطا در دریافت درخواست‌های تبلیغاتی');
      return;
    }
    requests = data || [];
    render();
  }
  function detail(r) {
    $('adRequestDetail').innerHTML = `<div class="ad-detail-grid">
      <p><b>شماره درخواست:</b><br>${esc(r.request_number)}</p>
      <p><b>وضعیت فعلی:</b><br>${esc(labels[r.status] || r.status)}</p>
      <p><b>نام مسئول:</b><br>${esc(r.contact_name)}</p>
      <p><b>برند / مجموعه:</b><br>${esc(r.business_name)}</p>
      <p><b>ایمیل:</b><br><a class="ad-link" href="mailto:${esc(r.email)}">${esc(r.email)}</a></p>
      <p><b>تلفن:</b><br>${esc(r.phone || 'ثبت نشده')}</p>
      <p><b>جایگاه:</b><br>${esc(placementLabels[r.placement] || r.placement)}</p>
      <p><b>عنوان کمپین:</b><br>${esc(r.campaign_title)}</p>
      <p class="ad-detail-wide"><b>توضیحات:</b><br>${esc(r.campaign_description)}</p>
      <p class="ad-detail-wide"><b>لینک مقصد:</b><br>${r.destination_url ? `<a class="ad-link" target="_blank" rel="noopener noreferrer" href="${esc(r.destination_url)}">${esc(r.destination_url)}</a>` : 'ثبت نشده'}</p>
      <p class="ad-detail-wide"><b>بودجه / توضیحات مالی:</b><br>${esc(r.budget_note || 'ثبت نشده')}</p>
    </div>
    <label>یادداشت مدیر<textarea id="adAdminNote" class="ad-note" rows="3">${esc(r.admin_note || '')}</textarea></label>
    <button class="gold ad-save-note" id="saveAdNote" data-id="${esc(r.id)}">ذخیره یادداشت مدیر</button>`;
    $('adRequestModal').showModal();
    $('saveAdNote').onclick = async () => {
      const {error} = await client.from('advertiser_requests').update({admin_note:$('adAdminNote').value.trim(),updated_at:new Date().toISOString()}).eq('id',r.id);
      if (error) return toast('یادداشت ذخیره نشد: ' + error.message);
      r.admin_note = $('adAdminNote').value.trim(); toast('یادداشت مدیر ذخیره شد.');
    };
  }
  async function init() {
    if (!window.supabase?.createClient) {
      const script = document.createElement('script');
      script.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      script.onload = init; script.onerror = () => toast('کتابخانه Supabase بارگذاری نشد.');
      document.head.appendChild(script); return;
    }
    client = window.supabase.createClient(URL,KEY,{auth:{persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});
    const {data:{session}} = await client.auth.getSession();
    if (session?.user?.app_metadata?.role !== 'admin') return;
    ready = true;
    document.querySelector('nav')?.insertAdjacentHTML('beforeend','');
    $('adRequestsNav')?.addEventListener('click',showView);
    $('refreshAdRequests')?.addEventListener('click',loadRequests);
    ['adSearch','adStatus'].forEach(id => $(id)?.addEventListener('input',render));
    $('adRequestsTable')?.addEventListener('change',async e => {
      const select = e.target.closest('[data-ad-status]'); if (!select) return;
      const {error} = await client.from('advertiser_requests').update({status:select.value,updated_at:new Date().toISOString()}).eq('id',select.dataset.adStatus);
      if (error) { toast('تغییر وضعیت ذخیره نشد: '+error.message); return loadRequests(); }
      const r = requests.find(x=>x.id===select.dataset.adStatus); if(r) r.status=select.value;
      render(); toast('وضعیت درخواست به‌روزرسانی شد.');
    });
    $('adRequestsTable')?.addEventListener('click',e => {
      const btn = e.target.closest('[data-ad-detail]'); if (!btn) return;
      const r = requests.find(x=>x.id===btn.dataset.adDetail); if(r) detail(r);
    });
    document.querySelectorAll('[data-close]').forEach(btn => btn.addEventListener('click',()=>btn.closest('dialog')?.close()));
    await loadRequests();
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded',()=>init());
  else init();
})();