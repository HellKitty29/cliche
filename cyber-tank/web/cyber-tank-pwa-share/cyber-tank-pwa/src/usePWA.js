import { useEffect, useState } from 'react';
export function usePWA() {
  const [online, setOnline] = useState(navigator.onLine);
  const [prompt, setPrompt] = useState(null);
  const [installed, setInstalled] = useState(() => window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true);
  const [registration, setRegistration] = useState(null);
  const [update, setUpdate] = useState(null);
  const [offlineReady, setOfflineReady] = useState(false);
  const [error, setError] = useState('');
  useEffect(() => {
    const connection = () => setOnline(navigator.onLine);
    const installPrompt = e => { e.preventDefault(); setPrompt(e); };
    const installedEvent = () => { setInstalled(true); setPrompt(null); };
    const display = window.matchMedia('(display-mode: standalone)');
    const modeChange = () => setInstalled(display.matches || navigator.standalone === true);
    window.addEventListener('online', connection); window.addEventListener('offline', connection);
    window.addEventListener('beforeinstallprompt', installPrompt); window.addEventListener('appinstalled', installedEvent);
    display.addEventListener('change', modeChange);
    return () => { window.removeEventListener('online', connection); window.removeEventListener('offline', connection); window.removeEventListener('beforeinstallprompt', installPrompt); window.removeEventListener('appinstalled', installedEvent); display.removeEventListener('change', modeChange); };
  }, []);
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator) || !window.isSecureContext) return;
    let active = true, cleanup = () => {};
    navigator.serviceWorker.register(`${import.meta.env.BASE_URL}sw.js`, { scope: import.meta.env.BASE_URL }).then(reg => {
      if (!active) return;
      setRegistration(reg);
      if (reg.waiting) setUpdate(reg.waiting);
      const found = () => {
        const worker = reg.installing;
        if (!worker) return;
        const changed = () => {
          if (!active) return;
          if (worker.state === 'installed') {
            if (navigator.serviceWorker.controller) setUpdate(worker);
            else setOfflineReady(true);
          }
          if (worker.state === 'redundant') setError('离线缓存未完成，可稍后重试。');
        };
        worker.addEventListener('statechange', changed);
      };
      reg.addEventListener('updatefound', found); found();
      cleanup = () => reg.removeEventListener('updatefound', found);
      navigator.serviceWorker.ready.then(() => { if (active) setOfflineReady(true); });
    }).catch(() => { if (active) setError('离线缓存暂不可用，联网时仍可使用。'); });
    return () => { active = false; cleanup(); };
  }, []);
  async function install() {
    if (!prompt) return false;
    await prompt.prompt(); const choice = await prompt.userChoice; setPrompt(null);
    return choice.outcome === 'accepted';
  }
  function applyUpdate() {
    if (!update) return;
    navigator.serviceWorker.addEventListener('controllerchange', () => window.location.reload(), { once: true });
    update.postMessage({ type: 'SKIP_WAITING' });
  }
  async function checkUpdate() { if (registration) await registration.update(); }
  return { online, installed, canInstall: !!prompt, install, update, applyUpdate, offlineReady, error, checkUpdate };
}
