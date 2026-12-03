import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

/**
 * Validação Android de 03/12/2026 (O1), estendida às telas da equipe: a vistoria não faz perícia nem analisa a
 * imagem das fotos. O resumo automático usa regras (estado do cômodo, avarias marcadas e anotações). Nenhuma tela
 * de vistoria pode dizer o contrário, nem inventar vistoria, laudo, foto, caução ou ordem de serviço.
 */
const ARQUIVOS = [
  "./VistoriaImoveisApp.tsx",
  "../painel/PainelVistoriaLocacao.tsx",
  "../components/ModalVistoriaImovel.tsx",
  "../portal/PainelVistoriasCliente.tsx",
];

const ALEGACOES =
  /[Pp]ericia|PERICIA|[Vv]isão [Cc]omputacional|VISÃO COMPUTACIONAL|por IA\b|com IA\b|Inteligência Artificial/;

describe("textos das telas de vistoria", () => {
  for (const arquivo of ARQUIVOS) {
    const fonte = readFileSync(new URL(arquivo, import.meta.url), "utf8");

    it(`${arquivo}: sem "pericial", "visão computacional" ou "por IA"`, () => {
      const linhas = fonte.split("\n").filter((l) => ALEGACOES.test(l));
      expect(linhas).toEqual([]);
    });

    it(`${arquivo}: sem foto ilustrativa, hash inventado ou protocolo fixo`, () => {
      expect(fonte).not.toMatch(/images\.unsplash\.com/);
      expect(fonte).not.toMatch(/sha256-(cn|ent|sai)-/);
      expect(fonte).not.toMatch(/RES-TGA-2026-0842/);
      // CPF e telefone de exemplo não podem vir preenchidos.
      expect(fonte).not.toMatch(/\d{3}\.\d{3}\.\d{3}-\d{2}/);
      expect(fonte).not.toMatch(/\(65\) 9\d{4}-\d{4}/);
    });
  }
});
