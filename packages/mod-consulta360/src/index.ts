import { EVENTOS_CONSULTA360, PublicadorEventosConsulta360 } from "./eventos.ts";
import { BarramentoSincronizacaoInterna } from "./eventos-sincronizacao.ts";
import { criarFerramentasConsulta360 } from "./ferramentas.ts";
import { definirModulo } from "./plataforma-compat.ts";
import { criarRouterConsulta360, PERMISSOES_CONSULTA360 } from "./router.ts";
import { ServicoConsulta360, type ServicoConsulta360Config } from "./servico.ts";
import { StorageSeguroConsulta360 } from "./storage-seguro.ts";

export * from "./bureaus-credito.ts";
export * from "./capacidade-pagamento.ts";
export * from "./config-kytto.ts";
export * from "./eventos.ts";
export * from "./eventos-sincronizacao.ts";
export * from "./excel-exporter.ts";
export * from "./ferramentas.ts";
export * from "./fontes-kytto-confiaveis.ts";
export * from "./fontes-publicas.ts";
export * from "./gcp-ai-engine.ts";
export * from "./grafo-motor.ts";
export * from "./grafo-rede-lancamento.ts";
export * from "./integracao-apis-publicas-avancadas.ts";
export * from "./integracao-cgu-ceis.ts";
export * from "./integracao-hobbies-interesses.ts";
export * from "./integracao-inss-dataprev.ts";
export * from "./integracao-pgfn-regularize.ts";
export * from "./integracao-redes-sociais-osint.ts";
export * from "./integracao-tse-eleitoral.ts";
export * from "./integracao-veiculos-bens.ts";
export * from "./pdf-exporter.ts";
export * from "./plataforma-compat.ts";
export * from "./resolvedor-osint-cpf.ts";
export * from "./router.ts";
export * from "./servico.ts";
export * from "./storage-seguro.ts";
export * from "./tipos.ts";
export * from "./validador-integracoes.ts";
export * from "./validadores.ts";
export * from "./validadores-estaduais-pix.ts";
export * from "./views/carteira-html.ts";
export * from "./views/consulta-cpf-html.ts";
export * from "./views/login-html.ts";

export interface ModuloConsulta360InstanciaConfig extends ServicoConsulta360Config {
  barramentoInterno?: BarramentoSincronizacaoInterna;
  storageSeguro?: StorageSeguroConsulta360;
}

/**
 * Fábrica oficial do Módulo Corporativo Consulta360 / DataGraph Brasil
 */
export function criarModuloConsulta360(config: ModuloConsulta360InstanciaConfig = {}) {
  const publicador = config.publicadorEventos || new PublicadorEventosConsulta360();
  const servico = new ServicoConsulta360({ ...config, publicadorEventos: publicador });
  const router = criarRouterConsulta360(servico);
  const ferramentas = criarFerramentasConsulta360(servico);
  const barramentoInterno = config.barramentoInterno || new BarramentoSincronizacaoInterna();
  const storageSeguro = config.storageSeguro || new StorageSeguroConsulta360();

  const modulo = definirModulo({
    nome: "consulta360",
    versao: "2.1.0",
    descricao:
      "Módulo corporativo pericial de consulta cadastral 360, KYC/AML, análise de crédito, rede de relacionamentos e grafos multinível",
    dependeDe: ["core"],
    permissoes: [...PERMISSOES_CONSULTA360],
    eventosPublicados: [
      ...EVENTOS_CONSULTA360,
      "interno.nossa_gente.colaborador.admitido",
      "interno.ultra.fornecedor.homologado",
      "interno.consulta360.score.atualizado",
    ],
    router,
    ferramentas,
  });

  return {
    modulo,
    router,
    servico,
    barramentoInterno,
    storageSeguro,
  };
}

export default criarModuloConsulta360;

export * from "./router-integracoes-reais.ts";

