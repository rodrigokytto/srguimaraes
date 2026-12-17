import { describe, expect, it } from "vitest";
import { agenteAvaliador, type ContextoAgente } from "./agentes.ts";
import { DEMO_TENANT, imoveisDemonstracao, siteGuimaraes } from "./demo.ts";
import type { Imovel, Lead } from "./tipos.ts";

const site = siteGuimaraes();
const agora = new Date("2026-10-21T18:00:00Z");
/** Nome claramente sintético (o pacote não depende do faker). */
const nome = "Ana Sintetica Exemplar";

const lead = (extra: Partial<Lead>): Lead => ({
  id: "l1",
  protocolo: "CN-1",
  tenantId: DEMO_TENANT,
  empresaId: site.empresaId,
  tipo: "visita",
  status: "novo",
  imovelId: null,
  imovelCodigo: null,
  nome,
  telefone: "+5565900000001",
  email: null,
  mensagem: null,
  visita: { data: "2026-10-25", periodo: "tarde" },
  proposta: null,
  encomenda: null,
  anuncio: null,
  consentimentoContato: true,
  consentimentoGrupo: false,
  origem: "site",
  utm: null,
  responsavelId: null,
  observacoesInternas: null,
  criadoEm: new Date("2026-10-21T15:00:00Z"),
  atualizadoEm: new Date("2026-10-21T15:00:00Z"),
  ...extra,
});

const ctx = (extra: Partial<ContextoAgente> = {}): ContextoAgente => ({
  site,
  imoveis: imoveisDemonstracao(agora),
  leads: [lead({})],
  agora,
  jaSugeridas: new Set(),
  ...extra,
});

describe("avaliador com modelo hedônico", () => {
  /** 20 casas com preço por m² seguindo uma fórmula, publicadas há mais de 6 meses. */
  function acervo(): Imovel[] {
    const modelo = imoveisDemonstracao(agora).find((i) => i.tipo === "casa" && i.status === "publicado")!;
    return Array.from({ length: 20 }, (_, n) => {
      const area = 80 + ((n * 41) % 160);
      const quartos = 1 + (n % 4);
      const vagas = n % 3;
      const ruido = [0.97, 1.02, 1.0, 0.99, 1.03][n % 5]!;
      const m2 = 4000 * 1.04 ** quartos * 1.07 ** vagas * ruido;
      return {
        ...modelo,
        id: `00000000-0000-4000-b000-e000000000${String(n).padStart(2, "0")}`,
        codigo: `CA97${String(n).padStart(2, "0")}`,
        bairro: n % 2 ? "Jardim A" : "Jardim B",
        areaConstruida: area,
        quartos,
        suites: 0,
        vagas,
        precoVenda: Math.round(m2 * area),
        publicadoEm: new Date("2026-01-01T00:00:00Z"),
      };
    });
  }

  it("sugere preço para o que passa do teto da faixa de 80% e explica os pesos", () => {
    const imoveis = acervo();
    imoveis[3] = { ...imoveis[3]!, precoVenda: imoveis[3]!.precoVenda! * 1.6 };
    const r = agenteAvaliador(ctx({ imoveis, leads: [] }));
    expect(r.map((x) => x.imovelCodigo)).toEqual(["CA9703"]);
    expect(r[0]!.detalhe).toMatch(/Modelo hedônico do acervo \(20 anúncios/);
    expect(r[0]!.detalhe).toMatch(/faixa de 80%/);
    expect(r[0]!.detalhe).toMatch(/\+1 vaga: \+/);
    expect(r[0]!.detalhe).toMatch(/preços anunciados, não em transações/);
    expect(r[0]!.proposta.precoVenda!).toBeLessThan(r[0]!.proposta.precoAtual!);
  });

  it("com menos de 15 anúncios cai na mediana do bairro e diz por quê", () => {
    const imoveis = acervo().slice(0, 10);
    imoveis[3] = { ...imoveis[3]!, precoVenda: imoveis[3]!.precoVenda! * 1.6 };
    const r = agenteAvaliador(ctx({ imoveis, leads: [] }));
    for (const s of r) expect(s.detalhe).toMatch(/amostra insuficiente para o modelo hedônico/);
  });
});
