import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { MotionConfig } from 'framer-motion';
import './index.css';
import { App } from './shell/App';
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
