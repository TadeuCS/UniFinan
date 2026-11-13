import { lazy, type ComponentType } from 'react';

const RELOAD_KEY = 'chunk_reload_once';

const flag = {
  /** true somente se a flag foi gravada agora; false se ja existia ou se o sessionStorage falhou (nao recarregar). */
  claim: (): boolean => {
    try {
      if (sessionStorage.getItem(RELOAD_KEY) === '1') return false;
      sessionStorage.setItem(RELOAD_KEY, '1');
      return true;
    } catch {
      return false;
    }
  },
  clear: () => { try { sessionStorage.removeItem(RELOAD_KEY); } catch { /* sem sessionStorage */ } },
};

/**
 * Carrega o modulo tentando o import() de novo uma vez; se falhar, recarrega a pagina uma unica vez
 * (flag em sessionStorage evita loop). Sem conseguir gravar ou ler a flag, nao recarrega: o erro sobe ao ErrorBoundary.
 */
export async function loadWithRetry<T>(factory: () => Promise<T>): Promise<T> {
  try {
    const mod = await factory().catch(() => factory());
    flag.clear();
    return mod;
  } catch (error) {
    if (flag.claim()) {
      window.location.reload();
      return new Promise<T>(() => { /* pagina recarregando */ });
    }
    throw error;
  }
}

/** React.lazy resiliente (ver `loadWithRetry`). */
export function lazyWithRetry<T extends ComponentType<any>>(factory: () => Promise<{ default: T }>) {
  return lazy(() => loadWithRetry(factory));
}
