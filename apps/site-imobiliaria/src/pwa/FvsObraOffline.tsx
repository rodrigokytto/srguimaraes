import { type FormEvent, useEffect, useState } from "react";
import {
  assinarRegistro,
  atualizarObras,
  type ConteudoFvs,
  guardarNaFila,
  type ItemFila,
  lerObras,
  listarFila,
  type ObraCampo,
  type ResultadoItem,
  sincronizarFila,
  tokenPainel,
} from "./fvs-campo";

type Item = ConteudoFvs["itens"][number];
const itemVazio = (): Item => ({ descricao: "", criterio: "", resultado: "conforme", observacao: "" });
const RESULTADOS: Record<ResultadoItem, string> = {
  conforme: "Conforme",
  nao_conforme: "Não conforme",
  nao_se_aplica: "Não se aplica",
};

/**
 * FVS e não conformidades da obra sem internet: preenche, assina (nome + SHA-256) e guarda no aparelho;
 * sincroniza quando houver conexão e sessão da equipe.
 */
export default function FvsObraOffline() {
  const [obras, setObras] = useState<ObraCampo[]>([]);
  const [fila, setFila] = useState<ItemFila[]>([]);
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [obraId, setObraId] = useState("");
  const [servico, setServico] = useState("");
  const [local, setLocal] = useState("");
  const [itens, setItens] = useState<Item[]>([itemVazio()]);
  const [observacoes, setObservacoes] = useState("");
  const [nome, setNome] = useState("");
  const [registro, setRegistro] = useState("");
  const [ncTitulo, setNcTitulo] = useState("");
  const [ncGravidade, setNcGravidade] = useState<"baixa" | "media" | "alta" | "critica">("media");
  const [ncAcao, setNcAcao] = useState("");
  const [ncPrazo, setNcPrazo] = useState("");

  const recarregar = async () => {
    setObras(await lerObras());
    setFila(await listarFila());
  };
  useEffect(() => {
    Promise.all([lerObras(), listarFila()])
      .then(([o, f]) => {
        setObras(o);
        setFila(f);
      })
      .catch((e: Error) => setAviso(e.message));
  }, []);

  const executar = async (fazer: () => Promise<string>) => {
    setOcupado(true);
    try {
      setAviso(await fazer());
      await recarregar();
    } catch (e) {
      setAviso((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };
  const exigirSessao = () => {
    const t = tokenPainel();
    if (!t) throw Error("Entre no painel da equipe neste aparelho (com internet) para sincronizar.");
    if (!navigator.onLine) throw Error("Sem internet agora: os registros continuam guardados neste aparelho.");
    return t;
  };

  const salvar = (e: FormEvent) => {
    e.preventDefault();
    void executar(async () => {
      const validos = itens
        .map((i) => ({
          ...i,
          descricao: i.descricao.trim(),
          criterio: i.criterio.trim(),
          observacao: i.observacao.trim(),
        }))
        .filter((i) => i.descricao);
      if (!obraId) throw Error("Escolha a obra.");
      if (!validos.length) throw Error("Inclua ao menos um item verificado.");
      const agora = new Date();
      const fvs: ConteudoFvs = {
        id: crypto.randomUUID(),
        obraId,
        servico: servico.trim(),
        local: local.trim(),
        itens: validos,
        observacoes: observacoes.trim(),
        inspecionadoEm: agora.toISOString(),
      };
      await guardarNaFila(await assinarRegistro("fvs", fvs, nome, registro));
      let nc = "";
      if (validos.some((i) => i.resultado === "nao_conforme") && ncTitulo.trim()) {
        await guardarNaFila(
          await assinarRegistro(
            "nao_conformidade",
            {
              id: crypto.randomUUID(),
              obraId,
              fvsId: fvs.id,
              titulo: ncTitulo.trim(),
              descricao: validos
                .filter((i) => i.resultado === "nao_conforme")
                .map((i) => `${i.descricao}${i.observacao ? `: ${i.observacao}` : ""}`)
                .join("; ")
                .slice(0, 2000),
              gravidade: ncGravidade,
              local: local.trim(),
              acaoCorretiva: ncAcao.trim(),
              prazo: ncPrazo || null,
              registradaEm: agora.toISOString(),
            },
            nome,
            registro,
          ),
        );
        nc = " e a não conformidade";
      }
      setItens([itemVazio()]);
      setObservacoes("");
      setNcTitulo("");
      setNcAcao("");
      setNcPrazo("");
      return `FVS${nc} assinada e guardada neste aparelho.`;
    });
  };

  const temNaoConforme = itens.some((i) => i.resultado === "nao_conforme");
  return (
    <section className="pwa-painel" id="fvs" aria-labelledby="titulo-fvs">
      <h2 id="titulo-fvs">Obra · FVS e não conformidades (PBQP-H)</h2>
      <p>
        Funciona sem internet. Cada ficha é assinada com o seu nome e o SHA-256 do conteúdo, e só sai do aparelho quando
        o servidor confirma a gravação.
      </p>
      <div className="pwa-acoes">
        <button
          type="button"
          disabled={ocupado}
          onClick={() =>
            void executar(
              async () => `${(await atualizarObras(exigirSessao())).length} obra(s) guardada(s) para uso offline.`,
            )
          }
        >
          Atualizar lista de obras
        </button>
        <button
          type="button"
          disabled={ocupado || !fila.length}
          onClick={() =>
            void executar(async () => {
              const r = await sincronizarFila(exigirSessao());
              return `Sincronização: ${r.gravados} gravado(s), ${r.jaSincronizados} já no servidor, ${r.rejeitados} recusado(s).`;
            })
          }
        >
          Sincronizar ({fila.length})
        </button>
      </div>
      {obras.length === 0 ? (
        <p>Nenhuma obra guardada. Conectado e com login, use “Atualizar lista de obras”.</p>
      ) : (
        <form onSubmit={salvar}>
          <label>
            Obra
            <select required value={obraId} onChange={(e) => setObraId(e.target.value)}>
              <option value="">Escolha…</option>
              {obras.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.codigo} · {o.nome}
                </option>
              ))}
            </select>
          </label>
          <label>
            Serviço verificado
            <input required minLength={2} value={servico} onChange={(e) => setServico(e.target.value)} />
          </label>
          <label>
            Local (unidade, pavimento, cômodo)
            <input required minLength={2} value={local} onChange={(e) => setLocal(e.target.value)} />
          </label>
          <fieldset>
            <legend>Itens verificados</legend>
            {itens.map((it, n) => (
              <div key={n} className="pwa-item-fvs">
                <input
                  aria-label={`Item ${n + 1}: o que foi verificado`}
                  placeholder="O que foi verificado"
                  value={it.descricao}
                  onChange={(e) => setItens(itens.map((x, i) => (i === n ? { ...x, descricao: e.target.value } : x)))}
                />
                <input
                  aria-label={`Item ${n + 1}: critério de aceitação`}
                  placeholder="Critério de aceitação"
                  value={it.criterio}
                  onChange={(e) => setItens(itens.map((x, i) => (i === n ? { ...x, criterio: e.target.value } : x)))}
                />
                <select
                  aria-label={`Item ${n + 1}: resultado`}
                  value={it.resultado}
                  onChange={(e) =>
                    setItens(itens.map((x, i) => (i === n ? { ...x, resultado: e.target.value as ResultadoItem } : x)))
                  }
                >
                  {Object.entries(RESULTADOS).map(([v, t]) => (
                    <option key={v} value={v}>
                      {t}
                    </option>
                  ))}
                </select>
                <input
                  aria-label={`Item ${n + 1}: observação`}
                  placeholder="Observação"
                  value={it.observacao}
                  onChange={(e) => setItens(itens.map((x, i) => (i === n ? { ...x, observacao: e.target.value } : x)))}
                />
              </div>
            ))}
            <button type="button" onClick={() => setItens([...itens, itemVazio()])} disabled={itens.length >= 60}>
              Adicionar item
            </button>
          </fieldset>
          <label>
            Observações gerais
            <textarea value={observacoes} onChange={(e) => setObservacoes(e.target.value)} />
          </label>
          {temNaoConforme && (
            <fieldset>
              <legend>Não conformidade</legend>
              <label>
                Título
                <input value={ncTitulo} onChange={(e) => setNcTitulo(e.target.value)} />
              </label>
              <label>
                Gravidade
                <select
                  value={ncGravidade}
                  onChange={(e) => setNcGravidade(e.target.value as "baixa" | "media" | "alta" | "critica")}
                >
                  <option value="baixa">Baixa</option>
                  <option value="media">Média</option>
                  <option value="alta">Alta</option>
                  <option value="critica">Crítica</option>
                </select>
              </label>
              <label>
                Ação corretiva
                <input value={ncAcao} onChange={(e) => setNcAcao(e.target.value)} />
              </label>
              <label>
                Prazo
                <input type="date" value={ncPrazo} onChange={(e) => setNcPrazo(e.target.value)} />
              </label>
            </fieldset>
          )}
          <label>
            Nome de quem assina
            <input required minLength={3} value={nome} onChange={(e) => setNome(e.target.value)} />
          </label>
          <label>
            Registro profissional (CREA/CFT, opcional)
            <input value={registro} onChange={(e) => setRegistro(e.target.value)} />
          </label>
          <button type="submit" disabled={ocupado}>
            Assinar e guardar no aparelho
          </button>
        </form>
      )}
      {fila.length > 0 && (
        <details>
          <summary>Na fila deste aparelho ({fila.length})</summary>
          <ul>
            {fila.map((i) => (
              <li key={i.id}>
                {i.registro.tipo === "fvs"
                  ? `FVS · ${i.registro.conteudo.servico}`
                  : `NC · ${i.registro.conteudo.titulo}`}{" "}
                · assinado por {i.registro.assinatura.nome} · SHA-256 {i.registro.assinatura.sha256.slice(0, 12)}…
                {i.motivo ? ` · recusado: ${i.motivo}` : ""}
              </li>
            ))}
          </ul>
        </details>
      )}
      <p role="status">{aviso}</p>
    </section>
  );
}
