import { lazy, type ComponentType } from 'react';

const RELOAD_KEY = 'chunk_reload_once';

const flag = {
  get: () => { try { return sessionStorage.getItem(RELOAD_KEY) === '1'; } catch { return false; } },
  set: () => { try { sessionStorage.setItem(RELOAD_KEY, '1'); } catch { /* sem sessionStorage */ } },
  clear: () => { try { sessionStorage.removeItem(RELOAD_KEY); } catch { /* sem sessionStorage */ } },
};

/**
 * React.lazy resiliente: tenta o import() de novo uma vez; se falhar, recarrega a pagina uma unica vez
 * (flag em sessionStorage evita loop) e, persistindo a falha, deixa o erro subir ao ErrorBoundary.
 */
export function lazyWithRetry<T extends ComponentType<any>>(factory: () => Promise<{ default: T }>) {
  return lazy(async () => {
    try {
      const mod = await factory().catch(() => factory());
      flag.clear();
      return mod;
    } catch (error) {
      if (!flag.get()) {
        flag.set();
        window.location.reload();
        return new Promise<{ default: T }>(() => { /* pagina recarregando */ });
      }
      throw error;
    }
  });
}
