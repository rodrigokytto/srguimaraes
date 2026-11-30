import { fakerPT_BR as faker } from "@faker-js/faker";
import { carregarCertificado, gerarCertificadoTeste } from "@plataforma/mod-documentos";
import { calcularDigitosCnpj } from "@plataforma/modulo-sdk";
import { describe, expect, it } from "vitest";
import { SignedXml } from "xml-crypto";
import {
  assinarEvento,
  type DadosEventosFolha,
  gerarEventosFolha,
  montarLote,
  validarXsd,
  XSD_LOTE_ENVIO,
} from "./erp-esocial-xml.ts";

/** CPF sintético com dígitos verificadores corretos (nunca dado real). */
export function cpfSintetico() {
  const n = faker.string.numeric(9).split("").map(Number);
  const dv = (base: number[]) => {
    const s = base.reduce((acc, d, i) => acc + d * (base.length + 1 - i), 0);
    const r = (s * 10) % 11;
    return r === 10 ? 0 : r;
  };
  n.push(dv(n));
  n.push(dv(n));
  return n.join("");
}
export const cnpjSintetico = () => {
  const b = faker.string.numeric(12);
  return b + calcularDigitosCnpj(b);
};

const AGORA = new Date("2026-11-30T12:00:00Z");

function dados(extra: Partial<DadosEventosFolha> = {}): DadosEventosFolha {
  return {
    competencia: "2026-11",
    cnpjEmpregador: cnpjSintetico(),
    dataPagamento: "2026-11-30",
    tpAmb: 2,
    config: {
      codLotacao: "LOT-SEDE",
      ideTabRubr: "TABFOLHA",
      rubricas: { salario: "SAL001", comissao: "COM001", inss: "INSS01", irrf: "IRRF01" },
    },
    trabalhadores: [
      {
        cpf: cpfSintetico(),
        matricula: "0001<A&B>",
        codCategoria: 101,
        salarioBaseCentavos: 245000,
        comissaoCentavos: 5000,
        inssCentavos: 22500,
        irrfCentavos: 1750,
        liquidoCentavos: 225750,
      },
    ],
    ...extra,
  };
}

describe("eventos eSocial S-1.3 da folha", () => {
  it("S-1200, S-1210 e S-1299 gerados passam no XSD oficial (só falta a assinatura antes de assinar)", async () => {
    const eventos = gerarEventosFolha(dados(), AGORA);
    expect(eventos.map((e) => e.tipo)).toEqual(["S-1200", "S-1210", "S-1299"]);
    for (const e of eventos) {
      expect(e.id).toMatch(/^ID1\d{33}$/);
      const r = await validarXsd(e.xml, e.xsd, { semAssinatura: true });
      expect(r.erros, e.tipo).toEqual([]);
      expect(r.valido).toBe(true);
      // Sem a tolerância, o XSD oficial exige a assinatura.
      const estrito = await validarXsd(e.xml, e.xsd);
      expect(estrito.valido).toBe(false);
      expect(estrito.erros.join(" ")).toContain("Signature");
    }
    const [s1200, s1210] = eventos;
    expect(s1200!.xml).toContain("<codRubr>SAL001</codRubr><ideTabRubr>TABFOLHA</ideTabRubr><vrRubr>2450.00</vrRubr>");
    expect(s1200!.xml).toContain("<matricula>0001&lt;A&amp;B&gt;</matricula>");
    expect(s1210!.xml).toContain("<vrLiq>2257.50</vrLiq>");
  });

  it("aponta o erro do XSD sem expor o CPF na mensagem", async () => {
    const d = dados();
    const [s1200] = gerarEventosFolha(d, AGORA);
    const cpf = d.trabalhadores[0]!.cpf;
    const quebrado = s1200!.xml.replace(`<cpfTrab>${cpf}</cpfTrab>`, `<cpfTrab>${cpf}9</cpfTrab>`);
    const r = await validarXsd(quebrado, s1200!.xsd, { semAssinatura: true });
    expect(r.valido).toBe(false);
    expect(r.erros.join(" ")).toContain("cpfTrab");
    expect(r.erros.join(" ")).not.toContain(cpf);
  });

  it("pagamento em outro mês: S-1210 vai no período do pagamento e o S-1299 da competência não declara pagamentos", () => {
    const eventos = gerarEventosFolha(dados({ dataPagamento: "2026-12-05" }), AGORA);
    const s1210 = eventos.find((e) => e.tipo === "S-1210")!;
    expect(s1210.xml).toContain("<perApur>2026-12</perApur>");
    expect(s1210.xml).toContain("<perRef>2026-11</perRef>");
    expect(eventos.find((e) => e.tipo === "S-1299")!.xml).toContain("<evtRemun>S</evtRemun><evtPgtos>N</evtPgtos>");
  });

  it("assina com XMLDSig enveloped RSA-SHA256 e C14N; o evento assinado passa no XSD completo", async () => {
    const senha = faker.internet.password({ length: 12 });
    const pfx = gerarCertificadoTeste("EMPRESA SINTETICA DE TESTE", senha, AGORA);
    const c = carregarCertificado(pfx, senha);
    const [s1200] = gerarEventosFolha(dados(), AGORA);
    const assinado = assinarEvento(s1200!.xml, { chavePem: c.chave, certificadoPem: c.certificado.toString() });
    expect(assinado).toContain('<SignatureMethod Algorithm="http://www.w3.org/2001/04/xmldsig-more#rsa-sha256"/>');
    expect(assinado).toContain('<Reference URI="">');
    expect(assinado).toContain('Algorithm="http://www.w3.org/2000/09/xmldsig#enveloped-signature"');
    expect(assinado).toContain('Algorithm="http://www.w3.org/TR/2001/REC-xml-c14n-20010315"');
    expect(assinado).toContain("<X509Certificate>");
    expect((await validarXsd(assinado, s1200!.xsd)).erros).toEqual([]);
    const v = new SignedXml({ publicCert: c.certificado.toString() });
    const sig = /<Signature[\s\S]*<\/Signature>/.exec(assinado)![0];
    v.loadSignature(sig);
    expect(v.checkSignature(assinado)).toBe(true);
    // Qualquer alteração depois de assinado invalida a assinatura.
    const v2 = new SignedXml({ publicCert: c.certificado.toString() });
    v2.loadSignature(sig);
    const confere = (xml: string) => {
      try {
        return v2.checkSignature(xml);
      } catch {
        return false;
      }
    };
    expect(confere(assinado.replace("2450.00", "2451.00"))).toBe(false);
  });

  it("lote de envio passa no XSD do pacote de comunicação", async () => {
    const d = dados();
    const eventos = gerarEventosFolha(d, AGORA).filter((e) => e.tipo !== "S-1299");
    const lote = montarLote({
      grupo: 3,
      empregador: d.cnpjEmpregador.slice(0, 8),
      transmissor: { tpInsc: 1, nrInsc: d.cnpjEmpregador },
      eventos: eventos.map((e) => ({ id: e.id, xml: e.xml })),
    });
    expect(lote).toContain('<envioLoteEventos grupo="3">');
    expect((await validarXsd(lote, XSD_LOTE_ENVIO)).erros).toEqual([]);
  });
});
