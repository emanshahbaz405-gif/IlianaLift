export function previewLoginPage() {
  const html = `<!doctype html>
<html lang="fa" dir="rtl">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="robots" content="noindex,nofollow">
  <title>ورود آزمایشی | ایلیانا لیفت</title>
  <style>
    *{box-sizing:border-box}body{margin:0;min-height:100vh;display:grid;place-items:center;padding:24px;background:#f1f5f9;color:#0f172a;font-family:Tahoma,Arial,sans-serif}
    main{width:min(100%,440px);background:#fff;border:1px solid #e2e8f0;border-radius:18px;padding:28px;box-shadow:0 18px 48px #0f172a12}
    .tag{display:inline-block;background:#fff7ed;color:#9a3412;border-radius:999px;padding:6px 12px;font-size:12px}
    h1{font-size:23px;margin:18px 0 8px}p{color:#64748b;font-size:13px;line-height:1.9}
    label{display:block;font-size:13px;font-weight:700;margin:16px 0 7px}
    input{width:100%;height:46px;border:1px solid #cbd5e1;border-radius:9px;padding:0 12px;font:inherit;direction:ltr;text-align:left}
    button{width:100%;height:48px;margin-top:22px;border:0;border-radius:9px;background:#0f172a;color:#fff;font:inherit;font-weight:700;cursor:pointer}
    button:disabled{opacity:.55;cursor:wait}#status{min-height:48px;margin-top:14px;padding:10px;border-radius:9px;background:#f8fafc;white-space:pre-wrap}
    #status.error{background:#fef2f2;color:#991b1b}#status.success{background:#f0fdf4;color:#166534}
    a{color:#9a3412;font-size:13px}
  </style>
</head>
<body>
  <main>
    <span class="tag">محیط آزمایشی · Preview</span>
    <h1>ورود به حساب کاربری</h1>
    <p>برای بررسی احراز هویت و اعتبار نشست، با حساب آزمایشی قبلی وارد شوید. این صفحه فقط به Worker آزمایشی متصل است.</p>
    <form id="login" novalidate>
      <label for="email">ایمیل</label>
      <input id="email" name="email" type="email" autocomplete="username" required maxlength="254" dir="ltr">
      <label for="password">رمز عبور</label>
      <input id="password" name="password" type="password" autocomplete="current-password" required minlength="8" maxlength="128" dir="ltr">
      <button id="submit" type="button">ورود آزمایشی</button>
    </form>
    <p id="status" role="status" aria-live="polite">رمز عبور فقط هنگام فشردن دکمه ورود برای بررسی ارسال می‌شود؛ این صفحه آن را ذخیره نمی‌کند.</p>
    <a href="/register">ساخت حساب آزمایشی</a>
  </main>
  <script>
    (() => {
      const form = document.getElementById('login');
      const email = document.getElementById('email');
      const password = document.getElementById('password');
      const button = document.getElementById('submit');
      const statusNode = document.getElementById('status');
      let submitting = false;

      function show(message, type = '') {
        statusNode.textContent = message;
        statusNode.className = type;
      }

      async function login() {
        if (submitting) return;
        if (!email.value.trim() || !password.value) {
          show('لطفاً ایمیل و رمز عبور را وارد کنید.', 'error');
          return;
        }
        if (!email.checkValidity() || password.value.length < 8) {
          show('لطفاً قالب ایمیل و حداقل طول رمز عبور را بررسی کنید.', 'error');
          return;
        }

        submitting = true;
        button.disabled = true;
        show('در حال بررسی اطلاعات ورود…');
        const payload = { email: email.value.trim(), password: password.value };
        try {
          const response = await fetch('/api/auth/login', {
            method: 'POST',
            credentials: 'same-origin',
            headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
            body: JSON.stringify(payload)
          });
          const data = await response.json().catch(() => ({}));
          if (!response.ok) {
            const messages = {
              invalid_credentials: 'ایمیل یا رمز عبور صحیح نیست.',
              rate_limited: 'تعداد تلاش‌ها زیاد است؛ کمی بعد دوباره امتحان کنید.',
              password_reset_required: 'قالب رمز این حساب قدیمی است و نیاز به بازیابی رمز دارد.'
            };
            show(messages[data.error] || 'ورود انجام نشد. لطفاً دوباره تلاش کنید.', 'error');
            return;
          }
          password.value = '';
          show('ورود موفق بود؛ نشست امن ایجاد شد.\nحساب: ' + (data.user?.email || payload.email) + '\nمی‌توانید این صفحه را دوباره بارگذاری کنید تا اعتبار نشست را بررسی کنید.', 'success');
        } catch {
          show('ارتباط با سرویس آزمایشی برقرار نشد.', 'error');
        } finally {
          submitting = false;
          button.disabled = false;
        }
      }

      button.addEventListener('click', login);
      form.addEventListener('keydown', event => {
        if (event.key === 'Enter') {
          event.preventDefault();
          login();
        }
      });
    })();
  </script>
</body>
</html>`;
  return new Response(html, {
    status: 200,
    headers: {
      "content-type": "text/html; charset=utf-8",
      "cache-control": "no-store",
      "x-robots-tag": "noindex, nofollow",
    },
  });
}
