/**
 * Página pública do link de Open Finance: a pessoa abre no celular, lê o que será compartilhado e conecta o
 * banco pelo widget da receptora autorizada (Pluggy Connect). O código vem no fragmento (#c=…), que o navegador
 * não manda ao servidor; assim que lido, sai da barra de endereço.
 */
import { useEffect, useState } from "react";
import { api } from "../lib/api";
import { base64DoArquivo } from "../lib/arquivo-base64";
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
  | { fase: "pronto"; conectarBanco: boolean }
  | { fase: "conectando" }
  | { fase: "concluido" };

export default function AutorizarOpenFinance() {
  const [codigo] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("c") ?? "");
  const [estado, setEstado] = useState<Estado>({ fase: "lendo" });
  const [erro, setErro] = useState("");
  const [extrato, setExtrato] = useState<"enviando" | "recebido" | null>(null);

  async function enviarExtrato(arquivo: File) {
    setErro("");
    if (arquivo.size > 3 * 1024 * 1024) {
      setErro("Arquivo grande demais: envie até 3 MB (os últimos 3 a 6 meses bastam).");
      return;
    }
    setExtrato("enviando");
    try {
      const arquivoBase64 = await base64DoArquivo(arquivo);
      await api.credito.openFinance.publico.enviarExtrato.mutate({ codigo, arquivoBase64 });
      setExtrato("recebido");
    } catch (e) {
      setExtrato(null);
      setErro(e instanceof Error ? e.message : "Não conseguimos ler o extrato.");
    }
  }

  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
    if (!codigo) {
      setEstado({ fase: "invalido", motivo: "Link incompleto. Abra de novo o link que a imobiliária enviou." });
      return;
    }
    api.credito.openFinance.publico.situacao
      .query({ codigo })
      .then((s) => setEstado(s.concluido ? { fase: "concluido" } : { fase: "pronto", conectarBanco: s.conectarBanco }))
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
              setEstado({ fase: "pronto", conectarBanco: true });
            });
        },
        onError: () => {
          setErro("O banco não concluiu a autorização. Você pode tentar de novo.");
          setEstado({ fase: "pronto", conectarBanco: true });
        },
      });
      await widget.init();
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível abrir a conexão com o banco.");
      setEstado({ fase: "pronto", conectarBanco: true });
    }
  }

  return (
    <main className="ccpf-publico">
      <h1>Dados do banco para análise de crédito</h1>
      {estado.fase === "lendo" && <p>Conferindo o link…</p>}
      {estado.fase === "invalido" && (
        <p role="alert" className="ccpf-aviso restricao">
          {estado.motivo}
        </p>
      )}
      {(estado.fase === "pronto" || estado.fase === "conectando") && (
        <>
          <p>
            A imobiliária pediu para analisar seu crédito com dados da sua conta no banco. Escolha um dos caminhos
            abaixo.
          </p>
          <ul>
            <li>
              <strong>O que fica guardado:</strong> só totais, como renda média, parcelas e aluguel. Nenhuma transação,
              descrição ou número de conta.
            </li>
            <li>
              <strong>Para que:</strong> análise de crédito do seu cadastro (locação ou compra).
            </li>
          </ul>
          {erro && (
            <p role="alert" className="ccpf-aviso restricao">
              {erro}
            </p>
          )}
          <section className="ccpf-opcao">
            <h2>Enviar o extrato (arquivo OFX)</h2>
            {extrato === "recebido" ? (
              <p className="ccpf-aviso ok">Extrato recebido. O arquivo foi lido e descartado; pode fechar a página.</p>
            ) : (
              <>
                <p className="ccpf-nota">
                  No app ou site do seu banco, abra o extrato da conta, escolha os últimos 3 a 6 meses e baixe em
                  <strong> OFX</strong> (às vezes aparece como "Money" ou "exportar para outros programas").
                </p>
                <label className="ccpf-botao arquivo">
                  {extrato === "enviando" ? "Enviando…" : "Escolher o arquivo .ofx"}
                  <input
                    type="file"
                    accept=".ofx,.OFX,application/x-ofx"
                    disabled={extrato === "enviando"}
                    onChange={(e) => {
                      const f = e.target.files?.[0];
                      e.target.value = "";
                      if (f) void enviarExtrato(f);
                    }}
                  />
                </label>
              </>
            )}
          </section>
          {estado.fase === "conectando" || estado.conectarBanco ? (
            <section className="ccpf-opcao">
              <h2>Ou conectar o banco pelo Open Finance</h2>
              <p className="ccpf-nota">
                Você escolhe o banco e autoriza no aplicativo dele, pelo Open Finance do Banco Central. Pode cancelar
                quando quiser, no app do banco. A conexão é feita pela Pluggy, receptora de dados autorizada.
              </p>
              <button
                type="button"
                className="ccpf-botao sec"
                disabled={estado.fase === "conectando"}
                onClick={() => void conectar()}
              >
                {estado.fase === "conectando" ? "Abrindo…" : "Conectar meu banco"}
              </button>
            </section>
          ) : null}
        </>
      )}
      {estado.fase === "concluido" && (
        <p className="ccpf-aviso ok">Pronto: seu banco está conectado. Pode fechar esta página.</p>
      )}
    </main>
  );
}
