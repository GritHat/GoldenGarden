import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import './index.css';
import { App } from './shell/App';
import { eNativo } from './core/nativo';

// nell'app Android lo zoom con due dita è disattivato: la grandezza si sceglie con «Aa» (impaginazione sempre corretta)
if (eNativo()) document.querySelector('meta[name="viewport"]')?.setAttribute('content', 'width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');
import { useAspetto } from './core/aspetto';

function Radice() {
  const { aspetto } = useAspetto();
  return (
    <MotionConfig reducedMotion={aspetto.animazioni ? 'user' : 'always'}>
      <App />
    </MotionConfig>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Radice />
  </StrictMode>,
);
