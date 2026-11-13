import React, { Suspense, useEffect, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { ErrorBoundary } from '@app/ErrorBoundary';

// Fallback acessivel; so monta o texto apos 200ms (evita piscar e nao depende de animacao CSS).
const PageFallback: React.FC = () => {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setVisible(true), 200);
    return () => clearTimeout(t);
  }, []);
  return (
    <div role="status" className="py-16 flex items-center justify-center text-sm text-slate-600 dark:text-slate-400">
      {visible ? 'Carregando…' : null}
    </div>
  );
};

/** Outlet com erro + Suspense: o shell ja montado permanece; so a area da pagina mostra fallback/erro. */
export const SuspenseOutlet: React.FC = () => {
  const { pathname } = useLocation();
  return (
    <ErrorBoundary key={pathname}>
      <Suspense fallback={<PageFallback />}>
        <Outlet />
      </Suspense>
    </ErrorBoundary>
  );
};
