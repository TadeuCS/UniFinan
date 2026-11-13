import { test as base, expect, type Page, type Locator } from '@playwright/test';

/**
 * Fixture base dos testes e2e (modo demo, sem backend).
 * - Bloqueia requisicoes externas (Google Fonts, esm.sh, fav.farm...): deixa os testes herméticos e rapidos.
 * - Limpa localStorage/sessionStorage antes de cada teste (uma vez por teste, nao a cada reload).
 * - Coleta erros de console / pageerror e expoe em `errors`.
 */
export const test = base.extend<{ errors: string[] }>({
  errors: async ({ page }, use) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(`pageerror: ${e.message}`));
    page.on('console', (m) => {
      if (m.type() !== 'error') return;
      const text = m.text();
      // falhas de rede de recursos externos bloqueados nao sao bug do app
      if (/Failed to load resource|net::ERR_/i.test(text)) return;
      errors.push(`console.error: ${text}`);
    });
    await use(errors);
  },
  page: async ({ page, context }, use) => {
    await context.route(/^https?:\/\/(?!localhost|127\.0\.0\.1)/, (route) => route.abort());
    // Sem a fonte Material Symbols (bloqueada), o nome do icone vira texto e quebra o layout.
    // Este CSS substitui a fonte: cada icone ocupa 1em x 1em e o texto excedente e cortado.
    await context.route(/fonts\.googleapis\.com/, (route) =>
      route.fulfill({
        contentType: 'text/css',
        body: '.material-symbols-rounded{display:inline-block;width:1em;height:1em;overflow:hidden;white-space:nowrap;line-height:1;vertical-align:middle;}',
      }),
    );
    // limpa o storage apenas na primeira navegacao do teste (nao a cada reload)
    await page.addInitScript(() => {
      if (!sessionStorage.getItem('__e2e_cleared')) {
        try {
          localStorage.clear();
          // Sem estado salvo o app demo hidrata INITIAL_STATE (conta "Carteira", membros e notificacoes de
          // exemplo; desde o PR #10 isso nao e mais sobrescrito por um estado vazio). Os specs partem do app
          // vazio, entao partimos de um estado salvo sem esses dados de exemplo.
          localStorage.setItem(
            'finance_app_state_v4',
            JSON.stringify({ accounts: [], creditCards: [], notifications: [], familyMembers: [] }),
          );
          sessionStorage.setItem('__e2e_cleared', '1');
        } catch {
          /* ignore */
        }
      }
    });
    await use(page);
  },
});

export { expect };

/** Navega para uma rota do HashRouter (ex.: `/transactions`). */
export async function go(page: Page, route: string) {
  // Carga completa direto numa rota privada perde a rota (ver BUG-12: o usuario so e setado depois do
  // primeiro render e o ProtectedRoute redireciona para /login -> /). Entao carregamos a home primeiro e
  // depois trocamos o hash (navegacao interna, como um clique em link).
  if (!page.url().startsWith('http')) {
    await page.goto('/', { waitUntil: 'domcontentloaded' });
    await page.locator('main').first().waitFor({ state: 'visible' });
  }
  // apos reload o usuario demo so e setado depois do 1o render: espere o shell privado antes de trocar o hash
  await page.locator('main').first().waitFor({ state: 'visible', timeout: 5_000 }).catch(() => {});
  if (route === '/' && /#\/?$/.test(page.url())) return;
  await page.goto(`/#${route}`, { waitUntil: 'domcontentloaded' });
  await page.locator('#root > *').first().waitFor({ state: 'attached' });
}

/** Carga completa direta em uma rota privada (sem passar pela home) — usado para testar deep link / reload. */
export async function goDeep(page: Page, route: string) {
  await page.goto(`/#${route}`, { waitUntil: 'domcontentloaded' });
  // espera o shell privado (o usuario demo so e setado depois do 1o render) e confere que a rota foi mantida
  await page.locator('main').first().waitFor({ state: 'visible' });
  await expect(page).toHaveURL(new RegExp(`#${route.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`));
}

export const isMobile = (page: Page) => (page.viewportSize()?.width ?? 1440) < 768;

/** Valor numerico (em reais) lido de um texto como "R$ 1.234,56" / "-R$ 10,00". */
export function parseBRL(text: string): number {
  const m = text.replace(/\s/g, '').match(/(-)?R?\$?(-)?([\d.]+,\d{2})/);
  if (!m) return NaN;
  const n = parseFloat(m[3].replace(/\./g, '').replace(',', '.'));
  return m[1] || m[2] ? -n : n;
}

/** Abre o drawer lateral no mobile (no desktop a sidebar ja esta visivel). */
export async function openMenu(page: Page) {
  if (isMobile(page)) {
    await page.getByRole('button', { name: 'Abrir menu' }).click();
  }
}

/** Registra no relatorio do teste alvos de toque < 44px (nao falha o teste). */
export async function auditTouchTargets(page: Page, label: string, scope?: Locator) {
  if (!isMobile(page)) return;
  const root = scope ?? page.locator('body');
  const small = await root
    .locator('button:visible, a[href]:visible, [role="button"]:visible, select:visible, input:visible')
    .evaluateAll((els) =>
      els
        .map((el) => {
          const r = (el as HTMLElement).getBoundingClientRect();
          const name =
            el.getAttribute('aria-label') || (el.textContent || '').trim().slice(0, 30) || el.tagName.toLowerCase();
          return { name, w: Math.round(r.width), h: Math.round(r.height) };
        })
        .filter((x) => x.w > 0 && x.h > 0 && (x.w < 44 || x.h < 44)),
    );
  test.info().annotations.push({
    type: 'touch-target',
    description: `${label}: ${small.length} controles < 44px${
      small.length ? ' -> ' + small.slice(0, 8).map((s) => `${s.name} (${s.w}x${s.h})`).join('; ') : ''
    }`,
  });
}

/** Registra controles sem nome acessivel e inputs sem label (nao falha o teste). */
export async function auditA11y(page: Page, label: string) {
  const res = await page.evaluate(() => {
    const visible = (el: Element) => {
      const r = (el as HTMLElement).getBoundingClientRect();
      return r.width > 0 && r.height > 0;
    };
    // texto de icones Material (ligaduras) conta como texto no DOM, entao so consideramos aria-label/title/texto
    const unnamed = [...document.querySelectorAll('button, a[href]')]
      .filter(visible)
      .filter((el) => !(el.getAttribute('aria-label') || el.getAttribute('title') || (el.textContent || '').trim()))
      .map((el) => el.outerHTML.slice(0, 80));
    const unlabeled = [...document.querySelectorAll('input:not([type=hidden]), select, textarea')]
      .filter(visible)
      .filter((el) => {
        const i = el as HTMLInputElement;
        if (el.getAttribute('aria-label') || el.getAttribute('aria-labelledby')) return false;
        if (i.labels && i.labels.length) return false;
        if (el.closest('label')) return false;
        return true;
      })
      .map((el) => `${el.tagName.toLowerCase()}[${el.getAttribute('type') ?? ''}] placeholder="${el.getAttribute('placeholder') ?? ''}"`);
    return { unnamed, unlabeled };
  });
  test.info().annotations.push({
    type: 'a11y',
    description: `${label}: ${res.unnamed.length} botoes/links sem nome; ${res.unlabeled.length} inputs sem label${
      res.unlabeled.length ? ' -> ' + res.unlabeled.slice(0, 6).join('; ') : ''
    }`,
  });
}
