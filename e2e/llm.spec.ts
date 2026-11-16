import { test, expect, go } from './fixtures';

const OR = '**/openrouter.ai/api/v1/chat/completions';
const reply = (content: string) => ({ status: 200, contentType: 'application/json', body: JSON.stringify({ choices: [{ message: { content } }] }) });
// 1x1 PNG
const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==', 'base64');

// o fixture bloqueia hosts externos em `context.route`; rotas da `page` têm prioridade sobre as do contexto
test.describe('LLM (OpenRouter, sempre interceptado)', () => {
  test('gamificação: sugestão de recompensa', async ({ page, errors }) => {
    let body: any;
    await page.route(OR, (route) => { body = route.request().postDataJSON(); return route.fulfill(reply('Um passeio no parque 🌳')); });
    await go(page, '/gamification');
    await page.getByRole('button', { name: 'Sugerir recompensa' }).click();
    await expect(page.getByText('Um passeio no parque 🌳')).toBeVisible();
    expect(body.model).toBeTruthy();
    expect(body.messages[0].role).toBe('user');
    expect(errors).toEqual([]);
  });

  for (const [status, label] of [[401, 'chave inválida'], [429, 'limite de uso']] as const) {
    test(`gamificação: erro ${status} mostra mensagem (${label})`, async ({ page }) => {
      await page.route(OR, (route) => route.fulfill({ status, contentType: 'application/json', body: '{}' }));
      await go(page, '/gamification');
      await page.getByRole('button', { name: 'Sugerir recompensa' }).click();
      await expect(page.getByRole('alert')).toContainText('Não foi possível gerar a sugestão');
    });
  }

  test('recibo: preenche o formulário com o JSON da IA', async ({ page }) => {
    let body: any;
    await page.route(OR, (route) => { body = route.request().postDataJSON(); return route.fulfill(reply('```json\n{"amount": 42.5, "date": "2026-03-10", "description": "Padaria Teste", "categoryGuess": "Alimentação"}\n```')); });
    await go(page, '/new-transaction');
    await page.getByLabel('Foto do cupom').setInputFiles({ name: 'cupom.png', mimeType: 'image/png', buffer: PNG });
    await expect(page.getByLabel('Descrição')).toHaveValue('Padaria Teste');
    expect(body.messages[0].content.some((p: any) => p.type === 'image_url')).toBe(true);
  });

  test('recibo: JSON inválido mostra erro e não preenche', async ({ page }) => {
    await page.route(OR, (route) => route.fulfill(reply('desculpe, não consegui')));
    await go(page, '/new-transaction');
    await page.getByLabel('Foto do cupom').setInputFiles({ name: 'cupom.png', mimeType: 'image/png', buffer: PNG });
    await expect(page.getByText('Não foi possível ler a nota')).toBeVisible();
  });
});
