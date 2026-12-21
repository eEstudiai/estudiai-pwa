if ('serviceWorker' in navigator && window.isSecureContext) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/estudiai-pwa/service-worker.js', { scope: '/estudiai-pwa/' }).catch((error) => {
      console.warn('Não foi possível registrar o service worker do EstudaIA.', error);
    });
  });
}
