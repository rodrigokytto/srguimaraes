import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it } from "vitest";
import { CaixaAprovacao } from "./caixa.ts";

const TENANT = "00000000-0000-4000-8000-00000000000a";

describe("caixa de aprovação: publicação nas redes", () => {
  it("aceita o tipo publicacao_rede com a referência da publicação e da empresa e chama quem efetiva", async () => {
    const caixa = new CaixaAprovacao(new RegistrosMemoria());
    const decididos: string[] = [];
    caixa.aoDecidir("publicacao_rede", async (_t, item, decisao) => {
      decididos.push(`${item.ref.publicacaoId}:${item.ref.empresaId}:${decisao}`);
    });
    const item = await caixa.solicitar(TENANT, {
      tipo: "publicacao_rede",
      titulo: "Publicar no Instagram",
      tarefa: "redes.publicacao",
      evidencia: "Pedido da equipe de marketing",
      proposta: "Legenda do post",
      solicitante: "usuario-1",
      exigeOutraPessoa: false,
      ref: { publicacaoId: "pub-1", empresaId: "emp-1" },
    });
    await caixa.decidir(TENANT, item.id, "aprovar", "usuario-2", "ok");
    expect(decididos).toEqual(["pub-1:emp-1:aprovar"]);
  });
});
