-- Colunas que o app já usa mas o banco ainda não guarda (CONTRATO-2L §7).
-- Aditiva e idempotente: colunas nulas, sem backfill, sem FK (a transação
-- original pode ser apagada sem arrastar a série).
-- APLICAR ANTES de publicar a versão do app que grava estes campos.
alter table public.transactions
  add column if not exists to_account_id uuid,
  add column if not exists parent_transaction_id uuid,
  add column if not exists invoice_card_id uuid,
  add column if not exists settled_bills jsonb;

comment on column public.transactions.to_account_id is 'Conta destino de uma TRANSFER';
comment on column public.transactions.parent_transaction_id is '1a ocorrência de uma série (parcelas/recorrência)';
comment on column public.transactions.invoice_card_id is 'Cartão a que uma fatura (bill) ou pagamento (pay) pertence';
comment on column public.transactions.settled_bills is 'Faturas baixadas por este pagamento, para reabrir no estorno';

-- Rollback (manual):
-- alter table public.transactions drop column if exists to_account_id, drop column if exists parent_transaction_id,
--   drop column if exists invoice_card_id, drop column if exists settled_bills;
