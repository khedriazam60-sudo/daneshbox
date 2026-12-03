(() => {
  const form = document.getElementById('advertiserRequestForm');
  if (!form) return;
  const endpoint = 'https://xurcbsfxtzlzqgwwglkc.supabase.co/functions/v1/submit-advertiser-request';
  const button = form.querySelector('button[type="submit"]');
  const message = document.getElementById('advertiserFormMessage');

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!form.reportValidity()) return;
    const payload = Object.fromEntries(new FormData(form).entries());
    button.disabled = true;
    button.textContent = 'در حال ارسال درخواست...';
    message.textContent = '';
    message.style.color = '#18794e';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });
      const result = await response.json();
      if (!response.ok || !result.ok) throw new Error(result.error || 'ارسال درخواست ناموفق بود.');
      message.textContent = `درخواست شما با شماره ${result.request_number} ثبت شد. پس از بررسی با شما تماس می‌گیریم.`;
      form.reset();
    } catch (error) {
      message.style.color = '#b42318';
      message.textContent = error.message || 'ارتباط با سرور برقرار نشد. دوباره تلاش کنید.';
    } finally {
      button.disabled = false;
      button.innerHTML = 'ارسال درخواست تبلیغات <b>←</b>';
    }
  });
})();