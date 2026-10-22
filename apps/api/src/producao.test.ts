import { describe, expect, it } from "vitest";
import { validarProducao } from "./producao.ts";

const base = {
  MODULOS_HABILITADOS: "core,pessoas,crm,imobiliaria",
  AMBIENTE_IMPLANTACAO: "producao",
  NODE_ENV: "production",
  IMOB_REPOSITORIO: "postgres",
  GRUPO_REPOSITORIO: "postgres",
  DATABASE_URL: "postgres://plataforma_app@localhost/plataforma",
  PAINEL_SEGREDO: "s".repeat(64),
  SITE_URL_PUBLICA: "https://casa.exemplo.invalid",
  MIGRACOES_MODO: "verificar",
};
describe("Perfil de produção", () => {
  it("aceita configuração persistente e não interfere no piloto", () => {
    expect(() => validarProducao(base)).not.toThrow();
    expect(() => validarProducao({ NODE_ENV: "production" })).not.toThrow();
  });
  it.each(["DATABASE_URL", "PAINEL_SEGREDO", "SITE_URL_PUBLICA", "GRUPO_REPOSITORIO", "IMOB_REPOSITORIO"])(
    "exige %s e não mostra segredos",
    (campo) => {
      expect(() => validarProducao({ ...base, [campo]: "" })).toThrow(campo);
    },
  );
  it("recusa banco volátil, URL insegura e migração automática", () => {
    expect(() => validarProducao({ ...base, GRUPO_REPOSITORIO: "memoria" })).toThrow();
    expect(() => validarProducao({ ...base, SITE_URL_PUBLICA: "http://exemplo.invalid" })).toThrow();
    expect(() => validarProducao({ ...base, MIGRACOES_MODO: "aplicar" })).toThrow();
  });
  it("central de documentos em produção só com bucket privado", () => {
    expect(() => validarProducao({ ...base, MODULOS_HABILITADOS: "core,documentos" })).toThrow("DOCUMENTOS_GCS");
    expect(() => validarProducao({ ...base, MODULOS_HABILITADOS: undefined })).toThrow("DOCUMENTOS_GCS");
    expect(() =>
      validarProducao({ ...base, MODULOS_HABILITADOS: "core,documentos", DOCUMENTOS_GCS: "gs://bucket-privado/docs" }),
    ).not.toThrow();
    expect(() => validarProducao({ ...base, MODULOS_HABILITADOS: "core,credito" })).not.toThrow();
  });
  it("recusa domínio de origem alheio e seed de demonstração", () => {
    expect(() => validarProducao({ ...base, PORTAL_ORIGENS_PERMITIDAS: "https://invasor.invalid" })).toThrow();
    expect(() => validarProducao({ ...base, IMOB_ACERVO: "demonstracao" })).toThrow();
  });
});
