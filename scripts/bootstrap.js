// Load the editable application logic before mounting the original template.
(async () => {
  const status = document.getElementById('site-status');
  try {
    const logic = document.querySelector('script[data-dc-script]');
    const [publicResponse, guestResponse, reviewModule, response] = await Promise.all([fetch('/buhgerz-demo/api/public'), fetch('/buhgerz-demo/api/guest/session'), import('/buhgerz-demo/scripts/public-reviews.mjs'), fetch(logic.dataset.src)]);
    window.BUHGERZ_REVIEW_VIEW = reviewModule.publicReviewView;
    if (!publicResponse.ok) throw new Error('Сервер меню недоступен');
    window.BUHGERZ_PUBLIC = await publicResponse.json();
    window.BUHGERZ_GUEST = guestResponse.ok ? await guestResponse.json() : { authenticated: false };
    if (!response.ok) throw new Error(`Application failed to load (${response.status})`);
    logic.textContent = await response.text();

    await new Promise((resolve, reject) => {
      const runtime = document.createElement('script');
      runtime.src = 'vendor/dc-runtime.js';
      runtime.onload = resolve;
      runtime.onerror = () => reject(new Error('Template runtime failed to load'));
      document.head.appendChild(runtime);
    });
    requestAnimationFrame(() => status?.remove());
  } catch (error) {
    console.error('[BUHGERZ]', error);
    if (status) {
      status.textContent = 'Не удалось загрузить меню. Обновите страницу или позвоните: +7 928 099-53-53.';
      status.setAttribute('role', 'alert');
    }
  }
})();
