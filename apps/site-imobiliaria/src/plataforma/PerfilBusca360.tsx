import { CheckCircle2, ExternalLink, Home, Pencil, Trash2 } from "lucide-react";
import { type FormEvent, useState } from "react";
import { api, mensagemErro } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { Carregando, Erro } from "./comum";

type Dados = Awaited<ReturnType<typeof api.pessoas.clientes.perfilBusca.obter.query>>;
type Criterios = Parameters<typeof api.pessoas.clientes.perfilBusca.salvar.mutate>[0]["criterios"];

const TIPOS: Record<string, string> = {
  casa: "Casa",
  casa_condominio: "Casa em condomínio",
  sobrado: "Sobrado",
  apartamento: "Apartamento",
  kitnet: "Kitnet",
  terreno: "Terreno",
  chacara: "Chácara",
  sitio: "Sítio",
  fazenda: "Fazenda",
  sala_comercial: "Sala comercial",
  barracao: "Barracão",
  predio_comercial: "Prédio comercial",
  outro: "Outro",
};
const PAGAMENTOS: Record<string, string> = {
  a_vista: "À vista",
  financiamento: "Financiamento",
  fgts: "FGTS",
  consorcio: "Consórcio",
  permuta: "Permuta",
  mcmv: "Minha Casa Minha Vida",
};
const PRAZOS: Record<string, string> = {
  ate_3_meses: "Até 3 meses",
  ate_6_meses: "Até 6 meses",
  ate_12_meses: "Até 12 meses",
  sem_pressa: "Sem pressa",
};
const reais = (v: number | null | undefined) =>
  v == null ? "—" : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
/** Número digitado em pt-BR ("1.500,00", "R$ 450 mil" não): centavos caem; texto sem dígito vira vazio. */
const numeroOuNada = (v: string) => {
  const inteiro = v.split(",")[0]!.replace(/\D/g, "");
  return inteiro === "" ? undefined : Number(inteiro);
};
const lista = (v: string) =>
  v
    .split(",")
    .map((x) => x.trim())
    .filter(Boolean);

function Resumo({ c }: { c: Criterios }) {
  const itens = [
    c.finalidade === "aluguel" ? "Alugar" : "Comprar",
    c.tipos?.length ? c.tipos.map((t) => TIPOS[t] ?? t).join(", ") : null,
    c.cidade ?? null,
    c.bairros?.length ? `Bairros: ${c.bairros.join(", ")}` : null,
    c.precoMax !== undefined ? `${c.precoMin ? `${reais(c.precoMin)} a ` : "Até "}${reais(c.precoMax)}` : null,
    c.quartosMin !== undefined ? `${c.quartosMin}+ quartos` : null,
    c.suitesMin ? `${c.suitesMin}+ suítes` : null,
    c.vagasMin ? `${c.vagasMin}+ vagas` : null,
    c.areaMin ? `${c.areaMin}+ m²` : null,
    c.caracteristicas?.length ? `Não pode faltar: ${c.caracteristicas.join(", ")}` : null,
    c.pagamento?.length ? `Pagamento: ${c.pagamento.map((p) => PAGAMENTOS[p] ?? p).join(", ")}` : null,
    c.prazo ? `Prazo: ${PRAZOS[c.prazo]}` : null,
  ].filter(Boolean);
  return (
    <ul className="pb360-resumo">
      {itens.map((i) => (
        <li key={i}>{i}</li>
      ))}
      {c.observacao && <li className="pb360-obs">“{c.observacao}”</li>}
    </ul>
  );
}

function Formulario(props: {
  dados: Dados;
  pessoaId: string;
  aoSalvar: () => void;
  aoCancelar?: (() => void) | undefined;
}) {
  const c = props.dados.atual?.criterios;
  const [finalidade, setFinalidade] = useState<"venda" | "aluguel">(c?.finalidade ?? "venda");
  const [tipos, setTipos] = useState<string[]>(c?.tipos ?? []);
  const [pagamento, setPagamento] = useState<string[]>(c?.pagamento ?? []);
  const [empresaId, setEmpresaId] = useState(props.dados.atual?.empresaId ?? props.dados.empresas[0]?.empresaId ?? "");
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  const alternar = (l: string[], v: string) => (l.includes(v) ? l.filter((x) => x !== v) : [...l, v]);

  async function salvar(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    const campo = (n: string) => String(f.get(n) ?? "");
    setOcupado(true);
    setErro("");
    try {
      await api.pessoas.clientes.perfilBusca.salvar.mutate({
        pessoaId: props.pessoaId,
        empresaId: props.dados.empresas.length > 1 ? empresaId : undefined,
        criterios: {
          finalidade,
          tipos: tipos as Criterios["tipos"],
          cidade: campo("cidade").trim() || undefined,
          bairros: lista(campo("bairros")).slice(0, 3),
          precoMin: numeroOuNada(campo("precoMin")),
          precoMax: numeroOuNada(campo("precoMax")),
          quartosMin: numeroOuNada(campo("quartosMin")),
          suitesMin: numeroOuNada(campo("suitesMin")),
          vagasMin: numeroOuNada(campo("vagasMin")),
          areaMin: numeroOuNada(campo("areaMin")),
          caracteristicas: lista(campo("caracteristicas")).slice(0, 10),
          pagamento: pagamento as Criterios["pagamento"],
          prazo: (campo("prazo") || undefined) as Criterios["prazo"],
          observacao: campo("observacao").trim() || undefined,
        },
      });
      props.aoSalvar();
    } catch (er) {
      setErro(mensagemErro(er));
    } finally {
      setOcupado(false);
    }
  }

  return (
    <form className="pb360-form" onSubmit={salvar}>
      <p className="grupo-ajuda">
        Registre só o que o cliente disse. Renda, documento e contato não entram aqui; dado sensível é recusado.
      </p>
      {props.dados.empresas.length > 1 && (
        <label>
          Empresa do atendimento
          <select value={empresaId} onChange={(e) => setEmpresaId(e.target.value)}>
            {props.dados.empresas.map((e) => (
              <option key={e.empresaId} value={e.empresaId}>
                {e.nome}
              </option>
            ))}
          </select>
        </label>
      )}
      <fieldset>
        <legend>O cliente quer</legend>
        {(["venda", "aluguel"] as const).map((v) => (
          <label key={v} className="c360-marcar">
            <input type="radio" name="finalidade" checked={finalidade === v} onChange={() => setFinalidade(v)} />{" "}
            {v === "venda" ? "Comprar" : "Alugar"}
          </label>
        ))}
      </fieldset>
      <fieldset>
        <legend>Tipo de imóvel</legend>
        <div className="pb360-opcoes">
          {Object.entries(TIPOS).map(([v, r]) => (
            <label key={v} className="c360-marcar">
              <input type="checkbox" checked={tipos.includes(v)} onChange={() => setTipos(alternar(tipos, v))} /> {r}
            </label>
          ))}
        </div>
      </fieldset>
      <div className="pb360-grade">
        <label>
          Cidade
          <input name="cidade" defaultValue={c?.cidade ?? ""} maxLength={80} />
        </label>
        <label>
          Bairros (até 3, separados por vírgula)
          <input name="bairros" defaultValue={c?.bairros?.join(", ") ?? ""} maxLength={250} />
        </label>
        <label>
          Valor mínimo (R$)
          <input name="precoMin" inputMode="numeric" defaultValue={c?.precoMin ?? ""} />
        </label>
        <label>
          Valor máximo (R$)
          <input name="precoMax" inputMode="numeric" defaultValue={c?.precoMax ?? ""} />
        </label>
        <label>
          Quartos (mínimo)
          <input name="quartosMin" inputMode="numeric" defaultValue={c?.quartosMin ?? ""} />
        </label>
        <label>
          Suítes (mínimo)
          <input name="suitesMin" inputMode="numeric" defaultValue={c?.suitesMin ?? ""} />
        </label>
        <label>
          Vagas (mínimo)
          <input name="vagasMin" inputMode="numeric" defaultValue={c?.vagasMin ?? ""} />
        </label>
        <label>
          Área mínima (m²)
          <input name="areaMin" inputMode="numeric" defaultValue={c?.areaMin ?? ""} />
        </label>
        <label>
          Prazo
          <select name="prazo" defaultValue={c?.prazo ?? ""}>
            <option value="">Não informou</option>
            {Object.entries(PRAZOS).map(([v, r]) => (
              <option key={v} value={v}>
                {r}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label>
        Não pode faltar (separado por vírgula)
        <input name="caracteristicas" defaultValue={c?.caracteristicas?.join(", ") ?? ""} maxLength={400} />
      </label>
      <fieldset>
        <legend>Como pretende pagar</legend>
        <div className="pb360-opcoes">
          {Object.entries(PAGAMENTOS).map(([v, r]) => (
            <label key={v} className="c360-marcar">
              <input
                type="checkbox"
                checked={pagamento.includes(v)}
                onChange={() => setPagamento(alternar(pagamento, v))}
              />{" "}
              {r}
            </label>
          ))}
        </div>
      </fieldset>
      <label>
        Motivo da mudança ou observação do cliente
        <textarea name="observacao" rows={2} maxLength={280} defaultValue={c?.observacao ?? ""} />
      </label>
      {erro && (
        <p role="alert" className="grupo-erro">
          {erro}
        </p>
      )}
      <div className="c360-completar-acoes">
        <button type="submit" className="plat-botao" disabled={ocupado}>
          {ocupado ? "Salvando…" : "Salvar perfil de busca"}
        </button>
        {props.aoCancelar && (
          <button type="button" className="plat-botao sec" onClick={props.aoCancelar}>
            Cancelar
          </button>
        )}
      </div>
    </form>
  );
}

/** Aba "Perfil de busca": o que o cliente procura, completude, imóveis compatíveis do acervo e versões. */
export default function PerfilBusca360({ pessoaId, podeGravar }: { pessoaId: string; podeGravar: boolean }) {
  const r = useCarregar(() => api.pessoas.clientes.perfilBusca.obter.query({ pessoaId }), [pessoaId]);
  const [editando, setEditando] = useState(false);
  const [confirmarApagar, setConfirmarApagar] = useState(false);
  const [aviso, setAviso] = useState<{ texto: string; erro: boolean } | null>(null);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Abrindo o perfil de busca…" />;
  const d = r.dados;
  const recarregar = () => {
    setEditando(false);
    r.recarregar();
  };
  async function apagar() {
    try {
      const x = await api.pessoas.clientes.perfilBusca.apagar.mutate({ pessoaId, confirmado: true });
      setAviso({ texto: `${x.apagados} versão(ões) apagada(s) a pedido do titular.`, erro: false });
      setConfirmarApagar(false);
      r.recarregar();
    } catch (e) {
      setAviso({ texto: mensagemErro(e), erro: true });
    }
  }
  if (d.anonimizada) return <p className="c360-vazio">Titular anonimizado: sem perfil de busca.</p>;

  return (
    <div className="pb360">
      <section className="grupo-cartao" aria-labelledby="pb360-titulo">
        <div className="grupo-topo">
          <h3 id="pb360-titulo">
            <Home size={16} aria-hidden="true" /> O que o cliente procura
          </h3>
          {d.atual && !editando && podeGravar && (
            <button type="button" className="plat-botao sec peq" onClick={() => setEditando(true)}>
              <Pencil size={14} aria-hidden="true" /> Atualizar
            </button>
          )}
        </div>
        <div className="pb360-completude">
          <span>Perfil {d.completude.percentual}% completo</span>
          <span className="c360p-barra" aria-hidden="true">
            <span style={{ width: `${d.completude.percentual}%` }} />
          </span>
        </div>
        {d.completude.perguntas.length > 0 && (
          <div className="pb360-perguntas">
            <strong>Pergunte no próximo contato:</strong>
            <ol>
              {d.completude.perguntas.map((p) => (
                <li key={p}>{p}</li>
              ))}
            </ol>
          </div>
        )}
        {d.atual && !editando && (
          <>
            <Resumo c={d.atual.criterios} />
            <p className="grupo-ajuda">
              Atualizado em {new Date(d.atual.criadoEm).toLocaleDateString("pt-BR")} · {d.totalVersoes} versão(ões) ·
              quem gravou fica no histórico de acessos
            </p>
          </>
        )}
        {(editando || (!d.atual && podeGravar)) && (
          <Formulario
            dados={d}
            pessoaId={pessoaId}
            aoSalvar={recarregar}
            aoCancelar={d.atual ? () => setEditando(false) : undefined}
          />
        )}
        {!d.atual && !podeGravar && <p className="c360-vazio">Ainda sem perfil de busca registrado.</p>}
        {d.totalVersoes > 0 && podeGravar && (
          <div className="c360-completar-acoes">
            {!confirmarApagar ? (
              <button type="button" className="plat-botao sec peq" onClick={() => setConfirmarApagar(true)}>
                <Trash2 size={14} aria-hidden="true" /> Apagar a pedido do titular
              </button>
            ) : (
              <>
                <span>Apagar todas as {d.totalVersoes} versões? Não dá para desfazer.</span>
                <button type="button" className="plat-botao peq" onClick={apagar}>
                  Confirmar
                </button>
                <button type="button" className="plat-botao sec peq" onClick={() => setConfirmarApagar(false)}>
                  Cancelar
                </button>
              </>
            )}
          </div>
        )}
        {aviso &&
          (aviso.erro ? (
            <p role="alert" className="grupo-erro">
              {aviso.texto}
            </p>
          ) : (
            <p role="status" className="c360-ok">
              {aviso.texto}
            </p>
          ))}
      </section>

      {d.atual && (
        <section className="grupo-cartao" aria-labelledby="pb360-compativeis">
          <h3 id="pb360-compativeis">
            <CheckCircle2 size={16} aria-hidden="true" /> Imóveis compatíveis do acervo
          </h3>
          {!d.acervoDisponivel ? (
            <p className="c360-vazio">O acervo da imobiliária não está disponível agora.</p>
          ) : d.compativeis.length === 0 ? (
            <p className="c360-vazio">
              Nenhum imóvel publicado com aderência de 50 ou mais. Quando entrar um, ele aparece aqui e no painel.
            </p>
          ) : (
            <ul className="pb360-imoveis">
              {d.compativeis.map((i) => (
                <li key={i.imovelId}>
                  {i.foto ? (
                    <img src={i.foto} alt="" loading="lazy" />
                  ) : (
                    <span className="pb360-semfoto" aria-hidden="true" />
                  )}
                  <div>
                    <a href={i.url} target="_blank" rel="noreferrer">
                      {i.codigo} · {i.titulo} <ExternalLink size={12} aria-hidden="true" />
                    </a>
                    <span className="grupo-ajuda">
                      {i.tipo} · {i.bairro} · {reais(i.preco)}
                      {i.area ? ` · ${i.area} m²` : ""}
                    </span>
                    <ul className="pb360-motivos">
                      {i.atende.map((m) => (
                        <li key={m} className="ok">
                          {m}
                        </li>
                      ))}
                      {i.atencao.map((m) => (
                        <li key={m} className="atencao">
                          {m}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <span className="c360p-score" title="Aderência ao perfil (0 a 100)">
                    {i.pontos}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </div>
  );
}
