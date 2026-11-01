import { useState } from "react";
import { api, mensagemErro, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
export function SelecoesPedido({ pedidoId }: { pedidoId: string }) {
  const [aberta, setAberta] = useState(false),
    [ids, setIds] = useState<string[]>([]),
    [link, setLink] = useState(""),
    [erro, setErro] = useState(""),
    [ocupado, setOcupado] = useState(false);
  const acervo = useCarregar(
    () =>
      aberta
        ? api.imobiliaria.admin.imoveis.listar.query({ site: SITE, status: ["publicado", "reservado"] })
        : Promise.resolve([]),
    [aberta],
  );
  const lista = useCarregar(
    () => (aberta ? api.crm.selecoes.listar.query({ site: SITE, pedidoId }) : Promise.resolve([])),
    [aberta, pedidoId],
  );
  const [chave, setChave] = useState(() => ({
    id: crypto.randomUUID(),
    segredo: Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) => v.toString(16).padStart(2, "0")).join(""),
  }));
  async function criar() {
    setOcupado(true);
    setErro("");
    try {
      await api.crm.selecoes.criar.mutate({ site: SITE, pedidoId, imovelIds: ids, dias: 7, ...chave });
      setLink(`${location.origin}/selecao#${chave.id}.${chave.segredo}`);
      setChave({
        id: crypto.randomUUID(),
        segredo: Array.from(crypto.getRandomValues(new Uint8Array(32)), (v) => v.toString(16).padStart(2, "0")).join(
          "",
        ),
      });
      lista.recarregar();
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <details className="selecao-pedido" onToggle={(e) => setAberta(e.currentTarget.open)}>
      <summary>Seleção privada e preferências do cliente</summary>
      <p>Escolha até 20 imóveis. O link vale 7 dias e pode ser revogado. Criar a seleção não envia mensagem.</p>
      {(erro || lista.erro) && <p role="alert">{erro || lista.erro}</p>}
      <div style={{ maxHeight: 300, overflow: "auto" }}>
        {acervo.dados?.map((i) => (
          <label key={i.id} style={{ display: "flex", gap: 8, minHeight: 44, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={ids.includes(i.id)}
              disabled={ocupado || (!ids.includes(i.id) && ids.length >= 20)}
              onChange={(e) => {
                setIds((a) => (e.target.checked ? [...a, i.id] : a.filter((x) => x !== i.id)));
                setLink("");
              }}
            />
            <span>
              {i.codigo} · {i.titulo}
            </span>
          </label>
        ))}
      </div>
      <button type="button" className="botao" disabled={ocupado || !ids.length} onClick={() => void criar()}>
        Criar link privado
      </button>
      {link && (
        <p>
          <a href={link} target="_blank" rel="noreferrer">
            Abrir seleção criada
          </a>
          <input aria-label="Link privado da seleção" readOnly value={link} />
        </p>
      )}
      {lista.dados?.map((s) => (
        <div key={s.id}>
          <p>
            Até {new Date(s.expiraEm).toLocaleDateString("pt-BR")} · {s.revogadaEm ? "Revogada" : "Link criado"}
          </p>
          <p>
            Novidades: {s.alertasAtivos ? "acompanhamento solicitado" : "sem solicitação ativa"}. Envios dependem da
            confirmação no atendimento.
          </p>
          <ul>
            {Object.entries(s.respostas).map(([id, resposta]) => (
              <li key={id}>
                {acervo.dados?.find((i) => i.id === id)?.codigo ?? "Imóvel indisponível"}:{" "}
                {resposta.replaceAll("_", " ")}
                {s.detalhesRespostas?.[id]?.motivo && <p>Motivo: {s.detalhesRespostas?.[id]?.motivo}</p>}
                {s.detalhesRespostas?.[id]?.em && (
                  <small>Resposta em {new Date(s.detalhesRespostas?.[id]?.em ?? "").toLocaleString("pt-BR")}</small>
                )}
              </li>
            ))}
          </ul>
          {!s.revogadaEm && (
            <button
              type="button"
              className="botao botao-contorno"
              disabled={ocupado}
              onClick={() => {
                setOcupado(true);
                void api.crm.selecoes.revogar
                  .mutate({ site: SITE, id: s.id })
                  .then(() => {
                    setLink("");
                    lista.recarregar();
                  })
                  .catch((e) => setErro(mensagemErro(e)))
                  .finally(() => setOcupado(false));
              }}
            >
              Revogar link desta seleção
            </button>
          )}
        </div>
      ))}
    </details>
  );
}
