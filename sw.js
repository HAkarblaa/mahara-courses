self.addEventListener('fetch', event => {
  const request = event.request;
  if (request.mode !== 'navigate' || request.method !== 'GET'
      || !request.url.startsWith(self.registration.scope)) return;
  event.respondWith(fetch(request).catch(() => new Response(
    '<!doctype html><html lang="ar" dir="rtl"><meta charset="utf-8"><meta name="viewport" content="width=device-width"><title>دورات</title><p>اتصل بالإنترنت وافتح دورات مرة ثانية.</p><a href="./">إعادة المحاولة</a></html>',
    {headers:{'Content-Type':'text/html; charset=utf-8'}, status:503},
  )));
});
