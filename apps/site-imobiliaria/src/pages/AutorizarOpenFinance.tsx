/**
 * Página pública do link de Open Finance: a pessoa abre no celular, lê o que será compartilhado e conecta o
 * banco pelo widget da receptora autorizada (Pluggy Connect). O código vem no fragmento (#c=…), que o navegador
 * não manda ao servidor; assim que lido, sai da barra de endereço.
 */
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import "../plataforma/consulta-cpf.css";

const SCRIPT_PLUGGY = "https://cdn.pluggy.ai/pluggy-connect/latest/pluggy-connect.js";

interface ItemPluggy {
  item?: { id?: string };
}
interface WidgetPluggy {
  init(): Promise<void>;
}
type ConstrutorPluggy = new (o: {
  connectToken: string;
  includeSandbox?: boolean;
  onSuccess: (dados: ItemPluggy) => void;
  onError: (erro: unknown) => void;
}) => WidgetPluggy;

function carregarPluggy(): Promise<ConstrutorPluggy> {
  const w = window as unknown as { PluggyConnect?: ConstrutorPluggy };
  if (w.PluggyConnect) return Promise.resolve(w.PluggyConnect);
  return new Promise((ok, falha) => {
    const s = document.createElement("script");
    s.src = SCRIPT_PLUGGY;
    s.async = true;
    s.onload = () => (w.PluggyConnect ? ok(w.PluggyConnect) : falha(new Error("Widget indisponível.")));
    s.onerror = () => falha(new Error("Não foi possível carregar o widget do banco. Confira a internet."));
    document.head.appendChild(s);
  });
}

type Estado =
  | { fase: "lendo" }
  | { fase: "invalido"; motivo: string }
  | { fase: "pronto"; expiraEm: string }
  | { fase: "conectando" }
  | { fase: "concluido" };

export default function AutorizarOpenFinance() {
  const [codigo] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("c") ?? "");
  const [estado, setEstado] = useState<Estado>({ fase: "lendo" });
  const [erro, setErro] = useState("");

  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
    if (!codigo) {
      setEstado({ fase: "invalido", motivo: "Link incompleto. Abra de novo o link que a imobiliária enviou." });
      return;
    }
    api.credito.openFinance.publico.situacao
      .query({ codigo })
      .then((s) => setEstado(s.concluido ? { fase: "concluido" } : { fase: "pronto", expiraEm: s.expiraEm }))
      .catch((e: unknown) =>
        setEstado({ fase: "invalido", motivo: e instanceof Error ? e.message : "Link inválido ou vencido." }),
      );
  }, [codigo]);

  async function conectar() {
    setErro("");
    setEstado({ fase: "conectando" });
    try {
      const [{ token }, Pluggy] = await Promise.all([
        api.credito.openFinance.publico.token.mutate({ codigo }),
        carregarPluggy(),
      ]);
      const widget = new Pluggy({
        connectToken: token,
        onSuccess: (d) => {
          const itemId = d.item?.id;
          if (!itemId) return;
          api.credito.openFinance.publico.concluir
            .mutate({ codigo, itemId })
            .then(() => setEstado({ fase: "concluido" }))
            .catch((e: unknown) => {
              setErro(e instanceof Error ? e.message : "Não conseguimos registrar a conexão.");
              setEstado({ fase: "pronto", expiraEm: "" });
            });
        },
        onError: () => {
          setErro("O banco não concluiu a autorização. Você pode tentar de novo.");
          setEstado({ fase: "pronto", expiraEm: "" });
        },
      });
      await widget.init();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível abrir a conexão com o banco.");
      setEstado({ fase: "pronto", expiraEm: "" });
    }
  }

  return (
    <main className="ccpf-publico">
      <h1>Autorizar Open Finance</h1>
      {estado.fase === "lendo" && <p>Conferindo o link…</p>}
      {estado.fase === "invalido" && (
        <p role="alert" className="ccpf-aviso restricao">
          {estado.motivo}
        </p>
      )}
      {(estado.fase === "pronto" || estado.fase === "conectando") && (
        <>
          <p>
            A imobiliária pediu para analisar seu crédito com dados do seu banco, pelo Open Finance do Banco Central.
            Você escolhe o banco e autoriza no aplicativo dele.
          </p>
          <ul>
            <li>
              <strong>O que é lido:</strong> contas, entradas e saídas, empréstimos, cartões e investimentos dos últimos
              meses.
            </li>
            <li>
              <strong>O que fica guardado:</strong> só totais, como renda média, parcelas e dívida em banco. Nenhuma
              transação, descrição ou número de conta.
            </li>
            <li>
              <strong>Para que:</strong> análise de crédito do seu cadastro (locação ou compra).
            </li>
            <li>
              <strong>Você pode cancelar</strong> quando quiser, no app do banco.
            </li>
          </ul>
          {erro && (
            <p role="alert" className="ccpf-aviso restricao">
              {erro}
            </p>
          )}
          <button
            type="button"
            className="ccpf-botao"
            disabled={estado.fase === "conectando"}
            onClick={() => void conectar()}
          >
            {estado.fase === "conectando" ? "Abrindo…" : "Conectar meu banco"}
          </button>
          <p className="ccpf-nota">A conexão é feita pela Pluggy, receptora de dados autorizada pelo Banco Central.</p>
        </>
      )}
      {estado.fase === "concluido" && (
        <p className="ccpf-aviso ok">Pronto: seu banco está conectado. Pode fechar esta página.</p>
      )}
    </main>
  );
}
