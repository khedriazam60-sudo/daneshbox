راهنمای افزودن ورود کاربر، ورود مدیر و بازیابی رمز عبور به DANESHBOX

محتویات:
- auth.js : منطق ثبت‌نام، ورود، خروج، تشخیص مدیر و بازیابی رمز
- index-insert-snippet.html : قطعه HTML
- auth-styles.css : استایل‌ها

مراحل نصب در GitHub:
1) در index.html، داخل هدر و درون div.nav، دکمه account-button را از فایل index-insert-snippet.html اضافه کنید.
2) در index.html، درست پیش از </body>، بلوک dialog و script src="auth.js" را اضافه کنید.
3) محتوای auth-styles.css را به انتهای styles.css اضافه کنید.
4) فایل auth.js را در ریشه مخزن کنار index.html قرار دهید.
5) هر سه تغییر را Commit کنید و پس از انتشار با Ctrl+F5 تست کنید.

نکته تنظیمات ضروری Supabase:
- در Supabase Dashboard > Authentication > URL Configuration:
  Site URL را روی https://khedriazam60-sudo.github.io/daneshbox/ قرار دهید.
  در Redirect URLs نیز همین نشانی را اضافه کنید.
- در Authentication > Providers > Email، وضعیت تأیید ایمیل را مطابق سیاست ثبت‌نام خود تنظیم کنید.
- لینک بازیابی رمز به همین نشانی بازمی‌گردد؛ پس از بازگشت، فرم تعیین رمز جدید نمایش داده می‌شود.
- حساب مدیر موجود با app_metadata.role=admin به admin.html هدایت می‌شود.
- ثبت‌نام کاربران عادی فقط حساب Auth می‌سازد؛ هنوز صفحه پروفایل، تاریخچه سفارش و خرید امن/دانلود به حساب کاربر متصل نشده است.
- هرگز service_role key را در فایل‌های سمت کاربر قرار ندهید.

پس از نصب، ابتدا ورود مدیر، سپس ثبت‌نام یک ایمیل آزمایشی، و در نهایت بازیابی رمز را تست کنید.
