import { createHash, randomUUID } from "node:crypto";
import type { CampoExtraido, Documento, ServicoDocumentos } from "./servico.ts";
import { DEFINICAO_TIPO, type TipoDocumento } from "./tipos.ts";

/** Pessoa fictícia usada pelos exemplos da central de documentos e da mesa de crédito (só id, sem dado real). */
export const PESSOA_EXEMPLO = "00000000-0000-4000-8000-00000000e001";

/** PDF mínimo identificado como exemplo (nada de documento real). */
function pdfExemplo(titulo: string) {
  const texto = `%PDF-1.4\n% EXEMPLO - documento ficticio: ${titulo}\n1 0 obj << /Type /Catalog >> endobj\ntrailer << /Root 1 0 R >>\n%%EOF\n`;
  return new TextEncoder().encode(texto);
}

const campo = (
  nome: string,
  valor: string,
  confianca: number,
  pagina: number,
  trecho: string,
  problema: string | null = null,
): CampoExtraido => ({
  nome,
  valor,
  confianca,
  fonte: { pagina, trecho },
  origem: "extracao",
  baixaConfianca: confianca < 0.8,
  problema,
});

/**
 * Dados de exemplo do modo em memória: três documentos fictícios aguardando revisão, sem antivírus
 * (situação real desta instalação) e com campos extraídos de demonstração. Tudo marcado como exemplo.
 */
export async function carregarExemploDocumentos(servico: ServicoDocumentos, tenant: string, agora: Date) {
  const em = agora.toISOString();
  const hoje = em.slice(0, 10);
  const docs: [TipoDocumento, string, CampoExtraido[]][] = [
    [
      "cnh",
      "cnh-exemplo.pdf",
      [
        campo("nome", "Pessoa de Exemplo", 0.97, 1, "NOME PESSOA DE EXEMPLO"),
        campo("cpf", "111.444.777-35", 0.93, 1, "CPF 111.444.777-35"),
        campo("data_nascimento", "15/03/1988", 0.62, 1, "DATA NASC 15/03/198?"),
        campo("validade", "10/02/2030", 0.9, 1, "VALIDADE 10/02/2030"),
      ],
    ],
    [
      "comprovante_renda",
      "holerite-exemplo.pdf",
      [
        campo("nome", "Pessoa de Exemplo", 0.95, 1, "FUNCIONARIO: PESSOA DE EXEMPLO"),
        campo(
          "cnpj_empregador",
          "11.222.333/0001-00",
          0.88,
          1,
          "CNPJ 11.222.333/0001-00",
          "CNPJ inválido (dígito verificador).",
        ),
        campo("competencia", "09/2026", 0.91, 1, "COMPETENCIA 09/2026"),
        campo("renda_bruta", "8.500,00", 0.86, 1, "TOTAL DE VENCIMENTOS 8.500,00"),
        campo("renda_liquida", "6.912,40", 0.71, 1, "LIQUIDO A RECEBER 6.9?2,40"),
      ],
    ],
    ["comprovante_residencia", "conta-luz-exemplo.pdf", []],
  ];
  for (const [tipo, nome, campos] of docs) {
    const conteudo = pdfExemplo(nome);
    const chave = `${tenant}/exemplo-${randomUUID()}`;
    await servico.armazenamento.gravar(chave, conteudo, "application/pdf");
    const anos = DEFINICAO_TIPO[tipo].retencaoAnos;
    const d: Documento = {
      id: randomUUID(),
      empresaId: null,
      pessoaId: PESSOA_EXEMPLO,
      tipo,
      descricao: "Exemplo fictício",
      processo: null,
      estado: campos.length ? "extraido" : "recebido",
      motivoEstado: "Sem verificação antivírus: não pode ser aprovado para uso decisivo.",
      versoes: [
        {
          numero: 1,
          sha256: createHash("sha256").update(conteudo).digest("hex"),
          tamanhoBytes: conteudo.length,
          mime: "application/pdf",
          nomeArquivo: nome,
          chave,
          recebidoEm: em,
          enviadoPor: "exemplo",
          antivirus: { situacao: "nao_verificado", motor: null, em: null },
        },
      ],
      extracao: campos.length ? { extrator: "exemplo", em, versaoArquivo: 1, campos } : null,
      revisao: null,
      retencao: {
        anos,
        descartarEm: `${Number(hoje.slice(0, 4)) + anos}${hoje.slice(4)}`,
        suspensa: false,
        motivoSuspensao: null,
      },
      assinaturas: [],
      trilha: [{ em, autor: "exemplo", acao: "recebido", detalhe: "dado de exemplo" }],
      versaoRegistro: 1,
      exemplo: true,
      criadoEm: em,
      atualizadoEm: em,
    };
    await servico.gravarExemplo(tenant, d);
  }
}
