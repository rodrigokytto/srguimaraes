import { RegistrosMemoria } from "@plataforma/db";
import { describe, expect, it, vi } from "vitest";
import { interpretarRespostaFocus, ServicoEmissaoFiscal } from "./emissao-focus.ts";

// Valores claramente sintéticos (o pacote não depende do faker): sequência determinística.
let semente = 2911;
const numerico = (n: number) => {
  let r = "";
  for (let i = 0; i < n; i++) {
    semente = (semente * 1103515245 + 12345) % 2147483648;
    r += String(1 + (semente % 9));
  }
  return r;
};
const nomeSintetico = (p: string) => `${p} Sintético ${numerico(3)}`;
const TENANT = "00000000-0000-4000-8000-00000000f001";
const EMP_A = "00000000-0000-4000-8000-0000000000a1";
const EMP_B = "00000000-0000-4000-8000-0000000000b1";

/** CNPJ e CPF sintéticos com dígitos válidos (nada de documento real). */
function cnpjSintetico() {
  const base = `${numerico(8)}0001`;
  const dv = (b: string) => {
    const pesos = b.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const s = [...b].reduce((acc, c, i) => acc + Number(c) * pesos[i]!, 0) % 11;
    return s < 2 ? 0 : 11 - s;
  };
  const d1 = dv(base);
  return `${base}${d1}${dv(base + d1)}`;
}
function cpfSintetico() {
  const base = numerico(9);
  const dv = (b: string) => {
    const s = [...b].reduce((acc, c, i) => acc + Number(c) * (b.length + 1 - i), 0) % 11;
    return s < 2 ? 0 : 11 - s;
  };
  const d1 = dv(base);
  return `${base}${d1}${dv(base + d1)}`;
}

const chaveSintetica = () => `51${numerico(42)}`;

function empresaFiscal(extra: Record<string, unknown> = {}) {
  return {
    razaoSocial: nomeSintetico("Empresa"),
    cnpj: cnpjSintetico(),
    inscricaoEstadual: numerico(9),
    inscricaoMunicipal: numerico(6),
    uf: "MT",
    municipio: "Tangará da Serra",
    codigoMunicipioIbge: "5107958",
    regimeTributario: "simples_nacional",
    ambiente: "homologacao",
    ...extra,
  };
}

function montar(resposta: (url: string, init: RequestInit) => Response | Promise<Response>, token = "tok-teste") {
  const repo = new RegistrosMemoria();
  const requisitar = vi.fn(async (url: string | URL | Request, init?: RequestInit) =>
    resposta(String(url), init ?? {}),
  ) as unknown as typeof fetch;
  const servico = new ServicoEmissaoFiscal({
    repositorio: repo,
    tokenFocus: () => token || undefined,
    requisitar,
    agora: () => new Date("2026-11-29T15:00:00Z"),
  });
  return { servico, requisitar: requisitar as unknown as ReturnType<typeof vi.fn> };
}
const json = (corpo: unknown, status = 200) =>
  new Response(JSON.stringify(corpo), { status, headers: { "content-type": "application/json" } });

const itemNfce = () => ({
  codigo: "ARM-1",
  descricao: "Armação de acetato",
  ncm: "9003.11.00",
  quantidade: 1,
  valorUnitarioCentavos: 45000,
});

describe("Emissão fiscal pela Focus NFe", () => {
  it("NFC-e autorizada grava chave, número e protocolo vindos do provedor", async () => {
    const chave = chaveSintetica();
    const { servico, requisitar } = montar(() =>
      json({
        status: "autorizado",
        numero: "12",
        serie: "1",
        chave_nfe: `NFe${chave}`,
        protocolo: "151260000000001",
        caminho_xml_nota_fiscal: "/arquivos/x.xml",
        qrcode_url: "https://www.sefaz.mt.gov.br/nfce/consultanfce?p=abc",
      }),
    );
    await servico.salvarEmpresa(TENANT, EMP_A, "u1", empresaFiscal());
    const doc = await servico.emitirNfce(TENANT, EMP_A, "u1", {
      chave: "venda-0001",
      itens: [itemNfce()],
      pagamentos: [{ forma: "pix", valorCentavos: 45000 }],
    });
    expect(doc.estado).toBe("autorizada");
    expect(doc.chaveAcesso).toBe(chave);
    expect(doc.numero).toBe("12");
    expect(doc.protocolo).toBe("151260000000001");
    const [url, init] = requisitar.mock.calls[0]!;
    expect(String(url)).toMatch(/^https:\/\/homologacao\.focusnfe\.com\.br\/v2\/nfce\?ref=nfce[0-9a-f]{32}$/);
    const corpo = JSON.parse(String((init as RequestInit).body));
    expect(corpo.items[0].codigo_ncm).toBe("90031100");
    expect(corpo.items[0].icms_situacao_tributaria).toBe("102");
    expect(corpo.formas_pagamento[0]).toEqual({ forma_pagamento: "17", valor_pagamento: 450 });
  });

  it("sem token responde 503 e não grava documento", async () => {
    const { servico, requisitar } = montar(() => json({}), "");
    await servico.salvarEmpresa(TENANT, EMP_A, "u1", empresaFiscal());
    await expect(
      servico.emitirNfce(TENANT, EMP_A, "u1", {
        chave: "venda-0002",
        itens: [itemNfce()],
        pagamentos: [{ forma: "dinheiro", valorCentavos: 45000 }],
      }),
    ).rejects.toMatchObject({ status: 503 });
    expect(requisitar).not.toHaveBeenCalled();
    expect(await servico.listar(TENANT, EMP_A)).toEqual([]);
  });

  it("sem cadastro fiscal da empresa responde 409", async () => {
    const { servico } = montar(() => json({}));
    await expect(
      servico.emitirNfse(TENANT, EMP_A, "u1", {
        chave: "os-000001",
        tomador: { nome: nomeSintetico("Tomador"), documento: cpfSintetico() },
        discriminacao: "Troca de disjuntor",
        valorCentavos: 15000,
        itemListaServico: "7.02",
        codigoTributarioMunicipio: "070201",
        aliquotaIss: 3,
      }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("autorização sem chave de 44 dígitos fica incerta (nunca chave inventada)", async () => {
    const { servico } = montar(() => json({ status: "autorizado", numero: "5", chave_nfe: "NFe123" }));
    await servico.salvarEmpresa(TENANT, EMP_A, "u1", empresaFiscal());
    const doc = await servico.emitirNfce(TENANT, EMP_A, "u1", {
      chave: "venda-0003",
      itens: [itemNfce()],
      pagamentos: [{ forma: "pix", valorCentavos: 45000 }],
    });
    expect(doc.estado).toBe("incerta");
    expect(doc.chaveAcesso).toBeNull();
  });

  it("falha de rede vira incerta; consulta pela mesma referência autoriza; mesma chave não reemite", async () => {
    const chave = chaveSintetica();
    let chamada = 0;
    const { servico, requisitar } = montar(() => {
      chamada++;
      if (chamada === 1) throw new Error("timeout");
      return json({ status: "autorizado", numero: "77", serie: "1", chave_nfe: chave, protocolo: "1" });
    });
    await servico.salvarEmpresa(TENANT, EMP_A, "u1", empresaFiscal());
    const entrada = {
      chave: "venda-0004",
      itens: [itemNfce()],
      pagamentos: [{ forma: "credito" as const, valorCentavos: 45000 }],
    };
    const doc = await servico.emitirNfce(TENANT, EMP_A, "u1", entrada);
    expect(doc.estado).toBe("incerta");
    const repetido = await servico.emitirNfce(TENANT, EMP_A, "u1", entrada);
    expect(repetido.id).toBe(doc.id);
    expect(requisitar).toHaveBeenCalledTimes(1);
    const conciliado = await servico.processarRetorno(TENANT, doc.ref);
    expect(conciliado.estado).toBe("autorizada");
    expect(conciliado.chaveAcesso).toBe(chave);
    expect(String(requisitar.mock.calls[1]![0])).toContain(`/v2/nfce/${doc.ref}`);
  });

  it("422 do provedor vira rejeitada com a mensagem dele", async () => {
    const { servico } = montar(() => json({ codigo: "requisicao_invalida", mensagem: "CFOP inválido" }, 422));
    await servico.salvarEmpresa(TENANT, EMP_A, "u1", empresaFiscal());
    const doc = await servico.emitirNfce(TENANT, EMP_A, "u1", {
      chave: "venda-0005",
      itens: [itemNfce()],
      pagamentos: [{ forma: "pix", valorCentavos: 45000 }],
    });
    expect(doc.estado).toBe("rejeitada");
    expect(doc.mensagem).toBe("CFOP inválido");
  });

  it("NF-e 55: payload com destinatário e cancelamento com justificativa", async () => {
    const chave = chaveSintetica();
    const { servico, requisitar } = montar((_url, init) =>
      init.method === "DELETE"
        ? json({ status: "cancelado", protocolo: "999" })
        : json({ status: "autorizado", numero: "1", serie: "1", chave_nfe: chave, protocolo: "123" }),
    );
    await servico.salvarEmpresa(TENANT, EMP_A, "u1", empresaFiscal());
    const doc = await servico.emitirNfe(TENANT, EMP_A, "u1", {
      chave: "pedido-0001",
      destinatario: {
        nome: nomeSintetico("Empresa"),
        documento: cnpjSintetico(),
        endereco: {
          logradouro: "Rua A",
          numero: "10",
          bairro: "Centro",
          municipio: "Cuiabá",
          codigoMunicipioIbge: "5103403",
          uf: "MT",
          cep: "78000-000",
        },
      },
      itens: [{ ...itemNfce(), quantidade: 2 }],
      pagamentos: [{ forma: "boleto", valorCentavos: 90000 }],
    });
    expect(doc.estado).toBe("autorizada");
    const corpo = JSON.parse(String((requisitar.mock.calls[0]![1] as RequestInit).body));
    expect(corpo.cnpj_destinatario).toHaveLength(14);
    expect(corpo.local_destino).toBe(1);
    expect(corpo.items[0].valor_bruto).toBe(900);
    await expect(servico.cancelar(TENANT, EMP_A, "u1", doc.id, "curta")).rejects.toThrow();
    const cancelado = await servico.cancelar(TENANT, EMP_A, "u1", doc.id, "Venda desfeita a pedido do cliente");
    expect(cancelado.estado).toBe("cancelada");
    const [urlCancel, initCancel] = requisitar.mock.calls[1]!;
    expect(String(urlCancel)).toContain(`/v2/nfe/${doc.ref}`);
    expect((initCancel as RequestInit).method).toBe("DELETE");
  });

  it("regime normal exige tributação explícita do item", async () => {
    const { servico } = montar(() => json({}));
    await servico.salvarEmpresa(TENANT, EMP_A, "u1", empresaFiscal({ regimeTributario: "normal" }));
    await expect(
      servico.emitirNfce(TENANT, EMP_A, "u1", {
        chave: "venda-0006",
        itens: [itemNfce()],
        pagamentos: [{ forma: "pix", valorCentavos: 45000 }],
      }),
    ).rejects.toMatchObject({ status: 400 });
  });

  it("documentos e cadastro ficam isolados por empresa", async () => {
    const { servico } = montar(() =>
      json({ status: "autorizado", numero: "1", serie: "1", chave_nfe: chaveSintetica(), protocolo: "1" }),
    );
    await servico.salvarEmpresa(TENANT, EMP_A, "u1", empresaFiscal());
    const doc = await servico.emitirNfce(TENANT, EMP_A, "u1", {
      chave: "venda-0007",
      itens: [itemNfce()],
      pagamentos: [{ forma: "pix", valorCentavos: 45000 }],
    });
    expect(await servico.listar(TENANT, EMP_B)).toEqual([]);
    expect(await servico.obter(TENANT, EMP_B, doc.id)).toBeNull();
    expect(await servico.empresa(TENANT, EMP_B)).toBeNull();
    await expect(servico.consultar(TENANT, EMP_B, "u2", doc.id)).rejects.toMatchObject({ status: 404 });
  });

  it("NFS-e: prestador vem do cadastro da empresa", async () => {
    const { servico, requisitar } = montar(() => json({ status: "processando_autorizacao" }));
    const emp = empresaFiscal();
    await servico.salvarEmpresa(TENANT, EMP_A, "u1", emp);
    const doc = await servico.emitirNfse(TENANT, EMP_A, "u1", {
      chave: "os-000002",
      tomador: { nome: nomeSintetico("Tomador"), documento: cpfSintetico() },
      discriminacao: "Troca de disjuntor",
      valorCentavos: 15000,
      itemListaServico: "7.02",
      codigoTributarioMunicipio: "070201",
      aliquotaIss: 3,
      origem: { modulo: "resolve", referencia: "RES-1" },
    });
    expect(doc.estado).toBe("processando");
    expect(doc.numero).toBeNull();
    const corpo = JSON.parse(String((requisitar.mock.calls[0]![1] as RequestInit).body));
    expect(corpo.prestador).toEqual({
      cnpj: emp.cnpj,
      inscricao_municipal: emp.inscricaoMunicipal,
      codigo_municipio: "5107958",
    });
    expect(corpo.servico.valor_servicos).toBe(150);
  });

  it("interpreta status de denegação e desconhecido", () => {
    expect(interpretarRespostaFocus("nfe", { status: "denegado" }).estado).toBe("denegada");
    expect(interpretarRespostaFocus("nfe", { status: "xpto" }).estado).toBe("incerta");
    expect(interpretarRespostaFocus("nfe", "lixo").estado).toBe("incerta");
  });
});
