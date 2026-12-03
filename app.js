const products = Array.from(document.querySelectorAll('.product-card'));
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const emptyState = document.getElementById('emptyState');
const menu = document.querySelector('.nav nav');
let selectedField = 'all';

function filterProducts() {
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
window.filterProducts = filterProducts;
