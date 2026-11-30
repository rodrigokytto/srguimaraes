-- Receita lida pela foto (modelo de visão) só vale depois da conferência do optometrista.
-- `origem` diz de onde vieram os valores; `conferida_por`/`conferida_em` registram quem conferiu.
-- Receita digitada nasce conferida por quem digitou; a lida pela foto nasce pendente.
ALTER TABLE otica.receita ADD COLUMN IF NOT EXISTS origem text NOT NULL DEFAULT 'digitada';
ALTER TABLE otica.receita ADD COLUMN IF NOT EXISTS conferida_por text;
ALTER TABLE otica.receita ADD COLUMN IF NOT EXISTS conferida_em timestamptz;
ALTER TABLE otica.receita DROP CONSTRAINT IF EXISTS receita_origem;
ALTER TABLE otica.receita ADD CONSTRAINT receita_origem CHECK (origem IN ('digitada', 'foto_ia'));
ALTER TABLE otica.receita DROP CONSTRAINT IF EXISTS receita_conferencia;
ALTER TABLE otica.receita ADD CONSTRAINT receita_conferencia
 CHECK ((conferida_por IS NULL) = (conferida_em IS NULL));

-- A trilha passa a registrar também a conferência (quem conferiu qual receita, sem valores).
ALTER TABLE otica.receita_acesso DROP CONSTRAINT IF EXISTS receita_acesso_acao_check;
ALTER TABLE otica.receita_acesso DROP CONSTRAINT IF EXISTS receita_acesso_acao;
ALTER TABLE otica.receita_acesso ADD CONSTRAINT receita_acesso_acao CHECK (acao IN ('ler', 'gravar', 'conferir'));
