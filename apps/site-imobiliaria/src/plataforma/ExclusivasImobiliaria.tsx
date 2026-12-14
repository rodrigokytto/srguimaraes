/**
 * Funções exclusivas da Imobiliária, ligadas ao servidor: imóveis parados com preço sugerido, captação pela
 * demanda, valorização com a Resolve e proposta digital com contraproposta. Sem login ou sem dado, a tela diz
 * isso; nenhuma lista de exemplo.
 */
import { useCallback, useEffect, useState } from "react";
import { chamar } from "./operacao/api";
import "./operacao/operacao.css";
import { ehGuimaraesConstrutora, useSite } from "../lib/marca";

type Aba = "parados" | "captacao" | "valorizacao" | "negociacoes";
type Aviso = { tipo: "erro" | "ok" | "info"; texto: string } | null;
const reais = (v: number | null | undefined) =>
  typeof v === "number"
    ? v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 })
    : "—";
const centavos = (c: number | null | undefined) => (typeof c === "number" ? reais(c / 100) : "—");
const dataBr = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" });

function useAviso() {
  const [aviso, setAviso] = useState<Aviso>(null);
  const caixa = aviso ? <div className={`op-aviso ${aviso.tipo}`}>{aviso.texto}</div> : null;
  return { setAviso, caixa };
}

interface Parado {
  codigo: string;
  titulo: string;
  bairro: string;
  precoAtual: number;
  diasNoMercado: number;
  tempoReferenciaDias: number;
  origemReferencia: "bairro" | "cidade" | "configuracao";
  interesse30d: { pedidos: number; visitas: number; propostas: number };
  precoSugerido: number | null;
  reducaoSugeridaPct: number | null;
  gravidade: "alta" | "media";
  motivos: string[];
  ultimaDecisao: { acao: string; em: string } | null;
}

function Parados() {
  const [dados, setDados] = useState<{
    configuracao: { diasReferencia: number; reducaoMaximaPct: number };
    imoveis: Parado[];
  } | null>(null);
  const { setAviso, caixa } = useAviso();
  const carregar = useCallback(async () => {
    const r = await chamar<{ configuracao: { diasReferencia: number; reducaoMaximaPct: number }; imoveis: Parado[] }>(
      "/api/imobiliaria/imoveis-parados",
    );
    if (r.ok) setDados(r.dados);
    else setAviso({ tipo: "erro", texto: r.erro });
  }, [setAviso]);
  useEffect(() => {
    carregar();
  }, [carregar]);
  const decidir = async (p: Parado, corpo: Record<string, unknown>, ok: string) => {
    const r = await chamar(`/api/imobiliaria/imoveis-parados/${p.codigo}/decisao`, { corpo });
    setAviso(r.ok ? { tipo: "ok", texto: ok } : { tipo: "erro", texto: r.erro });
    if (r.ok) carregar();
  };
  return (
    <section className="op-cartao">
      <h2>Imóveis parados e preço sugerido</h2>
      <div className="op-aviso info">
        Compara os dias no mercado com o tempo em que 75% dos parecidos do bairro venderam. O preço só muda com o aceite
        do proprietário registrado.
      </div>
      {caixa}
      {dados && (
        <p>
          Referência sem histórico: {dados.configuracao.diasReferencia} dias · redução máxima sugerida:{" "}
          {dados.configuracao.reducaoMaximaPct}%
        </p>
      )}
      {dados && dados.imoveis.length === 0 && (
        <div className="op-vazio">Nenhum imóvel passou do tempo de referência.</div>
      )}
      {dados?.imoveis.map((p) => (
        <div key={p.codigo} className="op-cartao">
          <strong>
            {p.codigo} · {p.titulo} · {p.bairro}{" "}
            <span className={`op-selo ${p.gravidade === "alta" ? "ruim" : "alerta"}`}>
              {p.gravidade === "alta" ? "parado há muito" : "acima do tempo"}
            </span>
          </strong>
          <p>
            Preço atual {reais(p.precoAtual)} · {p.diasNoMercado} dias no mercado (referência {p.tempoReferenciaDias}{" "}
            dias,{" "}
            {p.origemReferencia === "bairro"
              ? "vendas no bairro"
              : p.origemReferencia === "cidade"
                ? "vendas na cidade"
                : "configuração"}
            ) · 30 dias: {p.interesse30d.pedidos} pedidos, {p.interesse30d.visitas} visitas, {p.interesse30d.propostas}{" "}
            propostas
          </p>
          <ul>
            {p.motivos.map((m) => (
              <li key={m}>{m}</li>
            ))}
          </ul>
          {p.precoSugerido && (
            <p>
              <strong>Preço sugerido: {reais(p.precoSugerido)}</strong> (−{p.reducaoSugeridaPct}%)
            </p>
          )}
          {p.ultimaDecisao && (
            <p>
              Última decisão: {p.ultimaDecisao.acao.replace(/_/g, " ")} em {dataBr(p.ultimaDecisao.em)}
            </p>
          )}
          <div className="op-acoes">
            <button
              type="button"
              className="op-botao sec"
              onClick={() => {
                const canal = window.prompt(
                  "Por onde a sugestão foi enviada ao proprietário? (whatsapp, email, presencial, telefone)",
                  "whatsapp",
                );
                if (canal) decidir(p, { acao: "enviado_ao_proprietario", canal }, "Envio ao proprietário registrado.");
              }}
            >
              Registrar envio ao proprietário
            </button>
            <button
              type="button"
              className="op-botao"
              onClick={() => {
                const valor = window.prompt(
                  "Novo preço aceito pelo proprietário (R$):",
                  String(p.precoSugerido ?? p.precoAtual),
                );
                if (!valor) return;
                const nome = window.prompt("Nome do proprietário que aceitou:");
                if (!nome) return;
                const referencia = window.prompt(
                  "Como ficou registrado o aceite? (ex.: mensagem de WhatsApp de 21/11, e-mail…)",
                );
                if (!referencia) return;
                decidir(
                  p,
                  {
                    acao: "aplicar_preco",
                    novoPreco: Number(valor.replace(/\./g, "").replace(",", ".")),
                    aceiteProprietario: { nome, forma: "whatsapp", referencia },
                  },
                  "Preço atualizado no anúncio.",
                );
              }}
            >
              Aplicar preço aceito
            </button>
            <button
              type="button"
              className="op-botao sec"
              onClick={() => {
                const motivo = window.prompt("Por que manter como está?");
                if (motivo) decidir(p, { acao: "ignorar", motivo }, "Decisão registrada.");
              }}
            >
              Manter
            </button>
          </div>
        </div>
      ))}
    </section>
  );
}

interface Demanda {
  chave: string;
  frase: string;
  encomendas: number;
  buscas: number;
  oferta: number;
  prioridade: number;
  ultimaEm: string;
  acao: string;
  captacoesRegistradas: number;
}

function Captacao() {
  const [dados, setDados] = useState<{
    demandas: Demanda[];
    captacoes: { frase: string; imovelCodigo: string; em: string }[];
  } | null>(null);
  const { setAviso, caixa } = useAviso();
  const carregar = useCallback(async () => {
    const r = await chamar<{ demandas: Demanda[]; captacoes: { frase: string; imovelCodigo: string; em: string }[] }>(
      "/api/imobiliaria/captacao-demanda",
    );
    if (r.ok) setDados(r.dados);
    else setAviso({ tipo: "erro", texto: r.erro });
  }, [setAviso]);
  useEffect(() => {
    carregar();
  }, [carregar]);
  return (
    <section className="op-cartao">
      <h2>Captação pela demanda (comprador pronto)</h2>
      <div className="op-aviso info">
        Encomendas de clientes (peso 3) e buscas do site sem resultado (peso 1) dos últimos 60 dias, onde o acervo tem
        menos de 3 imóveis. Ao abordar proprietários, respeite a base legal e o pedido de não contato.
      </div>
      {caixa}
      <div className="op-tabela-rolagem">
        <table className="op-tabela">
          <thead>
            <tr>
              <th>Procura</th>
              <th className="op-num">Encomendas</th>
              <th className="op-num">Buscas</th>
              <th className="op-num">No acervo</th>
              <th>O que fazer</th>
              <th />
            </tr>
          </thead>
          <tbody>
            {dados?.demandas.map((d) => (
              <tr key={d.chave}>
                <td>{d.frase}</td>
                <td className="op-num">{d.encomendas}</td>
                <td className="op-num">{d.buscas}</td>
                <td className="op-num">{d.oferta}</td>
                <td>
                  {d.acao}
                  {d.captacoesRegistradas > 0 && (
                    <span className="op-selo bom"> {d.captacoesRegistradas} captado(s)</span>
                  )}
                </td>
                <td>
                  <button
                    type="button"
                    className="op-botao sec"
                    onClick={async () => {
                      const codigo = window.prompt("Código do imóvel captado para esta procura:");
                      if (!codigo) return;
                      const r = await chamar("/api/imobiliaria/captacao-demanda/registrar", {
                        corpo: { chave: d.chave, frase: d.frase, imovelCodigo: codigo.trim().toUpperCase() },
                      });
                      setAviso(r.ok ? { tipo: "ok", texto: "Captação registrada." } : { tipo: "erro", texto: r.erro });
                      if (r.ok) carregar();
                    }}
                  >
                    Registrar captação
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        {dados && dados.demandas.length === 0 && <div className="op-vazio">Nenhuma procura sem oferta no período.</div>}
      </div>
      {dados && dados.captacoes.length > 0 && (
        <>
          <h2>Captações feitas pela demanda</h2>
          <ul>
            {dados.captacoes.map((c) => (
              <li key={`${c.imovelCodigo}-${c.em}`}>
                {c.imovelCodigo} · {c.frase} · {dataBr(c.em)}
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

interface ItemCatalogo {
  codigo: string;
  nome: string;
  categoria: string;
  precoCentavos: number | null;
}
interface Orcamento {
  itens: { codigo: string; nome: string; quantidade: number; totalCentavos: number | null }[];
  analise: {
    custoCentavos: number;
    precoAtual: number | null;
    tetoPeloBairro: number | null;
    espacoAteOTeto: number | null;
    mercado: { amostra: number; diferencaPct: number } | null;
    leitura: string;
  };
}

function Valorizacao() {
  const [catalogo, setCatalogo] = useState<ItemCatalogo[]>([]);
  const [codigo, setCodigo] = useState("");
  const [qtd, setQtd] = useState<Record<string, number>>({});
  const [orc, setOrc] = useState<Orcamento | null>(null);
  const [contato, setContato] = useState({ nome: "", telefone: "", endereco: "", autorizado: false });
  const { setAviso, caixa } = useAviso();
  useEffect(() => {
    chamar<{ itens: ItemCatalogo[] }>("/api/imobiliaria/valorizacao/catalogo").then((r) =>
      r.ok ? setCatalogo(r.dados.itens) : setAviso({ tipo: "erro", texto: r.erro }),
    );
  }, [setAviso]);
  const itens = Object.entries(qtd)
    .filter(([, q]) => q > 0)
    .map(([c, quantidade]) => ({ codigo: c, quantidade }));
  return (
    <section className="op-cartao">
      <h2>Valorize antes de anunciar (com a Resolve)</h2>
      <div className="op-aviso info">
        Orçamento pelo catálogo da Resolve e o espaço de preço até a mediana do m² dos parecidos no bairro. Não é
        promessa de valorização.
      </div>
      {caixa}
      <div className="op-form">
        <label>
          Código do imóvel
          <input value={codigo} onChange={(e) => setCodigo(e.target.value.toUpperCase())} placeholder="CA1234" />
        </label>
      </div>
      <div className="op-tabela-rolagem">
        <table className="op-tabela">
          <thead>
            <tr>
              <th>Serviço da Resolve</th>
              <th>Categoria</th>
              <th className="op-num">Preço</th>
              <th className="op-num">Qtd.</th>
            </tr>
          </thead>
          <tbody>
            {catalogo.map((c) => (
              <tr key={c.codigo}>
                <td>{c.nome}</td>
                <td>{c.categoria}</td>
                <td className="op-num">{c.precoCentavos === null ? "a orçar" : centavos(c.precoCentavos)}</td>
                <td className="op-num">
                  <input
                    type="number"
                    min={0}
                    style={{ width: 70 }}
                    value={qtd[c.codigo] ?? 0}
                    onChange={(e) => setQtd({ ...qtd, [c.codigo]: Number(e.target.value) })}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="op-acoes">
        <button
          type="button"
          className="op-botao"
          disabled={!codigo || !itens.length}
          onClick={async () => {
            const r = await chamar<Orcamento>("/api/imobiliaria/valorizacao/orcar", {
              corpo: { imovelCodigo: codigo, itens },
            });
            if (r.ok) setOrc(r.dados);
            else setAviso({ tipo: "erro", texto: r.erro });
          }}
        >
          Calcular
        </button>
      </div>
      {orc && (
        <>
          <div className="op-grade">
            <div className="op-indicador">
              <strong>{centavos(orc.analise.custoCentavos)}</strong>
              <span>custo das melhorias</span>
            </div>
            <div className="op-indicador">
              <strong>{reais(orc.analise.precoAtual)}</strong>
              <span>preço atual</span>
            </div>
            <div className="op-indicador">
              <strong>{reais(orc.analise.tetoPeloBairro)}</strong>
              <span>
                mediana do bairro para a área{orc.analise.mercado ? ` (${orc.analise.mercado.amostra} parecidos)` : ""}
              </span>
            </div>
            <div className="op-indicador">
              <strong>{reais(orc.analise.espacoAteOTeto)}</strong>
              <span>espaço até a mediana</span>
            </div>
          </div>
          <p>{orc.analise.leitura}</p>
          <div className="op-form">
            <label>
              Contato do proprietário
              <input value={contato.nome} onChange={(e) => setContato({ ...contato, nome: e.target.value })} />
            </label>
            <label>
              Telefone com DDD
              <input value={contato.telefone} onChange={(e) => setContato({ ...contato, telefone: e.target.value })} />
            </label>
            <label className="op-inteiro">
              Endereço do imóvel
              <input value={contato.endereco} onChange={(e) => setContato({ ...contato, endereco: e.target.value })} />
            </label>
            <label className="op-inteiro">
              <span>
                <input
                  type="checkbox"
                  checked={contato.autorizado}
                  onChange={(e) => setContato({ ...contato, autorizado: e.target.checked })}
                />{" "}
                O proprietário autorizou a ordem e o contato da Resolve
              </span>
            </label>
          </div>
          <div className="op-acoes">
            <button
              type="button"
              className="op-botao"
              disabled={!contato.autorizado}
              onClick={async () => {
                const r = await chamar<{ valorizacao: { protocoloResolve: string } }>(
                  "/api/imobiliaria/valorizacao/abrir-ordem",
                  {
                    corpo: {
                      imovelCodigo: codigo,
                      itens,
                      contato: { nome: contato.nome, telefone: contato.telefone },
                      endereco: contato.endereco,
                      autorizacaoProprietario: true,
                    },
                  },
                );
                setAviso(
                  r.ok
                    ? { tipo: "ok", texto: `Ordem ${r.dados.valorizacao.protocoloResolve} aberta na Resolve.` }
                    : { tipo: "erro", texto: r.erro },
                );
              }}
            >
              Abrir ordem na Resolve
            </button>
          </div>
        </>
      )}
    </section>
  );
}

interface NegociacaoResumo {
  id: string;
  imovelCodigo: string;
  imovelTitulo: string;
  status: string;
  versoes: { numero: number; lado: string; valor: number; em: string }[];
  aceite: { versao: number; em: string; hashSha256: string } | null;
  /** Cobrança do sinal no provedor (Asaas); a confirmação chega pelo webhook. */
  sinal?: {
    valorReais: number;
    status: "pendente" | "confirmado" | "cancelado";
    provedor: "asaas";
    cobrancaId: string;
    faturaUrl: string;
    vencimento: string;
    ambiente: "homologacao" | "producao";
    confirmadoEm?: string | null;
  } | null;
  sinalPrevistoReais?: number | null;
  atualizadaEm: string;
}

function Negociacoes() {
  const [lista, setLista] = useState<NegociacaoResumo[] | null>(null);
  const [novo, setNovo] = useState({ leadId: "", nome: "", valor: "", condicoes: "", sinalValor: "" });
  const [links, setLinks] = useState<{ comprador: string; proprietario: string } | null>(null);
  const [cobrando, setCobrando] = useState<{ id: string; nome: string; cpfCnpj: string; valor: string } | null>(null);
  const { setAviso, caixa } = useAviso();
  const carregar = useCallback(async () => {
    const r = await chamar<{ negociacoes: NegociacaoResumo[] }>("/api/imobiliaria/negociacoes");
    if (r.ok) setLista(r.dados.negociacoes);
    else setAviso({ tipo: "erro", texto: r.erro });
  }, [setAviso]);
  useEffect(() => {
    carregar();
  }, [carregar]);
  return (
    <section className="op-cartao">
      <h2>Proposta digital com contraproposta</h2>
      <div className="op-aviso info">
        Cada parte recebe o próprio link (o servidor guarda só o hash). Comprador e proprietário alternam versões e o
        aceite fica com assinatura eletrônica simples (Lei 14.063/2020). O sinal (arras) é cobrado pelo Asaas depois do
        aceite; a confirmação chega pelo webhook do provedor e lança a receita no Razão do ERP (não há baixa manual).
      </div>
      {caixa}
      <div className="op-form">
        <label>
          ID do lead com a proposta
          <input value={novo.leadId} onChange={(e) => setNovo({ ...novo, leadId: e.target.value.trim() })} />
        </label>
        <label>
          Nome do comprador (assina a 1ª versão)
          <input value={novo.nome} onChange={(e) => setNovo({ ...novo, nome: e.target.value })} />
        </label>
        <label>
          Valor (vazio = valor do lead)
          <input value={novo.valor} onChange={(e) => setNovo({ ...novo, valor: e.target.value })} />
        </label>
        <label>
          Valor do sinal combinado (R$, opcional)
          <input
            value={novo.sinalValor}
            placeholder="Ex.: 25.000"
            onChange={(e) => setNovo({ ...novo, sinalValor: e.target.value })}
          />
        </label>
        <label className="op-inteiro">
          Condições
          <textarea value={novo.condicoes} onChange={(e) => setNovo({ ...novo, condicoes: e.target.value })} />
        </label>
      </div>
      <div className="op-acoes">
        <button
          type="button"
          className="op-botao"
          disabled={!novo.leadId || novo.nome.trim().length < 3}
          onClick={async () => {
            const r = await chamar<{ links: { comprador: string; proprietario: string } }>(
              "/api/imobiliaria/negociacoes",
              {
                corpo: {
                  leadId: novo.leadId,
                  nomeComprador: novo.nome,
                  condicoes: novo.condicoes,
                  ...(novo.valor ? { valor: Number(novo.valor.replace(/\./g, "").replace(",", ".")) } : {}),
                  ...(novo.sinalValor
                    ? { sinalValor: Number(novo.sinalValor.replace(/\./g, "").replace(",", ".")) }
                    : {}),
                },
              },
            );
            if (r.ok) {
              setLinks(r.dados.links);
              setAviso({ tipo: "ok", texto: "Negociação criada. Copie os links agora: eles não aparecem de novo." });
              carregar();
            } else setAviso({ tipo: "erro", texto: r.erro });
          }}
        >
          Criar negociação
        </button>
      </div>
      {links && (
        <div className="op-aviso ok">
          Link do comprador: <code>{links.comprador}</code>
          <br />
          Link do proprietário: <code>{links.proprietario}</code>
        </div>
      )}
      <table className="op-tabela">
        <thead>
          <tr>
            <th>Imóvel</th>
            <th>Situação</th>
            <th className="op-num">Última versão</th>
            <th>Sinal (Asaas)</th>
            <th>Atualizada</th>
            <th>Ações</th>
          </tr>
        </thead>
        <tbody>
          {lista?.map((n) => (
            <tr key={n.id}>
              <td>
                {n.imovelCodigo} · {n.imovelTitulo}
              </td>
              <td>
                {n.status.replace(/_/g, " ")}
                {n.aceite && <small> · hash {n.aceite.hashSha256.slice(0, 12)}…</small>}
              </td>
              <td className="op-num">
                {reais(n.versoes.at(-1)?.valor)} ({n.versoes.at(-1)?.lado})
              </td>
              <td>
                {n.sinal ? (
                  <div>
                    <span
                      className={`op-selo ${
                        n.sinal.status === "confirmado" ? "bom" : n.sinal.status === "pendente" ? "alerta" : "ruim"
                      }`}
                    >
                      {n.sinal.status === "confirmado"
                        ? "Confirmado pelo provedor"
                        : n.sinal.status === "pendente"
                          ? "Aguardando pagamento"
                          : "Cancelado"}{" "}
                      {reais(n.sinal.valorReais)}
                    </span>
                    <small style={{ display: "block", fontSize: 11, color: "#475569", marginTop: 2 }}>
                      Asaas {n.sinal.cobrancaId}
                      {n.sinal.ambiente === "homologacao" ? " (homologação)" : ""} · vence{" "}
                      {n.sinal.vencimento.split("-").reverse().join("/")}
                      {n.sinal.faturaUrl && (
                        <>
                          {" "}
                          ·{" "}
                          <a href={n.sinal.faturaUrl} target="_blank" rel="noreferrer">
                            fatura
                          </a>
                        </>
                      )}
                    </small>
                  </div>
                ) : (
                  <span className="op-vazio">
                    {n.sinalPrevistoReais ? `previsto ${reais(n.sinalPrevistoReais)}` : "—"}
                  </span>
                )}
              </td>
              <td>{dataBr(n.atualizadaEm)}</td>
              <td>
                {n.status === "aceita" && (!n.sinal || n.sinal.status === "cancelado") ? (
                  <button
                    type="button"
                    className="op-botao sec"
                    style={{ fontSize: 11, padding: "3px 8px" }}
                    onClick={() =>
                      setCobrando({
                        id: n.id,
                        nome: "",
                        cpfCnpj: "",
                        valor: n.sinalPrevistoReais ? String(n.sinalPrevistoReais) : "",
                      })
                    }
                  >
                    Cobrar sinal no Asaas
                  </button>
                ) : n.sinal?.status === "pendente" ? (
                  <small>A baixa vem do webhook do Asaas.</small>
                ) : n.sinal?.status === "confirmado" ? (
                  <small style={{ color: "#166534", fontWeight: 600 }}>Receita lançada no Razão</small>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {lista && lista.length === 0 && <div className="op-vazio">Nenhuma negociação.</div>}
      {cobrando && (
        <div className="op-cartao">
          <h2>Cobrança do sinal no Asaas</h2>
          <div className="op-form">
            <label>
              Nome de quem paga
              <input value={cobrando.nome} onChange={(e) => setCobrando({ ...cobrando, nome: e.target.value })} />
            </label>
            <label>
              CPF ou CNPJ de quem paga (vai só ao Asaas)
              <input
                autoComplete="off"
                value={cobrando.cpfCnpj}
                onChange={(e) => setCobrando({ ...cobrando, cpfCnpj: e.target.value })}
              />
            </label>
            <label>
              Valor do sinal (R$)
              <input value={cobrando.valor} onChange={(e) => setCobrando({ ...cobrando, valor: e.target.value })} />
            </label>
          </div>
          <div className="op-acoes">
            <button
              type="button"
              className="op-botao"
              disabled={cobrando.nome.trim().length < 3 || !cobrando.cpfCnpj}
              onClick={async () => {
                const valor = Number(cobrando.valor.replace(/\./g, "").replace(",", "."));
                const r = await chamar(`/api/imobiliaria/negociacoes/${cobrando.id}/gerar-sinal`, {
                  corpo: {
                    nomePagador: cobrando.nome.trim(),
                    cpfCnpjPagador: cobrando.cpfCnpj,
                    ...(valor > 0 ? { valorReais: valor } : {}),
                  },
                });
                if (r.ok) {
                  setCobrando(null);
                  setAviso({ tipo: "ok", texto: "Cobrança do sinal emitida no Asaas." });
                  carregar();
                } else setAviso({ tipo: "erro", texto: r.erro });
              }}
            >
              Emitir cobrança
            </button>
            <button type="button" className="op-botao sec" onClick={() => setCobrando(null)}>
              Cancelar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}

const ABAS: { id: Aba; rotulo: string }[] = [
  { id: "parados", rotulo: "Imóveis parados" },
  { id: "captacao", rotulo: "Captação pela demanda" },
  { id: "valorizacao", rotulo: "Valorizar com a Resolve" },
  { id: "negociacoes", rotulo: "Proposta digital" },
];

export default function ExclusivasImobiliaria() {
  const [aba, setAba] = useState<Aba>("parados");
  const site = useSite();
  // Valorização usa o catálogo de serviços da Resolve, que não faz parte da operação da Guimarães.
  const ehGuimaraes = ehGuimaraesConstrutora(site);
  const abas = ehGuimaraes ? ABAS.filter((a) => a.id !== "valorizacao") : ABAS;
  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Inteligência comercial</h1>
          <p>Decisões de preço, captação e negociação com dados do acervo e do site.</p>
        </div>
      </div>
      <div className="op-acoes">
        {abas.map((a) => (
          <button
            key={a.id}
            type="button"
            className={`op-botao ${aba === a.id ? "" : "sec"}`}
            onClick={() => setAba(a.id)}
          >
            {a.rotulo}
          </button>
        ))}
      </div>
      {aba === "parados" && <Parados />}
      {aba === "captacao" && <Captacao />}
      {aba === "valorizacao" && !ehGuimaraes && <Valorizacao />}
      {aba === "negociacoes" && <Negociacoes />}
    </div>
  );
}
