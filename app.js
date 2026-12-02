const products = Array.from(document.querySelectorAll('.product-card'));

function filterProducts() {
  const term = document.getElementById('searchInput').value.trim().toLocaleLowerCase('fa');
  const category = document.getElementById('categoryFilter').value;
  let visible = 0;
  products.forEach((card) => {
    const haystack = (card.dataset.search + ' ' + card.innerText).toLocaleLowerCase('fa');
    const matchesText = !term || haystack.includes(term);
    const matchesCategory = category === 'all' || card.dataset.category === category;
    card.hidden = !(matchesText && matchesCategory);
    if (!card.hidden) visible++;
  });
  document.getElementById('emptyState').hidden = visible !== 0;
}

document.getElementById('searchInput').addEventListener('input', filterProducts);
document.getElementById('categoryFilter').addEventListener('change', filterProducts);

document.querySelectorAll('[data-field]').forEach((link) => {
  link.addEventListener('click', () => {
    const field = link.dataset.field;
    products.forEach((card) => {
      card.hidden = field !== 'all' && card.dataset.field !== field && card.dataset.field !== 'all';
    });
    document.getElementById('emptyState').hidden = products.some((card) => !card.hidden);
    document.getElementById('searchInput').value = '';
    document.getElementById('categoryFilter').value = 'all';
  });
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
  document.getElementById('formMessage').textContent =
    'فایل درخواست آماده شد. برای ارسال آن، باید در مرحله بعد سامانه دریافت سفارش متصل شود.';
  form.reset();
});

document.getElementById('menuToggle').addEventListener('click', () => {
  document.querySelector('.nav nav').classList.toggle('open');
});

window.filterProducts = filterProducts;
window.downloadOrder = downloadOrder;
