let products = Array.from(document.querySelectorAll('.product-card'));
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const emptyState = document.getElementById('emptyState');
const menu = document.querySelector('.nav nav');
let selectedField = 'all';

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

async function loadPublicCatalog() {
  try {
    if (!window.supabase?.createClient) throw new Error('Supabase client library is not loaded.');
    const client = window.supabase.createClient(DB_URL, DB_KEY);
    const [categoryResult, productResult] = await Promise.all([
      client.from('categories').select('id,name,slug,sort_order').eq('is_active', true).order('sort_order'),
      client.from('products').select('id,title,description,field_of_study,price,compare_at_price,cover_image_url,product_type,categories(name,slug)').eq('is_published', true).order('created_at', {ascending:false})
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
        const image = p.cover_image_url
          ? '<img src="' + escapeHTML(p.cover_image_url) + '" alt="' + escapeHTML(p.title) + '" loading="lazy">'
          : '<div class="product-cover cover-gold"><span>DANESHBOX</span><strong>' + escapeHTML((p.title || 'PRODUCT').slice(0,42)) + '</strong><small>محصول دیجیتال</small></div>';
        const price = Number(p.price) > 0 ? money(p.price) : 'برای اطلاع از قیمت تماس بگیرید';
        const oldPrice = Number(p.compare_at_price) > Number(p.price) ? '<del>' + money(p.compare_at_price) + '</del>' : '';
        return '<article class="product-card" data-category="' + escapeHTML(cat?.slug || '') + '" data-field="all" data-search="' + escapeHTML([p.title,p.description,p.field_of_study,cat?.name].join(' ')) + '">' +
          image + '<div class="product-info"><span class="tag">' + escapeHTML(cat?.name || 'محصول') + '</span><h3>' + escapeHTML(p.title) + '</h3><p>' + escapeHTML(p.description || p.field_of_study || 'محصول آموزشی و دانشگاهی') + '</p><div class="product-bottom"><b>' + price + oldPrice + '</b><a href="#custom">ثبت سفارش ↗</a></div></div></article>';
      }).join('');
      grid.insertAdjacentHTML('afterbegin', cards);
    }
    filterProducts();
  } catch (error) {
    console.warn('DANESHBOX public catalog could not load:', error.message || error);
  }
}
loadPublicCatalog();

window.filterProducts = filterProducts;
