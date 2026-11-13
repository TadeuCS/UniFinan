import { useEffect, useRef } from 'react';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

// Pilha de dialogs abertos: so o do topo reage a Esc e Tab (modal sobre gaveta).
const stack: symbol[] = [];

/**
 * Comportamento de dialog: foco inicial no primeiro elemento focavel, armadilha de foco,
 * Esc chama onClose (so no dialog do topo) e o foco volta ao elemento que abriu.
 * Monte o componente que usa o hook somente enquanto o dialog estiver aberto.
 */
export const useDialog = (containerRef: React.RefObject<HTMLElement | null>, onClose: () => void) => {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;

  useEffect(() => {
    const id = Symbol('dialog');
    stack.push(id);
    const opener = document.activeElement as HTMLElement | null;
    const container = containerRef.current;

    const focusables = () => Array.from(container?.querySelectorAll<HTMLElement>(FOCUSABLE) ?? []).filter(el => el.offsetParent !== null || el === document.activeElement);
    const first = focusables()[0];
    if (first) first.focus();
    else container?.focus();

    const onKey = (e: KeyboardEvent) => {
      if (stack[stack.length - 1] !== id) return;
      if (e.key === 'Escape') {
        e.stopPropagation();
        e.preventDefault();
        closeRef.current();
        return;
      }
      if (e.key !== 'Tab' || !container) return;
      const items = focusables();
      if (items.length === 0) { e.preventDefault(); container.focus(); return; }
      const firstEl = items[0];
      const lastEl = items[items.length - 1];
      const active = document.activeElement;
      // foco no proprio container (ex.: clique no texto do dialog) ou fora dele: Tab entra no primeiro, Shift+Tab no ultimo
      if (e.shiftKey && (active === firstEl || active === container || !container.contains(active))) { e.preventDefault(); lastEl.focus(); }
      else if (!e.shiftKey && (active === lastEl || active === container || !container.contains(active))) { e.preventDefault(); firstEl.focus(); }
    };
    document.addEventListener('keydown', onKey);

    return () => {
      document.removeEventListener('keydown', onKey);
      const i = stack.indexOf(id);
      if (i >= 0) stack.splice(i, 1);
      if (opener && document.contains(opener)) opener.focus();
    };
  }, [containerRef]);
};
