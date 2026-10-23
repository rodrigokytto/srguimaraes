/**
 * Dados de exemplo identificados (modo em memória, sem banco): três números fictícios do grupo e algumas
 * conversas inventadas. Os canais de exemplo não têm roteamento de webhook e nunca enviam nada.
 */
import { createHash } from "node:crypto";
import type { MensagemRecebida } from "./meta.ts";
import type { ServicoCanais } from "./servico.ts";
import type { Canal } from "./tipos.ts";

const uuid = (semente: string) => {
  const h = createHash("sha256").update(`canais-exemplo:${semente}`).digest("hex");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-4${h.slice(13, 16)}-8${h.slice(17, 20)}-${h.slice(20, 32)}`;
};

export async function carregarExemplo(s: ServicoCanais, t: string, agora: Date) {
  const autor = "exemplo";
  const empresas = [
    { chave: "imobiliaria", tipo: "imobiliaria" as const, nome: "Imobiliária (exemplo)", canal: "Plantão de vendas" },
    { chave: "otica", tipo: "otica" as const, nome: "Ótica Centro (exemplo)", canal: "Loja Centro" },
    { chave: "construtora", tipo: "construtora" as const, nome: "Construtora (exemplo)", canal: "Relacionamento" },
  ];
  const canais: Canal[] = [];
  for (const [i, e] of empresas.entries())
    canais.push(
      await s.salvarCanal(t, autor, {
        empresaId: uuid(`empresa:${t}:${e.chave}`),
        empresaTipo: e.tipo,
        empresaNome: e.nome,
        nome: e.canal,
        phoneNumberId: `00000000000000${i + 1}`,
        numeroExibicao: `+55 65 0000-000${i + 1}`,
        tokenRef: `WHATSAPP_TOKEN_EXEMPLO_${e.chave.toUpperCase()}`,
        botAtivo: false,
        ativo: true,
        siteChave: null,
        exemplo: true,
      }),
    );
  await s.salvarTemplate(t, autor, {
    canalId: null,
    nome: "retomar_atendimento",
    idioma: "pt_BR",
    categoria: "utilidade",
    situacao: "aprovado",
    corpo: "Olá, {{1}}! Estamos retomando seu atendimento (protocolo {{2}}). Podemos continuar por aqui?",
  });
  await s.salvarTemplate(t, autor, {
    canalId: canais[1]?.id ?? null,
    nome: "oculos_pronto",
    idioma: "pt_BR",
    categoria: "utilidade",
    situacao: "aprovado",
    corpo: "Olá! Seu pedido {{1}} está pronto para retirada na loja.",
  });
  const min = (n: number) => new Date(agora.getTime() - n * 60_000).toISOString();
  const msg = (n: number, canal: number, texto: string, minutos: number): MensagemRecebida => ({
    phoneNumberId: canais[canal]?.phoneNumberId ?? "",
    wamid: `wamid.EXEMPLO-${n}`,
    waId: `55650000000${n}`,
    nomePerfil: `Cliente de exemplo ${n}`,
    em: min(minutos),
    tipo: "texto",
    texto,
    midiaId: null,
  });
  const opcoes = { estadoInicial: "na_fila" as const, pessoaId: null, sensivel: null };
  const [imob, otica, construtora] = canais;
  if (!imob || !otica || !construtora) return;
  await s.receber(
    t,
    imob,
    msg(1, 0, "Boa tarde! Vi um apartamento de 2 quartos no site, ainda está disponível?", 9),
    opcoes,
  );
  const o = await s.receber(t, otica, msg(2, 1, "Oi, meus óculos já ficaram prontos?", 70), opcoes);
  await s.alterar(t, o.conversa.id, autor, "assumida", (c) => {
    c.responsavelId = "exemplo-atendente";
    c.estado = "em_atendimento";
    c.motivoFila = null;
  });
  const envio = await s.enfileirar(t, {
    conversaId: o.conversa.id,
    chave: "exemplo-envio-1",
    conteudo: { tipo: "texto", texto: "Vou conferir com o laboratório e já te retorno." },
    autor: "exemplo-atendente",
    ativo: false,
  });
  await s.reservar(t, 1, envio.envio.id);
  await s.concluir(t, envio.envio.id, { ok: false, retentavel: false, erro: "Canal de exemplo: nada é enviado." });
  const c = await s.receber(t, construtora, msg(3, 2, "Qual o prazo de entrega da obra do bloco B?", 60 * 30), opcoes);
  await s.alterar(t, c.conversa.id, autor, "encerrada", (x) => {
    x.estado = "encerrada";
  });
}
