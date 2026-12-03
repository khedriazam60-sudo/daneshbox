DANESHBOX — قالب ایمیل‌های احراز هویت Supabase

این دو قالب برای ارسال ایمیل‌های رسمی دانش‌باکس آماده شده‌اند:
- confirmation.html: تأیید ایمیل هنگام ثبت‌نام
- recovery.html: بازیابی رمز عبور

برای فعال‌سازی در Supabase:
1. Dashboard پروژه را باز کنید.
2. Authentication → Email Templates بروید.
3. قالب Confirm signup را باز کنید؛ Subject را بگذارید:
   «تأیید ایمیل و فعال‌سازی حساب دانش‌باکس | DANESHBOX»
   محتوای confirmation.html را در بخش Body قرار دهید و Save کنید.
4. قالب Reset Password را باز کنید؛ Subject را بگذارید:
   «بازیابی رمز عبور حساب دانش‌باکس | DANESHBOX»
   محتوای recovery.html را در بخش Body قرار دهید و Save کنید.

نکته: متغیرهای {{ .ConfirmationURL }}، {{ .Email }} و {{ .SiteURL }} متغیرهای استاندارد قالب ایمیل Supabase هستند. لینک‌های امنیتی را حذف یا بازنویسی نکنید.
Site URL و Redirect URL باید با نشانی زیر هم‌خوان باشند:
https://khedriazam60-sudo.github.io/daneshbox/

این فایل‌ها فقط در مخزن GitHub ذخیره می‌شوند؛ برای فعال‌شدن ارسال ایمیل، لازم است متن‌ها در بخش Email Templates داشبورد Supabase نیز ذخیره شوند.


قالب‌های تکمیلی:
- magic-link.html → Authentication → Email Templates → Magic Link
  Subject: «ورود امن به حساب دانش‌باکس | DANESHBOX»
- email-change.html → Authentication → Email Templates → Change Email Address
  Subject: «تأیید تغییر ایمیل حساب دانش‌باکس | DANESHBOX»
- invite.html → Authentication → Email Templates → Invite User
  Subject: «دعوت به دانش‌باکس | DANESHBOX»

برای هر قالب، متن HTML متناظر را در بخش Body قرار دهید و ذخیره کنید.
