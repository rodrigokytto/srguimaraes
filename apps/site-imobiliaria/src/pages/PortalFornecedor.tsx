import { type FormEvent, useEffect, useState } from "react";
import "../plataforma/comprador-inteligente.css";

type Proposta = {
  versao: number;
  itens: {
    precoUnitarioCentavos: number;
    marca: string;
    quantidade?: number;
    unidade?: string;
    tributacao?: { situacao: "incluidos" | "acrescidos" | "nao_informado"; valorCentavos?: number };
  }[];
  freteCentavos: number;
  descargaCentavos: number;
  adicionaisCentavos: number;
  descontoCentavos: number;
  prazoDias: number;
  validadeAte: string;
  pagamento: string;
  tipoFrete: "CIF" | "FOB";
  observacoes: string;
  totalCentavos: number;
};
type Painel = {
  fornecedor: string;
  correcao?: { mensagem: string; estado: "pendente" | "respondida"; versao: number; prazoResposta: string } | null;
  solicitacao: {
    titulo: string;
    destino: string;
    prazoResposta: string;
    itens: { descricao: string; quantidade: number; unidade: string }[];
  };
  proposta: Proposta | null;
  anexos: { id: string; nome: string; bytes: number }[];
  anexosDisponiveis: boolean;
};
export default function PortalFornecedor() {
  const [acesso] = useState(() => new URLSearchParams(window.location.hash.slice(1)).get("acesso") ?? "");
  const [painel, setPainel] = useState<Painel | null>(null);
  const [erro, setErro] = useState("");
  const [mensagem, setMensagem] = useState("");
  const [ocupado, setOcupado] = useState(false);
  async function chamar<T>(acao: string, dados?: unknown): Promise<T> {
    const r = await fetch(`/api/fornecedor/${acao}`, {
      method: "POST",
      headers: { "content-type": "application/json", authorization: `Bearer ${acesso}` },
      body: JSON.stringify(dados ?? {}),
      cache: "no-store",
      credentials: "omit",
    });
    const j = await r.json();
    if (!r.ok) throw Error(j.erro ?? "Não foi possível concluir. Tente novamente.");
    return j as T;
  }
  // O segredo permanece apenas na memória desta aba; não segue em URL, histórico ou armazenamento local.
  // biome-ignore lint/correctness/useExhaustiveDependencies: convite capturado uma vez por abertura
  useEffect(() => {
    window.history.replaceState(null, "", window.location.pathname);
    let ativo = true;
    if (!acesso) {
      setErro("Abra o link individual enviado por e-mail pela Guimarães Construtora.");
      return;
    }
    chamar<Painel>("acessar")
      .then((r) => {
        if (ativo) setPainel(r);
      })
      .catch((e) => {
        if (ativo) setErro(e.message);
      });
    return () => {
      ativo = false;
    };
  }, [acesso]);
  async function enviar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!painel) return;
    const d = new FormData(e.currentTarget),
      texto = (k: string) => String(d.get(k) ?? "");
    const centavos = (k: string) => Math.round(Number(texto(k)) * 100);
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      await chamar("proposta", {
        versao: painel.proposta?.versao ?? 0,
        anexoIds: d.getAll("anexoIds").map(String),
        itens: painel.solicitacao.itens.map((_, n) => ({
          precoUnitarioCentavos: centavos(`preco-${n}`),
          marca: texto(`marca-${n}`),
          quantidade: Number(texto(`quantidade-${n}`)),
          unidade: texto(`unidade-${n}`),
          tributacao: {
            situacao: texto(`tributacao-${n}`),
            ...(texto(`impostos-${n}`).trim() ? { valorCentavos: centavos(`impostos-${n}`) } : {}),
          },
        })),
        freteCentavos: centavos("frete"),
        descargaCentavos: centavos("descarga"),
        adicionaisCentavos: centavos("adicionais"),
        descontoCentavos: centavos("desconto"),
        prazoDias: Number(texto("prazo")),
        validadeAte: texto("validade"),
        pagamento: texto("pagamento"),
        tipoFrete: texto("tipoFrete"),
        observacoes: texto("observacoes"),
        confirmado: d.get("confirmado") === "on",
      });
      setPainel(await chamar<Painel>("acessar"));
      setMensagem("Proposta recebida. A equipe fará a conferência; este envio não confirma uma compra.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha ao enviar.");
    } finally {
      setOcupado(false);
    }
  }
  async function anexar(arquivo: File) {
    if (arquivo.size > 5 * 1024 * 1024) {
      setErro("O arquivo deve ter até 5 MB.");
      return;
    }
    setOcupado(true);
    setErro("");
    setMensagem("");
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const leitor = new FileReader();
        leitor.onload = () => resolve(String(leitor.result).split(",")[1] ?? "");
        leitor.onerror = () => reject(Error("Não foi possível ler o arquivo."));
        leitor.readAsDataURL(arquivo);
      });
      await chamar("anexo", { nome: arquivo.name, mime: arquivo.type, conteudoBase64: base64 });
      setPainel(await chamar<Painel>("acessar"));
      setMensagem("Anexo recebido e verificado.");
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Falha no anexo.");
    } finally {
      setOcupado(false);
    }
  }
  const p = painel?.proposta;
  return (
    <main className="ci-container" style={{ maxWidth: 960, margin: "auto", padding: 24 }}>
      <h1>Proposta para a Guimarães Construtora</h1>
      <p>Convite individual. Não encaminhe seu link de acesso.</p>
      {erro && <p role="alert">{erro}</p>}
      <p role="status">{mensagem || (ocupado ? "Processando…" : "")}</p>
      {painel && (
        <>
          <h2>{painel.solicitacao.titulo}</h2>
          <p>
            {painel.fornecedor} · Responder até {painel.solicitacao.prazoResposta}
          </p>
          <p>Entrega: {painel.solicitacao.destino}</p>
          {painel.correcao && (
            <section aria-label="Correção solicitada pela equipe">
              <h2>Correção da versão {painel.correcao.versao}</h2>
              <p>{painel.correcao.mensagem}</p>
              <p>
                Prazo: {painel.correcao.prazoResposta}.{" "}
                {painel.correcao.estado === "pendente"
                  ? "Revise os campos e anexe o documento corrigido antes de reenviar."
                  : "Resposta recebida; aguarde a conferência da equipe."}
              </p>
              <p>O histórico será preservado. A nova versão precisa de nova aprovação.</p>
            </section>
          )}
          <form onSubmit={enviar}>
            <fieldset disabled={ocupado}>
              <legend>Proposta detalhada</legend>
              {painel.solicitacao.itens.map((item, n) => (
                // biome-ignore lint/suspicious/noArrayIndexKey: itens imutáveis da solicitação, nunca reordenados
                <fieldset key={`${n}-${item.descricao}`} className="ci-grid-campos">
                  <legend>
                    {item.descricao} — {item.quantidade} {item.unidade}
                  </legend>
                  <label className="ci-campo">
                    Quantidade ofertada
                    <input
                      name={`quantidade-${n}`}
                      type="number"
                      min="0.001"
                      max="1000000"
                      step="0.001"
                      required
                      defaultValue={p?.itens[n]?.quantidade ?? item.quantidade}
                    />
                  </label>
                  <label className="ci-campo">
                    Unidade ofertada
                    <input
                      name={`unidade-${n}`}
                      maxLength={20}
                      required
                      defaultValue={p?.itens[n]?.unidade ?? item.unidade}
                    />
                  </label>
                  <label className="ci-campo">
                    Impostos deste item
                    <select
                      name={`tributacao-${n}`}
                      defaultValue={p?.itens[n]?.tributacao?.situacao ?? "nao_informado"}
                    >
                      <option value="nao_informado">Não informado — conferir</option>
                      <option value="incluidos">Incluídos no preço unitário</option>
                      <option value="acrescidos">Acrescidos ao total deste item</option>
                    </select>
                  </label>
                  <label className="ci-campo">
                    Valor total dos impostos do item (R$)
                    <input
                      name={`impostos-${n}`}
                      type="number"
                      min="0"
                      step="0.01"
                      defaultValue={
                        p?.itens[n]?.tributacao?.valorCentavos === undefined
                          ? undefined
                          : p.itens[n]!.tributacao!.valorCentavos! / 100
                      }
                    />
                    <small>
                      Deixe em branco se desconhecido. Obrigatório para impostos acrescidos; não repita esse valor nos
                      adicionais gerais.
                    </small>
                  </label>
                  <label className="ci-campo">
                    Preço unitário (R$)
                    <input
                      name={`preco-${n}`}
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      defaultValue={p ? p.itens[n]!.precoUnitarioCentavos / 100 : undefined}
                    />
                  </label>
                  <label className="ci-campo">
                    Marca, modelo ou especificação ofertada
                    <input name={`marca-${n}`} required maxLength={120} defaultValue={p?.itens[n]?.marca} />
                  </label>
                </fieldset>
              ))}
              <div className="ci-grid-campos">
                {(
                  [
                    ["frete", "Frete", p?.freteCentavos],
                    ["descarga", "Descarga", p?.descargaCentavos],
                    [
                      "adicionais",
                      "Outros adicionais não inclusos (sem repetir impostos dos itens)",
                      p?.adicionaisCentavos,
                    ],
                    ["desconto", "Desconto", p?.descontoCentavos],
                  ] as const
                ).map(([nome, rotulo, v]) => (
                  <label key={nome} className="ci-campo">
                    {rotulo} (R$)
                    <input
                      name={nome}
                      type="number"
                      min="0"
                      step="0.01"
                      required
                      defaultValue={v === undefined ? undefined : v / 100}
                    />
                  </label>
                ))}
                <label className="ci-campo">
                  Modalidade de frete
                  <select name="tipoFrete" defaultValue={p?.tipoFrete ?? ""} required>
                    <option value="">Selecione</option>
                    <option value="CIF">CIF — fornecedor organiza</option>
                    <option value="FOB">FOB — comprador organiza</option>
                  </select>
                </label>
                <label className="ci-campo">
                  Prazo de entrega em dias corridos após aprovação
                  <input name="prazo" type="number" min="0" max="365" required defaultValue={p?.prazoDias} />
                </label>
                <label className="ci-campo">
                  Validade da proposta
                  <input name="validade" type="date" required defaultValue={p?.validadeAte} />
                </label>
                <label className="ci-campo">
                  Condições de pagamento
                  <input name="pagamento" required minLength={3} maxLength={500} defaultValue={p?.pagamento} />
                </label>
              </div>
              <p>
                Informe zero apenas quando o custo estiver confirmado como gratuito ou incluído. Para FOB, informe o
                transporte acordado; se ainda não houver valor, solicite esclarecimento antes de concluir.
              </p>
              <label className="ci-campo">
                Observações, garantia e restrições
                <textarea name="observacoes" maxLength={3000} defaultValue={p?.observacoes} />
              </label>
              <fieldset>
                <legend>Anexos que compõem esta versão</legend>
                <p>
                  Desmarque documentos substituídos. Eles permanecerão no histórico das versões anteriores. Anexe os
                  novos documentos abaixo antes de enviar.
                </p>
                {painel.anexos.map((a) => (
                  <label key={a.id}>
                    <input type="checkbox" name="anexoIds" value={a.id} defaultChecked />
                    {a.nome}
                  </label>
                ))}
              </fieldset>
              <label>
                <input type="checkbox" name="confirmado" required /> Confirmo os valores, prazos e condições informados.
              </label>
              <br />
              <button type="submit" className="ci-btn-principal">
                {ocupado ? "Aguarde…" : p ? "Enviar revisão da proposta" : "Enviar proposta"}
              </button>
            </fieldset>
          </form>
          <section>
            <h2>Anexos da proposta</h2>
            <p>PDF, JPG ou PNG, até 5 MB por arquivo e 10 arquivos por convite.</p>
            {painel.anexosDisponiveis ? (
              <label className="ci-campo">
                Anexar proposta, especificações ou condições de entrega
                <input
                  type="file"
                  accept="application/pdf,image/png,image/jpeg"
                  disabled={ocupado || painel.anexos.length >= 10}
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) void anexar(f);
                    e.target.value = "";
                  }}
                />
              </label>
            ) : (
              <p>O recebimento seguro de anexos está indisponível. Peça à equipe para habilitá-lo.</p>
            )}
            <ul>
              {painel.anexos.map((a) => (
                <li key={a.id}>
                  {a.nome} — {Math.ceil(a.bytes / 1024)} KB, recebido
                </li>
              ))}
            </ul>
          </section>
          {p && (
            <p>
              Versão {p.versao} recebida · Total:{" "}
              {(p.totalCentavos / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
            </p>
          )}
        </>
      )}
    </main>
  );
}
