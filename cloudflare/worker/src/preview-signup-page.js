export function previewSignupPage() {
  const html = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <meta name="theme-color" content="#101d35">
  <title>ساخت حساب آزمایشی | ایلیانا لیفت</title>
  <style>
    :root{color-scheme:light;font-family:Tahoma,Arial,sans-serif;background:#f3f6fb;color:#14233d}
    *{box-sizing:border-box}
    body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:radial-gradient(circle at 12% 10%,#dce8f8 0,transparent 34%),#f3f6fb}
    .shell{width:min(100%,520px)}
    .brand{display:flex;align-items:center;gap:12px;margin:0 0 18px;font-weight:800;color:#14233d}
    .mark{display:grid;place-items:center;width:42px;height:42px;border-radius:13px;background:#142b4d;color:#fff;font-size:19px}
    .card{background:#fff;border:1px solid #e1e8f1;border-radius:22px;padding:clamp(22px,5vw,36px);box-shadow:0 18px 55px #18345b12}
    h1{font-size:25px;margin:0 0 9px;letter-spacing:-.4px}
    .intro{color:#64748b;font-size:14px;line-height:1.9;margin:0 0 25px}
    .tag{display:inline-flex;padding:6px 10px;border-radius:999px;background:#fff3d8;color:#8b5a00;font-size:12px;font-weight:700;margin-bottom:16px}
    label{display:block;font-size:13px;font-weight:700;margin:0 0 8px;color:#243651}
    .field{margin:0 0 17px}
    input{width:100%;height:48px;border:1px solid #d6dfeb;border-radius:11px;padding:0 13px;font:inherit;font-size:14px;color:#14233d;background:#fff;outline:none}
    input:focus{border-color:#3769a8;box-shadow:0 0 0 3px #3769a81c}
    input[dir=ltr]{text-align:left}
    button{width:100%;min-height:49px;border:0;border-radius:12px;background:#17365f;color:#fff;font:inherit;font-weight:700;cursor:pointer;margin-top:5px}
    button:hover{background:#234c7e}
    button:disabled{opacity:.65;cursor:wait}
    .notice{display:none;border-radius:11px;padding:12px 14px;font-size:13px;line-height:1.8;margin:0 0 16px}
    .notice.error{display:block;background:#fff0f0;color:#a52b2b;border:1px solid #ffd4d4}
    .notice.success{display:block;background:#edf9f1;color:#176b3a;border:1px solid #ccebd6}
    .foot{font-size:12px;color:#7a8798;line-height:1.9;text-align:center;margin:16px 8px 0}
    .ltr{direction:ltr;unicode-bidi:plaintext}
    @media(max-width:420px){body{padding:14px}.card{border-radius:17px}}
  </style>
</head>
<body>
  <main class="shell">
    <div class="brand"><span class="mark" aria-hidden="true">IL</span><span>ایلیانا لیفت</span></div>
    <section class="card" aria-labelledby="title">
      <span class="tag">محیط آزمایشی · Preview</span>
      <h1 id="title">ساخت حساب کاربری</h1>
      <p class="intro">برای بررسی ورود و ذخیره‌سازی پروژه‌ها، یک حساب آزمایشی بسازید. اطلاعات این حساب فقط در پایگاه داده آزمایشی ثبت می‌شود.</p>
      <div id="notice" class="notice" role="status" aria-live="polite"></div>
      <form id="signup" novalidate>
        <div class="field">
          <label for="fullName">نام و نام خانوادگی</label>
          <input id="fullName" name="fullName" autocomplete="name" required minlength="2" maxlength="120">
        </div>
        <div class="field">
          <label for="email">ایمیل</label>
          <input id="email" name="email" type="email" inputmode="email" dir="ltr" autocomplete="email" required maxlength="254">
        </div>
        <div class="field">
          <label for="phone">شماره موبایل</label>
          <input id="phone" name="phone" type="tel" inputmode="tel" dir="ltr" autocomplete="tel" placeholder="09123456789" required>
        </div>
        <div class="field">
          <label for="password">رمز عبور</label>
          <input id="password" name="password" type="password" dir="ltr" autocomplete="new-password" minlength="8" maxlength="128" required>
        </div>
        <button id="submit" type="submit">ایجاد حساب آزمایشی</button>
      </form>
    </section>
    <p class="foot">این صفحه فقط برای آزمایش ثبت‌نام است؛ سایت عمومی و محیط طراحی هنوز منتشر نشده‌اند.</p>
  </main>
  <script>
    const form=document.getElementById('signup');
    const submit=document.getElementById('submit');
    const notice=document.getElementById('notice');
    const phone=document.getElementById('phone');
    const digits=value=>value.replace(/[۰-۹]/g,d=>'۰۱۲۳۴۵۶۷۸۹'.indexOf(d)).replace(/[٠-٩]/g,d=>'٠١٢٣٤٥٦٧٨٩'.indexOf(d));
    phone.addEventListener('input',()=>{phone.value=digits(phone.value);});
    function show(message,type){notice.textContent=message;notice.className='notice '+type;}
    form.addEventListener('submit',async event=>{
      event.preventDefault();
      notice.className='notice';
      const payload={
        fullName:document.getElementById('fullName').value.trim(),
        email:document.getElementById('email').value.trim(),
        phone:digits(phone.value).replace(/[\\s()-]/g,''),
        password:document.getElementById('password').value
      };
      if(payload.fullName.length<2){show('نام و نام خانوادگی را کامل وارد کنید.','error');return;}
      if(!/^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$/.test(payload.email)){show('ایمیل معتبر وارد کنید.','error');return;}
      if(!/^(?:09|\\+98|0098|98)?9?\\d{9}$/.test(payload.phone)){show('شماره موبایل معتبر وارد کنید.','error');return;}
      if(payload.password.length<8){show('رمز عبور باید حداقل ۸ نویسه باشد.','error');return;}
      submit.disabled=true;submit.textContent='در حال ساخت حساب…';
      try{
        const response=await fetch('/api/auth/signup',{method:'POST',credentials:'same-origin',headers:{'Content-Type':'application/json','Accept':'application/json'},body:JSON.stringify(payload)});
        const data=await response.json().catch(()=>({}));
        if(!response.ok){
          const messages={email_in_use:'این ایمیل قبلاً ثبت شده است.',rate_limited:'تعداد تلاش‌ها زیاد است؛ کمی بعد دوباره امتحان کنید.',invalid_input:'اطلاعات واردشده معتبر نیست؛ نام، ایمیل، شماره و رمز را بررسی کنید.',signup_storage_failed:'ذخیره حساب در پایگاه داده موقتاً با مشکل روبه‌رو شده است. لطفاً بعداً دوباره تلاش کنید.',signup_unavailable:'سامانه ثبت‌نام موقتاً قادر به پردازش رمز عبور نیست.',account_created_session_failed:'حساب ایجاد شده است، اما ورود خودکار انجام نشد. از صفحه ورود استفاده کنید.',password_reset_required:'روش رمز عبور این حساب قدیمی است و نیاز به بازیابی رمز دارد.',internal_error:'سرور هنگام ثبت‌نام با خطای داخلی روبه‌رو شد.'};
          show(messages[data.error]||'ثبت‌نام انجام نشد. لطفاً دوباره تلاش کنید.','error');
          return;
        }
        form.hidden=true;
        show('حساب آزمایشی با موفقیت ساخته شد و نشست ورود فعال است. توجه: داشبورد و محیط طراحی هنوز روی میزبان وب منتشر نشده‌اند.','success');
      }catch{
        show('ارتباط با سرور برقرار نشد. اتصال اینترنت را بررسی کنید.','error');
      }finally{
        submit.disabled=false;submit.textContent='ایجاد حساب آزمایشی';
      }
    });
  </script>
</body>
</html>`;
  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
      "content-security-policy": "default-src 'none'; style-src 'unsafe-inline'; script-src 'unsafe-inline'; connect-src 'self'; form-action 'self'; base-uri 'none'; frame-ancestors 'none'",
    },
  });
}
