# Família Finanças 💰

Bem-vindo ao **Família Finanças**, uma aplicação web progressiva (PWA) focada em ajudar casais a organizarem sua vida financeira através de cooperação, gamificação e inteligência artificial.

## 📚 Documentação do Projeto

Para entender profundamente como o projeto funciona e para onde ele vai, consulte os documentos de referência:

*   **[Changelog](./changelog.md)**: Histórico completo de funcionalidades e versões.
*   **[Arquitetura](./architecture.md)**: Detalhes técnicos, stack, estrutura de pastas e fluxo de dados.
*   **[Constituição](./constitutional.md)**: Visão de produto, missão e regras de design.
*   **[Índice de docs/](./docs/README.md)**: telas e funcionalidades (estado atual), padronização de UI, riscos e pendências, e como rodar o e2e.

## 🚀 Funcionalidades Principais

*   **Dashboard Intuitivo**: Visão clara de saldo atual vs. saldo projetado.
*   **Gestão de Cartões Inteligente**: Controle de faturas, limites e pagamentos integrados.
*   **Gamificação (Financial Bonding)**: Ganhe XP, suba de nível e mantenha streaks de economia.
*   **Consultor IA**: Receba sugestões de recompensas reais baseadas na sua economia semanal.
*   **Metas Compartilhadas**: Acompanhe o progresso de sonhos em comum (viagens, casa, carro).

## 🛠️ Instalação e Execução

Este projeto utiliza React + Vite.

1.  **Clone o repositório**
2.  **Instale as dependências** (se houver `package.json`, caso contrário, o ambiente WebContainer já gerencia):
    ```bash
    npm install
    ```
3.  **Configuração de Variáveis de Ambiente**:
    *   Crie um arquivo `.env` na raiz.
    *   Copie o conteúdo de `.env.example`.
    *   Insira sua chave do OpenRouter em `VITE_OPENROUTER_API_KEY` (o `.env.example` traz um token de desenvolvimento que será revogado antes do deploy). Provedor e modelo: `VITE_LLM_PROVIDER`, `VITE_LLM_MODEL`.
4.  **Rodar o projeto**:
    ```bash
    npm run dev
    ```

## Testes e2e

Playwright (modo demo, sem backend), projetos `mobile` e `desktop`, porta 5199, fuso fixo `America/Sao_Paulo`.

```bash
npm ci
npx playwright install --with-deps chromium   # ou: npm run test:e2e:install (maquina limpa / CI)
npm run test:e2e                              # contra o dev server
npm run test:e2e:build                        # E2E_BUILD=1: contra o build de producao
```

Bugs conhecidos: `e2e/BUGS.md`. `E2E_BUILD=1` valida o build de producao (chunks por rota).
Em CI (`CI=1`) valem `forbidOnly` e 1 retry.

## 🔮 Roadmap (Próximos Passos)

1.  Substituir o `localStorage` pelo **Supabase** para persistência real na nuvem.
2.  Implementar autenticação de usuários (Login Google/Apple).
3.  Desenvolver modo PWA instalável com Service Workers.

---
*Desenvolvido com foco em usabilidade, beleza e código limpo (SOLID/Clean Code).*
