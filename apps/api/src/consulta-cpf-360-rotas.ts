import type { FastifyInstance, FastifyReply, FastifyRequest } from "fastify";
import { z } from "zod";

/**
 * Rotas legadas do "CPF 360". Desde 25/11/2026 a consulta e o catálogo respondem 410: montavam resposta sem consultar
 * fonte nenhuma. Ficam aqui só a validação dos dígitos e a região fiscal (cálculo local) e as rotas de diligência e
 * imprensa, que já respondiam "fonte não ligada". Consulta de pessoa: dossiê de crédito (mod-credito).
 */

export const schemaRequisicaoConsultaCpf = z.object({
  cpf: z.string().min(11).max(18),
  nome: z.string().max(200).optional(),
  dataNascimento: z.string().max(10).optional(),
  modo: z.enum(["free_first", "hibrido", "corporativo_kytto"]).default("hibrido"),
  forcarAtualizacao: z.boolean().default(false),
});

export const schemaDiligenciaCartoraria = z.object({
  cpf: z.string().min(11).max(18),
  matricula: z.number().int().positive().optional(),
  cartorio: z.string().max(150).optional(),
  comarca: z.string().max(100).default("Tangará da Serra"),
  uf: z.string().max(2).default("MT"),
});

export const schemaOsintImprensa = z.object({
  cpf: z.string().min(11).max(18),
  nome: z.string().max(200),
  cidade: z.string().max(100).default("Tangará da Serra"),
  uf: z.string().max(2).default("MT"),
});

// Validação matemática oficial Módulo 11 da Receita Federal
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

export async function registrarConsultaCpf360Rotas(
  app: FastifyInstance,
  deps?: { sessaoEquipe?: (cabecalho?: string) => Promise<unknown | null> },
): Promise<void> {
  const verificarAutenticacao = async (req: FastifyRequest, reply: FastifyReply): Promise<boolean> => {
    if (deps?.sessaoEquipe) {
      const s = await deps.sessaoEquipe(req.headers.authorization);
      if (!s) {
        reply.code(401).send({ ok: false, erro: "Acesso restrito à equipe autorizada. Faça login na plataforma." });
        return false;
      }
    }
    if (!deps?.sessaoEquipe && process.env.NODE_ENV === "production") {
      reply.code(401).send({ ok: false, erro: "Autenticação de equipe não configurada." });
      return false;
    }
    return true;
  };
  // Contenção de 25/11/2026 (LGPD): esta rota devolvia "21 fontes" com "nada consta" e certidões negativas sem
  // consultar nada, e uma qualificação civil escrita no código. Consulta de pessoa só pelo dossiê de crédito.
  const desativada = (_req: FastifyRequest, reply: FastifyReply) =>
    reply.code(410).send({
      sucesso: false,
      ok: false,
      erro: "Consulta desativada.",
      motivo: "Esta rota respondia sem consultar fonte nenhuma.",
      ondeConsultar: "Plataforma › Análise de Crédito (dossiê com consentimento e fontes oficiais).",
    });
  app.post("/api/cpf-360/consultar", desativada);

  // =========================================================================
  // 2. DILIGÊNCIA NOTARIAL & CARTÓRIOS DE TANGARÁ DA SERRA
  // =========================================================================
  app.post("/api/cpf-360/diligencia-cartoraria", async (req: FastifyRequest, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    return reply.code(501).send({
      sucesso: false,
      ok: false,
      erro: "Fonte não ligada",
      mensagem: "Integração com cartórios notariais não configurada.",
    });
  });

  // =========================================================================
  // 3. INVESTIGAÇÃO OSINT MULTICANAL & CLIPPING DE IMPRENSA
  // =========================================================================
  app.post("/api/cpf-360/osint-imprensa", async (req: FastifyRequest, reply) => {
    if (!(await verificarAutenticacao(req, reply))) return;
    return reply.code(501).send({
      sucesso: false,
      ok: false,
      erro: "Fonte não ligada",
      mensagem: "Integração de OSINT e clipping de imprensa não configurada.",
    });
  });

  // O catálogo anunciava 21 fontes "online" que não existem. As fontes ligadas de verdade aparecem no dossiê.
  app.get("/api/cpf-360/fontes-catalogo", desativada);
}
