import React, { Suspense } from 'react';
import { Outlet } from 'react-router-dom';

// Fallback acessivel; so aparece apos 200ms (evita piscar quando o chunk carrega rapido).
const PageFallback: React.FC = () => (
  <div
    role="status"
    className="py-16 flex items-center justify-center text-sm text-slate-600 dark:text-slate-400 opacity-0 [animation:fade-in_0.2s_ease-out_0.2s_forwards]"
  >
    Carregando…
  </div>
);

/** Outlet com Suspense: o shell (layout) ja montado permanece; so a area da pagina mostra o fallback. */
export const SuspenseOutlet: React.FC = () => (
  <Suspense fallback={<PageFallback />}>
    <Outlet />
  </Suspense>
);
