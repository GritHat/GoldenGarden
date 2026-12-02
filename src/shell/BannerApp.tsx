// Ripreso da FarmaScudo: chi apre il link del QR dal browser Android vede «Apri nell'app».
// Il link intent:// apre l'app Giardino già collegata a questo server; se l'app manca, scarica l'APK.
import { useState } from 'react';
import { eNativo } from '../core/nativo';
import { ioCorrente } from '../core/io';

const android = typeof navigator !== 'undefined' && /Android/i.test(navigator.userAgent);

export function linkApp(): string {
  const q = new URLSearchParams({ server: location.protocol === 'https:' ? location.origin : location.host });
  const io = ioCorrente();
  if (io) q.set('io', io);
  const fallback = encodeURIComponent(`${location.origin}/Giardino.apk`);
  return `intent://connetti?${q}#Intent;scheme=giardino;package=app.giardino;S.browser_fallback_url=${fallback};end`;
}

export function BannerApp() {
  const [chiuso, setChiuso] = useState(() => { try { return sessionStorage.getItem('giardino:banner') === '1'; } catch { return false; } });
  if (!android || eNativo() || chiuso) return null;
  const chiudi = () => { setChiuso(true); try { sessionStorage.setItem('giardino:banner', '1'); } catch { /* */ } };
  return (
    <div className="mx-4 mt-2 rounded-2xl bg-notte-700 border border-oro-300/50 p-3 flex items-center gap-3">
      <a href={linkApp()} className="flex-1 rounded-xl bg-oro-300 text-notte-900 font-bold text-[18px] text-center py-3">Apri nell'app Giardino</a>
      <button onClick={chiudi} className="px-3 py-3 text-[16px] text-[var(--testo-tenue)]" aria-label="Continua nel browser">Resta qui</button>
    </div>
  );
}
