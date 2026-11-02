-- Cadastro aditivo: não migra nem altera contratos/cobranças legados.
CREATE TABLE portal.locacao_contrato (
 tenant_id uuid NOT NULL, empresa_id uuid NOT NULL, id uuid NOT NULL,
 revisao integer NOT NULL CHECK(revisao>0), estado text NOT NULL CHECK(estado='rascunho'),
 referencia text NOT NULL CHECK(length(referencia) BETWEEN 1 AND 100), imovel_id uuid,
 inicio date, fim date, valor_aluguel_centavos bigint CHECK(valor_aluguel_centavos BETWEEN 0 AND 1000000000000),
 dia_vencimento integer CHECK(dia_vencimento BETWEEN 1 AND 31), indice text CHECK(indice IN ('IGPM','IPCA','FIXO')),
 mes_reajuste integer CHECK(mes_reajuste BETWEEN 1 AND 12), garantia_tipo text CHECK(garantia_tipo IN ('fiador','caucao','seguro_fianca','titulo_capitalizacao','sem_garantia')),
 taxa_adm_tipo text CHECK(taxa_adm_tipo IN ('percentual','fixa')),taxa_adm_valor bigint CHECK(taxa_adm_valor BETWEEN 0 AND 1000000000000),
 taxa_primeira_locacao_centavos bigint CHECK(taxa_primeira_locacao_centavos BETWEEN 0 AND 1000000000000),
 multa_rescisao_meses double precision CHECK(multa_rescisao_meses BETWEEN 0 AND 24),
 criado_por text NOT NULL,criado_em timestamptz NOT NULL,atualizado_em timestamptz NOT NULL,
 PRIMARY KEY(tenant_id,empresa_id,id),CHECK(fim IS NULL OR inicio IS NULL OR fim>=inicio),
 CHECK(taxa_adm_tipo IS DISTINCT FROM 'percentual' OR taxa_adm_valor IS NULL OR taxa_adm_valor<=10000)
);
CREATE TABLE portal.locacao_parte (
 tenant_id uuid NOT NULL,empresa_id uuid NOT NULL,contrato_id uuid NOT NULL,pessoa_id uuid NOT NULL,
 papel text NOT NULL CHECK(papel IN ('locador','locatario','fiador','procurador')),
 percentual_repasse integer CHECK(percentual_repasse BETWEEN 0 AND 10000),ordem integer NOT NULL CHECK(ordem>=0),
 PRIMARY KEY(tenant_id,empresa_id,contrato_id,pessoa_id,papel),
 FOREIGN KEY(tenant_id,empresa_id,contrato_id) REFERENCES portal.locacao_contrato(tenant_id,empresa_id,id),
 CHECK(papel='locador' OR percentual_repasse IS NULL)
);
CREATE TABLE portal.locacao_evento (
 tenant_id uuid NOT NULL,empresa_id uuid NOT NULL,id uuid NOT NULL,contrato_id uuid,
 acao text NOT NULL,ator text NOT NULL,em timestamptz NOT NULL,antes jsonb,depois jsonb,
 PRIMARY KEY(tenant_id,empresa_id,id)
);
CREATE INDEX locacao_evento_contrato ON portal.locacao_evento(tenant_id,empresa_id,contrato_id,em);
CREATE INDEX locacao_contrato_atualizado ON portal.locacao_contrato(tenant_id,empresa_id,atualizado_em);
alter table "portal"."locacao_contrato" enable row level security;
alter table "portal"."locacao_contrato" force row level security;
create policy isolamento_tenant on "portal"."locacao_contrato"
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);
alter table "portal"."locacao_parte" enable row level security;
alter table "portal"."locacao_parte" force row level security;
create policy isolamento_tenant on "portal"."locacao_parte"
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);
alter table "portal"."locacao_evento" enable row level security;
alter table "portal"."locacao_evento" force row level security;
create policy isolamento_tenant on "portal"."locacao_evento"
  using (tenant_id = current_setting('app.tenant_id', true)::uuid)
  with check (tenant_id = current_setting('app.tenant_id', true)::uuid);
