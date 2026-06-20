// Guarded service worker registration. Skips Lovable preview/iframe/dev.
export function registerServiceWorker() {
  if (typeof window === 'undefined' || !('serviceWorker' in navigator)) return;
  const host = window.location.hostname;
  const inIframe = window.self !== window.top;
  const isPreview =
    host.startsWith('id-preview--') ||
    host.startsWith('preview--') ||
    host.endsWith('lovableproject.com') ||
    host.endsWith('lovableproject-dev.com') ||
    host.endsWith('beta.lovable.dev');
  const killed = new URLSearchParams(window.location.search).get('sw') === 'off';
  if (!import.meta.env.PROD || inIframe || isPreview || killed) {
    // Make sure no stale SW lingers in dev/preview
    navigator.serviceWorker.getRegistrations?.().then((regs) => {
      regs.forEach((r) => { if (r.active?.scriptURL?.endsWith('/sw.js')) r.unregister(); });
    }).catch(() => {});
    return;
  }
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  });
}
