import type { RepositorioRegistros } from "@plataforma/db";
import {
  type CatalogosPublicosCredito,
  consultarCatalogosPublicos,
  instituicoesCatalogo,
} from "./catalogos-publicos-credito.ts";

const tipoMonitor = "credito_monitor_fonte";

type EstadoFonte = "completa" | "parcial" | "divergente" | "recusada" | "indisponivel" | "incompativel";
export type MonitorFonteCredito = {
  banco: CatalogosPublicosCredito["banco"];
  ultimaTentativaEm: string;
  ultimaCompletaEm: string | null;
  pendenciasConsecutivas: number;
  financiamentos: EstadoFonte;
  emprestimos: EstadoFonte;
};

function estado(fonte: CatalogosPublicosCredito["financiamentos"]): EstadoFonte {
  if (fonte.estado === "resposta_invalida") return "incompativel";
  if (fonte.estado !== "consultado") return fonte.motivo === "acesso_recusado" ? "recusada" : "indisponivel";
  if (fonte.total === null) return "divergente";
  return fonte.total === fonte.amostra ? "completa" : "parcial";
}

export function registrarLeituraFonte(
  anterior: MonitorFonteCredito | null,
  leitura: CatalogosPublicosCredito,
): MonitorFonteCredito {
  if (anterior && anterior.ultimaTentativaEm >= leitura.consultadoEm) return anterior;
  const financiamentos = estado(leitura.financiamentos);
  const emprestimos = estado(leitura.emprestimos);
  const completa = financiamentos === "completa" && emprestimos === "completa";
  return {
    banco: leitura.banco,
    ultimaTentativaEm: leitura.consultadoEm,
    ultimaCompletaEm: completa ? leitura.consultadoEm : (anterior?.ultimaCompletaEm ?? null),
    pendenciasConsecutivas: completa ? 0 : (anterior?.pendenciasConsecutivas ?? 0) + 1,
    financiamentos,
    emprestimos,
  };
}

export function listarMonitorFontes(repo: RepositorioRegistros, tenant: string, empresa: string) {
  return repo.transacao(tenant, async (tx) => {
    const leituras = await tx.listar<MonitorFonteCredito>(tipoMonitor, empresa);
    return leituras.filter((leitura) => instituicoesCatalogo.some(({ codigo }) => codigo === leitura.banco));
  });
}

export function salvarLeituraFonte(
  repo: RepositorioRegistros,
  tenant: string,
  empresa: string,
  dados: CatalogosPublicosCredito,
) {
  return repo.transacao(tenant, async (tx) => {
    const id = `${empresa}:${dados.banco}`;
    const anterior = await tx.obter<MonitorFonteCredito>(tipoMonitor, id, empresa);
    const leitura = registrarLeituraFonte(anterior, dados);
    if (leitura !== anterior) await tx.salvar(tipoMonitor, id, empresa, leitura);
    return leitura;
  });
}

export async function monitorarProximaFonte(repo: RepositorioRegistros, tenant: string, empresa: string) {
  const leituras = await listarMonitorFontes(repo, tenant, empresa);
  const tentativas = new Map(leituras.map((r) => [r.banco, Date.parse(r.ultimaTentativaEm)]));
  const ultima = (banco: CatalogosPublicosCredito["banco"]) => tentativas.get(banco) ?? 0;
  const proxima = [...instituicoesCatalogo].sort((a, b) => ultima(a.codigo) - ultima(b.codigo))[0];
  if (!proxima || Date.now() - ultima(proxima.codigo) < 20 * 3_600_000) return null;
  const dados = await consultarCatalogosPublicos(proxima.codigo);
  return salvarLeituraFonte(repo, tenant, empresa, dados);
}
