
# Roadmap Mestre de Produto - UniFinan 🚀

Este documento serve como a fonte da verdade para a evolução do UniFinan, de um MVP local para uma plataforma SaaS financeira completa, segura e escalável.

---

## 🏛️ 1. Arquitetura de Dados (Supabase Schema)

### Núcleo (Core Banking)
- **`profiles`** (Extensão de `auth.users`)
  - `id`, `email`, `full_name`, `avatar_url`, `created_at`.
- **`accounts`** (Contas Bancárias)
  - `id`, `user_id`, `name`, `type` (CHECKING, INVEST, CASH), `currency` (BRL, USD, EUR), `balance`, `bank_provider_id`.
- **`credit_cards`** (Cartões)
  - `id`, `user_id`, `name`, `limit`, `closing_day`, `due_day`, `brand`.
- **`transactions`**
  - `id`, `amount`, `currency`, `original_amount` (se houver conversão), `exchange_rate`, `description`, `date`, `type`, `status`, `category_id`, `tags` (vetorizável para busca), `attachment_url` (Supabase Storage).
- **`goals`** (Metas)
  - `id`, `target_amount`, `current_amount`, `currency`.

### Infraestrutura de IA & Busca (pgvector)
- **`transaction_embeddings`**
  - `transaction_id`, `embedding` (vector(1536)): Armazena vetorização de (descrição + valor + hora + geo) para autocomplete preditivo.

### Configurações e Segurança
- **`user_settings`**
  - `privacy_mode`, `biometrics_enabled`, `base_currency` (Moeda padrão de visualização).
- **`secrets_vault`** (Supabase Vault)
  - Armazenamento de chaves de API de terceiros (Tokens Open Finance) criptografados no banco.

---

## ⚙️ 2. DevOps & Quality Assurance (CI/CD)

A qualidade será garantida através de uma pipeline rigorosa no **GitHub Actions**.

### Estratégia de Testes
1.  **Unitários (Vitest)**: Executados a cada *commit*. Cobrem lógica de negócios (`useFinancialStats`, parsers).
2.  **Componentes Isolados (Storybook + Chromatic)**: Documentação visual e testes de regressão visual para o Design System.
3.  **End-to-End (Playwright)**: Testes automatizados de fluxos críticos (Login, Criar Transação, Pagar Fatura) rodando em ambiente de Staging.
4.  **SAST (Static Application Security Testing)**: Integração com **SonarQube** ou **CodeQL** para análise estática de vulnerabilidades no código antes do Merge.
5.  **DAST (Dynamic AST)**: **OWASP ZAP** rodando contra o ambiente de Staging para detectar falhas de segurança em tempo de execução.
6.  **Performance/Estresse (K6)**: Scripts simulando 1.000+ usuários simultâneos inserindo transações para validar concorrência do banco e Edge Functions.

### Pipeline de Deploy
1.  **PR Check**: Lint + Unit Tests + SAST.
2.  **Merge to Main**: Build -> Deploy to Staging (Vercel Preview) -> DAST + E2E -> Deploy to Production (se passar).

---

## ⚡ 3. Infraestrutura Avançada & Escalabilidade

### Cache Distribuído (Redis)
- **Objetivo**: Reduzir latência em dados de leitura frequente (ex: taxas de câmbio, configurações globais, sessões de usuário).
- **Implementação**: Utilizar **Upstash (Serverless Redis)** integrado ao Supabase.
- **Estratégia**: *Cache-aside*. O app verifica o Redis; se falhar, busca no Supabase e popula o Redis (TTL 1 hora).

### Realtime Database
- **Supabase Realtime**: Utilizar o recurso nativo de "Postgres Changes" do Supabase.
- **Caso de Uso**: Atualização instantânea do Dashboard quando o parceiro(a) insere uma despesa.

### Armazenamento de Arquivos
- **Supabase Storage**: Bucket privado `receipts` para comprovantes e notas fiscais (PDF/IMG).
- **Regras**: Apenas o dono da transação (ou membro da família) pode ler/baixar.

### Observabilidade & Logs
- **Logs de Aplicação (Erro/Crash)**: **Sentry**. Rastreamento de stack traces e sessões com erro.
- **Logs de Auditoria/Comportamento**: **PostHog**. "Quem clicou onde", "Quem alterou a configuração X".
- **Logs de Backend**: **Supabase Logs** (Logflare).
- **Visualização**: Dashboards do PostHog são suficientes para métricas de produto. Se a escala exigir métricas de infra (CPU/RAM do DB), integrar **Grafana** conectada às métricas do Supabase.

### Busca Vetorial & Autocomplete Inteligente
- **Tecnologia**: Supabase `pgvector`.
- **Feature**: Quando o usuário começa a digitar "Ub...", o sistema busca vetores similares baseados em:
  - Geolocalização atual.
  - Horário do dia (ex: Uber de manhã vs noite).
  - Dia da semana.
  - Valor aproximado.
- **Resultado**: Sugestão automática de categoria e tags.

---

## 💰 4. Modelo de Negócio & Comercialização

### Plano de Monetização (SaaS B2C)
Pesquisa de mercado (Brasil): Apps concorrentes cobram entre R$ 14,90 e R$ 29,90/mês.

1.  **Plano Free (Freemium)**
    - Lançamentos manuais ilimitados.
    - Sem sincronização bancária.
    - Sem IA.
    - Anúncios discretos.

2.  **Plano Casal Pro (R$ 19,90/mês)**
    - Sincronização Open Finance (Belvo).
    - IA (Gemini) para dicas e leitura de notas.
    - Multimoedas.
    - Sem anúncios.
    - Suporte prioritário.

3.  **Plano Família/Lifetime (R$ 29,90/mês ou R$ 299 único)**
    - Até 5 membros.
    - Gestão de mesada para filhos.
    - Exportação avançada.

### Canais de Suporte & Troubleshooting
- **Nível 1 (Bot)**: Chatbot com IA (baseado na documentação do usuário) via Intercom/Crisp.
- **Nível 2 (Humano)**: Ticket via email integrado ao Zendesk ou ferramenta interna.
- **Diagnóstico**: O usuário pode enviar um "Relatório de Diagnóstico" pelo app, que empacota logs locais e estado do Redux/Context para o suporte.

---

## 🌍 5. Hospedagem (Top 5 Plataformas React)

Considerando a stack (Vite + React 19 + Node.js tooling):

1.  **Vercel** (Recomendada): Melhor integração com Next.js/Vite, Edge Networks globais, DX superior.
2.  **Netlify**: Excelente alternativa, muito forte em gestão de formulários e Edge Functions.
3.  **Cloudflare Pages**: A mais rápida e barata em escala. Infraestrutura robusta.
4.  **AWS Amplify**: Se o projeto precisar escalar serviços AWS nativos (Cognito, Lambda) no futuro.
5.  **Railway**: Ótimo se precisar de backend Node.js customizado rodando junto com o frontend (embora usemos Supabase).

**Recomendação**: **Vercel** para Frontend + **Supabase** para Backend.

---

## 📜 6. Governança e Diretrizes

### Documentation & Design System
- **Chromatic/Storybook**: Hospedar biblioteca de componentes isolada. Permite que designers validem a implementação sem rodar o app.
- **ADRs (Architecture Decision Records)**:
  - Local: `docs/guidelines/ADRs/`
  - Regra: Decisões arquiteturais importantes (ex: "Usar Redis", "Mudar para Tailwind") devem ser registradas em arquivos Markdown curtos (< 150 linhas).

### Multimoedas (Currency Layer)
- Integração com API de Câmbio (ex: `exchangerate-api.com` ou `Open Exchange Rates`).
- O banco salva: `valor original` (ex: 10 EUR) e `valor convertido` (ex: 55 BRL) na data da transação.
- Dashboard permite alternar a "Moeda Base" de visualização.

---

## 7. Fases de Implementação (Atualizado)

### Fase 1: Fundação & Segurança (P0)
- Auth, Vault, Policies RLS.

### Fase 2: Core Banking & Qualidade (P1)
- CRUD, Pipeline CI/CD, Testes Unitários.

### Fase 3: Inteligência & Dados (P2)
- Busca Vetorial, Redis Cache, Integração Open Finance.

### Fase 4: Monetização & Scale (P3)
- Stripe, Multi-moedas, Testes de Carga (K6).
