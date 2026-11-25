-- Perfil de consumo pelo Open Finance para atendimento e oferta: finalidade própria, separada da análise de
-- crédito (`open_finance`), que só aceita consentimento explícito (regra em consentimentos.ts).
ALTER TYPE core.finalidade_tratamento ADD VALUE IF NOT EXISTS 'perfil_consumo';
