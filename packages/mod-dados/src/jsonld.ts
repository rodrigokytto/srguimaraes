import { createHash } from "node:crypto";
import type { Aresta, Entidade } from "./grafo.ts";

const tipos: Record<Entidade["tipo"], string> = {
  analise_mercado: "grupo:AnaliseMercado",
  empresa: "schema:Organization",
  pessoa: "schema:Person",
  imovel: "schema:Place",
  produto: "schema:Product",
  documento: "schema:DigitalDocument",
  oportunidade: "grupo:Oportunidade",
  contrato: "grupo:Contrato",
  obra: "grupo:Obra",
  etapa: "grupo:EtapaObra",
  compra: "schema:Order",
  medicao: "grupo:MedicaoObra",
  venda: "grupo:Venda",
  ordem: "grupo:OrdemServico",
};
/** JSON-LD 1.1 + PROV-O; o vocabulário de domínio usa namespace próprio versionado. */
export function exportarJsonLd(nos: Entidade[], arestas: Aresta[]) {
  const uri = (id: string) => `urn:imob:entidade:${id}`;
  const fontes = new Map<string, Record<string, unknown>>();
  const entidades = nos.map((n) => {
    const fonte = `urn:imob:fonte:${createHash("sha256")
      .update(JSON.stringify([n.empresaId, n.fonte.sistema, n.fonte.registroId, n.fonte.versao]))
      .digest("hex")}`;
    fontes.set(fonte, {
      "@id": fonte,
      "@type": "prov:Entity",
      "schema:name": n.fonte.sistema,
      "schema:version": n.fonte.versao,
    });
    const relacoes: Record<string, Array<{ "@id": string }>> = {};
    for (const a of arestas.filter((a) => a.de === n.id)) {
      relacoes[`grupo:${a.tipo}`] ??= [];
      relacoes[`grupo:${a.tipo}`]!.push({ "@id": uri(a.para) });
    }
    return {
      "@id": uri(n.id),
      "@type": [tipos[n.tipo], "prov:Entity"],
      "schema:name": n.rotulo,
      "prov:wasDerivedFrom": { "@id": fonte },
      "prov:generatedAtTime": { "@value": n.registradoEm, "@type": "xsd:dateTime" },
      "grupo:observadoEm": { "@value": n.fonte.observadoEm, "@type": "xsd:dateTime" },
      "grupo:confiancaOrigem": n.fonte.confianca,
      ...(n.propriedades.codigo ? { "schema:identifier": n.propriedades.codigo } : {}),
      ...(n.propriedades.situacao ? { "grupo:situacao": n.propriedades.situacao } : {}),
      ...(n.propriedades.valorCentavos != null
        ? { "grupo:valorCentavos": n.propriedades.valorCentavos, "grupo:moeda": "BRL" }
        : {}),
      ...(n.propriedades.quantidade != null ? { "grupo:quantidade": n.propriedades.quantidade } : {}),
      ...(n.propriedades.mercado ? { "grupo:analiseMercado": n.propriedades.mercado } : {}),
      ...relacoes,
    };
  });
  return {
    "@context": {
      "@version": 1.1,
      schema: "https://schema.org/",
      prov: "http://www.w3.org/ns/prov#",
      xsd: "http://www.w3.org/2001/XMLSchema#",
      grupo: "urn:imob:grupo:v1:",
    },
    "@graph": [...entidades, ...fontes.values()],
  };
}
