-- Nova fonte oficial: imóveis da União à venda (SPU, portal vendasgov).
alter table leiloes.oportunidade drop constraint if exists oportunidade_fonte_check;
alter table leiloes.oportunidade
  add constraint oportunidade_fonte_check
  check (fonte in ('caixa', 'uniao', 'judicial', 'banco', 'extrajudicial', 'manual'));
