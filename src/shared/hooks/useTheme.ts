import { useApp } from '@app/providers/AppProvider';
import type { ThemeSetting } from '@shared/types';

/**
 * Tema unico do app. A fonte da verdade e `settings.theme` ('light' | 'dark' | 'system') no AppProvider.
 * - `theme`: tema EFETIVO ('light' | 'dark'), ja resolvido quando a preferencia e 'system';
 * - `preference`: o que o usuario escolheu;
 * - `setTheme(pref)`: define a preferencia; `toggleTheme()`: alterna claro/escuro (grava explicito).
 */
export const useTheme = () => {
  const { settings, resolvedTheme, setTheme } = useApp();
  const preference: ThemeSetting = settings.theme;

  const toggleTheme = () => setTheme(resolvedTheme === 'dark' ? 'light' : 'dark');

  return { theme: resolvedTheme, preference, setTheme, toggleTheme };
};
