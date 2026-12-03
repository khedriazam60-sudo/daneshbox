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

document.querySelectorAll('.nav nav a').forEach((link) => {
  link.addEventListener('click', () => menu.classList.remove('open'));
});
document.getElementById('menuToggle').addEventListener('click', () => {
  const isOpen = menu.classList.toggle('open');
  document.getElementById('menuToggle').setAttribute('aria-expanded', String(isOpen));
});

function downloadOrder(formData, attachmentName) {
  const order = Object.fromEntries(formData.entries());
  delete order.attachment;
  order.attachmentName = attachmentName || '';
  order.createdAt = new Date().toISOString();
  order.notice = 'نسخه آزمایشی: این درخواست به سرور ارسال نشده است.';
  const blob = new Blob([JSON.stringify(order, null, 2)], { type: 'application/json;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'daneshbox-order.json';
  document.body.appendChild(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
}
document.getElementById('customOrderForm').addEventListener('submit', (event) => {
  event.preventDefault();
  const form = event.currentTarget;
  if (!form.reportValidity()) return;
  const file = document.getElementById('attachment').files[0];
  downloadOrder(new FormData(form), file ? file.name : '');
  document.getElementById('formMessage').textContent = 'فایل درخواست آماده شد؛ این نسخه هنوز درخواست را برای ما ارسال نمی‌کند.';
  form.reset();
});
window.filterProducts = filterProducts;
window.downloadOrder = downloadOrder;
