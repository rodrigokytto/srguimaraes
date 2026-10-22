-- Lembrete de revisão da receita da ótica usa dado de saúde (LGPD art. 11): finalidade própria,
-- que só aceita consentimento explícito (regra em consentimentos.ts).
ALTER TYPE core.finalidade_tratamento ADD VALUE IF NOT EXISTS 'lembrete_saude_visual';
