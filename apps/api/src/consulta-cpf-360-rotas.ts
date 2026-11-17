/**
 * Rotas /api/cpf-360/* mantidas, agora honestas.
 *
 * A versão anterior respondia sem login, montava resultados de "21 fontes governamentais" que a plataforma não
 * integra (BNMP, Registrato CCS/DICT, SISGEMB, DPF, SIRC etc.) e devolvia perfis pessoais em redes sociais.
 * Nada disso tem integração nem base legal para busca por CPF.
 *
 * Agora:
 * - todas exigem login da equipe;
 * - consulta, diligência e "OSINT" respondem 501 e indicam o caminho real: a Consulta para crédito, dentro do
 *   dossiê, com consentimento e trilha (SERPRO, PEP e sanções, protestos, Open Finance, ONR, histórico de aluguel);
 * - o catálogo de fontes devolve o catálogo real da ficha de crédito 360, com base legal e como obter.
 */
import { BLOCOS_FICHA } from "@plataforma/mod-credito";
import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";

type Sessao = { permissoes: string[] } | null;

const CAMINHO_REAL =
  "Consulta de pessoa só acontece dentro de um dossiê da Consulta para crédito, com consentimento e registro na trilha. Abra /plataforma/consulta-cpf.";

export async function registrarConsultaCpf360Rotas(
  app: FastifyInstance,
  c: { sessao: (autorizacao: string | undefined) => Promise<Sessao> },
): Promise<void> {
  const exigirEquipe = async (req: FastifyRequest, reply: FastifyReply) => {
    const s = await c.sessao(req.headers.authorization);
    if (!s) {
      await reply.code(401).send({ sucesso: false, erro: "Entre no painel da equipe." });
      return false;
    }
    if (!s.permissoes.includes("credito.analisar") && !s.permissoes.includes("*")) {
      await reply.code(403).send({ sucesso: false, erro: "Permissão necessária: credito.analisar." });
      return false;
    }
    return true;
  };
  const naoIntegrado = (fonte: string) => ({
    sucesso: false,
    integrado: false,
    erro: `${fonte}: não integrado. ${CAMINHO_REAL}`,
  });

  app.post("/api/cpf-360/consultar", async (req, reply) => {
    if (!(await exigirEquipe(req, reply))) return reply;
    return reply.code(501).send(naoIntegrado("Consulta CPF 360 em 21 fontes"));
  });
  app.post("/api/cpf-360/diligencia-cartoraria", async (req, reply) => {
    if (!(await exigirEquipe(req, reply))) return reply;
    return reply
      .code(501)
      .send(
        naoIntegrado(
          "Diligência cartorária automática (use a Pesquisa Nacional de Bens do ONR e registre no dossiê; certidões nos portais oficiais)",
        ),
      );
  });
  app.post("/api/cpf-360/osint-imprensa", async (req, reply) => {
    if (!(await exigirEquipe(req, reply))) return reply;
    return reply.code(501).send({
      sucesso: false,
      integrado: false,
      erro: "Busca de pessoa em redes sociais e imprensa não é feita: não há base legal (LGPD, arts. 6º e 20).",
    });
  });
  app.get("/api/cpf-360/fontes-catalogo", async (req, reply) => {
    if (!(await exigirEquipe(req, reply))) return reply;
    return {
      sucesso: true,
      fontes: BLOCOS_FICHA.map((b) => ({
        chave: b.chave,
        titulo: b.titulo,
        tipos: b.tipos,
        validadeDias: b.validadeDias,
        baseLegal: b.baseLegal,
        comoObter: b.comoObter,
      })),
      aviso: CAMINHO_REAL,
    };
  });
}

// Utilitários honestos (só aritmética dos dígitos; não consultam ninguém).
export function validarCpfModulo11(cpfBruto: string): { valido: boolean; d1Esperado: number; d2Esperado: number } {
  const limpo = cpfBruto.replace(/\D/g, "");
  if (limpo.length !== 11) return { valido: false, d1Esperado: 0, d2Esperado: 0 };
  if (/^(\d)\1{10}$/.test(limpo)) return { valido: false, d1Esperado: 0, d2Esperado: 0 };

  let soma1 = 0;
  for (let i = 0; i < 9; i++) soma1 += parseInt(limpo[i]!, 10) * (10 - i);
  let d1 = (soma1 * 10) % 11;
  if (d1 === 10 || d1 === 11) d1 = 0;

  let soma2 = 0;
  for (let i = 0; i < 10; i++) soma2 += parseInt(limpo[i]!, 10) * (11 - i);
  let d2 = (soma2 * 10) % 11;
  if (d2 === 10 || d2 === 11) d2 = 0;

  const valido = d1 === parseInt(limpo[9]!, 10) && d2 === parseInt(limpo[10]!, 10);
  return { valido, d1Esperado: d1, d2Esperado: d2 };
}

// Mapeamento oficial de Regiões Fiscais da Receita Federal (pelo 9º dígito)
export function obterRegiaoFiscalRfb(cpfLimpo: string) {
  const nono = parseInt(cpfLimpo[8] || "0", 10);
  const mapa: Record<number, { regiao: string; ufs: string[]; sede: string }> = {
    0: { regiao: "10ª Região Fiscal", ufs: ["RS"], sede: "Porto Alegre/RS" },
    1: { regiao: "1ª Região Fiscal", ufs: ["DF", "GO", "MS", "MT", "TO"], sede: "Brasília/DF & Cuiabá/MT" },
    2: { regiao: "2ª Região Fiscal", ufs: ["AC", "AM", "AP", "PA", "RO", "RR"], sede: "Belém/PA" },
    3: { regiao: "3ª Região Fiscal", ufs: ["CE", "MA", "PI"], sede: "Fortaleza/CE" },
    4: { regiao: "4ª Região Fiscal", ufs: ["AL", "PB", "PE", "RN"], sede: "Recife/PE" },
    5: { regiao: "5ª Região Fiscal", ufs: ["BA", "SE"], sede: "Salvador/BA" },
    6: { regiao: "6ª Região Fiscal", ufs: ["MG"], sede: "Belo Horizonte/MG" },
    7: { regiao: "7ª Região Fiscal", ufs: ["ES", "RJ"], sede: "Rio de Janeiro/RJ" },
    8: { regiao: "8ª Região Fiscal", ufs: ["SP"], sede: "São Paulo/SP" },
    9: { regiao: "9ª Região Fiscal", ufs: ["PR", "SC"], sede: "Curitiba/PR" },
  };
  return mapa[nono] || mapa[1]!;
}
