
# Constituição do Produto - UniFinan

Este documento define a alma, o propósito, as regras legais e inegociáveis do aplicativo.

## 1. Licenciamento e Propriedade Intelectual

**Tipo de Licença: Proprietária Comercial (Closed Source)**

O **UniFinan** é um software comercial de código fechado.
- **Direitos**: Todos os direitos de cópia, modificação, distribuição e engenharia reversa são reservados exclusivamente aos proprietários do projeto.
- **Uso**: O acesso é concedido aos usuários finais mediante aceitação dos Termos de Uso e Política de Privacidade, sob o modelo de Software as a Service (SaaS).
- **Código Fonte**: O código fonte é considerado segredo industrial. Colaboradores devem assinar NDA (Non-Disclosure Agreement).

## 2. Missão
Transformar o controle financeiro de casais e famílias — frequentemente uma fonte de estresse — em uma jornada cooperativa, transparente e recompensadora ("Financial Bonding").

## 3. Princípios Fundamentais (Core Values)

### A. Segurança Primeiro (Security by Design)
Lidamos com dados financeiros sensíveis. Nenhuma funcionalidade nova é aprovada sem passar por validação de segurança (SAST/DAST). Dados sensíveis nunca são expostos em logs.

### B. Transparência Total, Julgamento Zero
O app mostra a realidade financeira sem culpar. O design deve evitar linguagem punitiva (vermelho excessivo, alertas agressivos) e focar em soluções.

### C. Performance é Funcionalidade
O app deve carregar em menos de 1.5s em redes 4G. Uma interface lenta causa desconfiança financeira.

### D. Simplicidade Radical
O lançamento manual deve levar menos de 5 segundos. A automação (Open Finance/IA) é a prioridade para reduzir fricção.

## 4. Personas Alvo

*   **O Casal Planejador**: Querem ver gráficos, projeções de meses futuros e controlar cada centavo.
*   **O Casal Ocupado**: Querem que o app faça tudo sozinho (Sincronização bancária + Categorização IA).

## 5. Regras de Negócio "Sagradas"

1.  **Dados Compartilhados**: A unidade atômica é a "Família", não o indivíduo. O padrão é visibilidade total entre parceiros.
2.  **Imutabilidade Auditável**: Transações não são deletadas fisicamente do banco (Hard Delete), apenas arquivadas (Soft Delete) para garantir integridade e histórico.
3.  **Privacidade**: O modelo de IA não deve ser treinado com dados pessoais identificáveis dos usuários.

