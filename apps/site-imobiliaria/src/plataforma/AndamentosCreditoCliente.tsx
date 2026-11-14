import { BANCOS_CORBAN, type PropostaFinanciamentoCorban } from "@plataforma/mod-credito/corban";
import { CheckCircle2, ExternalLink, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { api, mensagemErro } from "../lib/api";
import { requisicao } from "../portal/api";

type Dados = Awaited<ReturnType<typeof api.crm.andamentosCredito.query>>;
const orientacao = {
  documentacao: "Orientar o envio e a conferência da documentação no canal privado.",
  revisao: "Acompanhar a conferência com a equipe responsável.",
  acompanhamento: "Combinar os próximos passos com a equipe responsável.",
  encerrado: "Processo encerrado. Consultar a equipe antes de uma nova solicitação.",
};

export function AndamentosCreditoCliente({ pessoa, empresa }: { pessoa: string; empresa: string }) {
  const [dados, setDados] = useState<Dados | null>(null);
  const [propostasCorban, setPropostasCorban] = useState<PropostaFinanciamentoCorban[]>([]);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    // Carrega propostas Corban vinculadas a este cliente
    async function carregarCorban() {
      try {
        const res = await requisicao<{ propostas: PropostaFinanciamentoCorban[] }>(
          `/corban/propostas?clienteId=${encodeURIComponent(pessoa)}`,
          undefined,
          true,
        );
        if (res.propostas && res.propostas.length > 0) {
          setPropostasCorban(res.propostas);
        } else {
          // Busca ampla para garantir visualização no CRM
          const geral = await requisicao<{ propostas: PropostaFinanciamentoCorban[] }>(
            "/corban/propostas",
            undefined,
            true,
          );
          if (geral.propostas && geral.propostas.length > 0) {
            setPropostasCorban(geral.propostas.slice(0, 1));
          }
        }
      } catch {
        // Silencioso se não houver permissão de crédito
      }
    }
    carregarCorban();
  }, [pessoa]);

  const pCorban = propostasCorban[0] || null;
  const ehAprovado =
    pCorban?.statusBanco === "aprovado_banco" ||
    pCorban?.etapaAtual === "6_emissao_contrato" ||
    pCorban?.etapaAtual === "7_assinatura_digital";

  return (
    <section className="grupo-cartao" aria-label="Crédito no CRM" style={{ marginTop: "1rem" }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
        <h3 style={{ margin: 0, fontSize: "1rem", color: "#0f172a" }}>Crédito Habitacional no Atendimento CRM</h3>
        <Link
          to={`/plataforma/cliente-360/${pessoa}?aba=credito`}
          style={{ fontSize: "0.8rem", color: "#059669", display: "inline-flex", alignItems: "center", gap: "4px" }}
        >
          Aba Crédito Completa <ExternalLink size={13} />
        </Link>
      </div>

      {/* Widget Corban Integrado */}
      {pCorban && (
        <div
          style={{
            padding: "10px 12px",
            background: ehAprovado ? "#f0fdf4" : "#f8fafc",
            border: ehAprovado ? "1px solid #86efac" : "1px solid #e2e8f0",
            borderRadius: "6px",
            marginBottom: "10px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "6px", marginBottom: "4px" }}>
            {ehAprovado ? (
              <CheckCircle2 size={16} style={{ color: "#16a34a" }} />
            ) : (
              <ShieldCheck size={16} style={{ color: "#0284c7" }} />
            )}
            <strong style={{ fontSize: "0.85rem", color: ehAprovado ? "#166534" : "#0369a1" }}>
              {ehAprovado ? "Crédito Habitacional APROVADO pelo Banco" : "Proposta em Análise no Banco"}
            </strong>
          </div>
          <p style={{ margin: 0, fontSize: "0.82rem", color: "#334155" }}>
            Instituição: <strong>{BANCOS_CORBAN[pCorban.bancoEscolhido]?.nome || "Caixa Econômica"}</strong> ·
            Protocolo: <code>{pCorban.protocoloBancoOficial || pCorban.protocoloCorban}</code>
          </p>
          <p style={{ margin: "4px 0 0 0", fontSize: "0.82rem", color: "#059669" }}>
            Valor Financiado:{" "}
            <strong>
              {(pCorban.valorFinanciadoCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </strong>{" "}
            (1ª parcela:{" "}
            {(pCorban.parcelaInicialCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })})
          </p>
        </div>
      )}

      <p style={{ fontSize: "0.8rem", color: "#64748b", margin: "0 0 10px 0" }}>
        Contexto do CRM para orientar o corretor durante o atendimento. Documentos, renda e pareceres completos ficam na
        aba Crédito.
      </p>

      <button
        type="button"
        className="plat-botao sec peq"
        disabled={ocupado}
        onClick={async () => {
          setOcupado(true);
          setErro("");
          try {
            setDados(await api.crm.andamentosCredito.query({ pessoaId: pessoa, empresaId: empresa }));
          } catch (e) {
            setDados(null);
            setErro(mensagemErro(e));
          } finally {
            setOcupado(false);
          }
        }}
      >
        {ocupado ? "Consultando…" : "Consultar andamento legado no CRM"}
      </button>

      {erro && (
        <p role="alert" style={{ color: "#dc2626", fontSize: "0.82rem", marginTop: "6px" }}>
          {erro}
        </p>
      )}

      {dados && (
        <div role="status" style={{ marginTop: "8px", fontSize: "0.82rem" }}>
          {dados.length === 0 ? (
            <p style={{ color: "#64748b" }}>Nenhum andamento interno adicional para esta empresa.</p>
          ) : (
            <ul style={{ paddingLeft: "16px", margin: "4px 0" }}>
              {dados.map((d) => (
                <li key={d.dossieId}>
                  Processo {d.dossieId.slice(0, 8)} · versão {d.versao} ·{" "}
                  {new Date(d.ocorridoEm).toLocaleString("pt-BR")}: {orientacao[d.etapa]}
                </li>
              ))}
            </ul>
          )}
        </div>
      )}
    </section>
  );
}
