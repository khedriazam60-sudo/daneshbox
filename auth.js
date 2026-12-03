(() => {
  const SUPABASE_URL = 'https://xurcbsfxtzlzqgwwglkc.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_zNm0NqloNGzdojnqcJJT6A_EkJ7wW2D';
  const REDIRECT_URL = 'https://khedriazam60-sudo.github.io/daneshbox/';
  const $ = id => document.getElementById(id);
  let db, recoveryMode = false;

  const message = (text, ok = false) => {
    const node = $('dbxAuthMessage');
    if (!node) return;
    node.textContent = text;
    node.className = 'dbx-auth-message' + (ok ? ' success' : '');
  };

  function showMode(mode) {
    $('dbxLoginForm').hidden = mode !== 'login';
    $('dbxSignupForm').hidden = mode !== 'signup';
    $('dbxResetForm').hidden = mode !== 'reset';
    $('dbxNewPasswordForm').hidden = mode !== 'newPassword';
    $('dbxAuthTitle').textContent = ({
      login: 'ورود به دانش‌باکس',
      signup: 'ایجاد حساب کاربری',
      reset: 'بازیابی رمز عبور',
      newPassword: 'تعیین رمز عبور جدید'
    })[mode];
    message('');
  }

  function openAuth(mode = 'login') {
    showMode(mode);
    $('dbxAuthDialog').showModal();
  }

  async function handleSession(session) {
    const button = $('dbxAccountButton');
    if (!button) return;
    if (!session?.user) {
      button.textContent = 'ورود / ثبت‌نام';
      button.dataset.loggedIn = 'false';
      return;
    }
    const isAdmin = session.user.app_metadata?.role === 'admin';
    button.textContent = isAdmin ? 'پنل مدیریت' : 'حساب کاربری';
    button.dataset.loggedIn = 'true';
    button.title = session.user.email || '';
  }

  async function init() {
    if (!window.supabase?.createClient) {
      const s = document.createElement('script');
      s.src = 'https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2';
      s.onload = init;
      s.onerror = () => message('کتابخانه ورود بارگذاری نشد؛ اتصال اینترنت را بررسی کنید.');
      document.head.appendChild(s);
      return;
    }

    db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true }
    });

    $('dbxAccountButton')?.addEventListener('click', async () => {
      const { data: { session } } = await db.auth.getSession();
      if (session?.user?.app_metadata?.role === 'admin') {
        location.href = 'admin.html';
      } else if (session?.user) {
        openAuth('login');
        message('شما با ایمیل ' + session.user.email + ' وارد شده‌اید. برای خروج از حساب، دکمه خروج را بزنید.', true);
        $('dbxLogoutButton').hidden = false;
      } else {
        $('dbxLogoutButton').hidden = true;
        openAuth('login');
      }
    });

    $('dbxShowSignup')?.addEventListener('click', () => showMode('signup'));
    document.querySelectorAll('.dbxShowLogin').forEach(button => button.addEventListener('click', () => showMode('login')));
    $('dbxForgotPassword')?.addEventListener('click', () => showMode('reset'));

    $('dbxLoginForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const { data, error } = await db.auth.signInWithPassword({
        email: f.get('email').trim(),
        password: f.get('password')
      });
      if (error) return message('ورود انجام نشد: ' + error.message);
      await handleSession(data.session);
      if (data.user?.app_metadata?.role === 'admin') {
        location.href = 'admin.html';
      } else {
        $('dbxLogoutButton').hidden = false;
        message('با موفقیت وارد شدید.', true);
      }
    });

    $('dbxSignupForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      const password = f.get('password');
      if (password.length < 8) return message('رمز عبور باید حداقل ۸ نویسه داشته باشد.');
      if (password !== f.get('confirm_password')) return message('تکرار رمز عبور مطابقت ندارد.');
      const { data, error } = await db.auth.signUp({
        email: f.get('email').trim(),
        password,
        options: { emailRedirectTo: REDIRECT_URL }
      });
      if (error) return message('ساخت حساب انجام نشد: ' + error.message);
      if (data.session) {
        await handleSession(data.session);
        message('حساب شما ساخته شد و وارد شدید.', true);
      } else {
        message('حساب ساخته شد. برای فعال‌سازی، ایمیل تأیید ارسال‌شده را باز کنید.', true);
      }
    });

    $('dbxResetForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const email = new FormData(e.currentTarget).get('email').trim();
      const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: REDIRECT_URL });
      if (error) return message('ارسال ایمیل بازیابی ناموفق بود: ' + error.message);
      message('اگر این ایمیل در سامانه ثبت شده باشد، لینک بازیابی برای آن ارسال می‌شود. پوشه Spam را هم بررسی کنید.', true);
    });

    $('dbxNewPasswordForm')?.addEventListener('submit', async e => {
      e.preventDefault();
      const f = new FormData(e.currentTarget);
      if (f.get('password').length < 8) return message('رمز عبور باید حداقل ۸ نویسه داشته باشد.');
      if (f.get('password') !== f.get('confirm_password')) return message('تکرار رمز عبور مطابقت ندارد.');
      const { error } = await db.auth.updateUser({ password: f.get('password') });
      if (error) return message('تغییر رمز انجام نشد: ' + error.message);
      recoveryMode = false;
      showMode('login');
      message('رمز عبور با موفقیت تغییر کرد. اکنون وارد شوید.', true);
    });

    $('dbxLogoutButton')?.addEventListener('click', async () => {
      const { error } = await db.auth.signOut();
      if (error) return message('خروج ناموفق بود: ' + error.message);
      $('dbxLogoutButton').hidden = true;
      await handleSession(null);
      showMode('login');
      message('از حساب خارج شدید.', true);
    });

    $('dbxAuthClose')?.addEventListener('click', () => $('dbxAuthDialog').close());

    db.auth.onAuthStateChange(async (event, session) => {
      await handleSession(session);
      if (event === 'PASSWORD_RECOVERY') {
        recoveryMode = true;
        openAuth('newPassword');
      }
    });

    const { data: { session } } = await db.auth.getSession();
    await handleSession(session);
    const hash = new URLSearchParams(location.hash.slice(1));
    if (hash.get('type') === 'recovery') {
      recoveryMode = true;
      openAuth('newPassword');
    }
  }

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();