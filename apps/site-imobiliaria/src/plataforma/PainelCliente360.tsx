import { AlertTriangle, ArrowRight, GitMerge, Home, Sparkles, TrendingDown, UserPlus, Users } from "lucide-react";
import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { BASE, Chip, EMPRESA, FAIXA } from "./cliente360-comum";
import { Carregando, Erro } from "./comum";

type Painel = Awaited<ReturnType<typeof api.pessoas.clientes.painel.query>>;
type Oportunidade = Painel["oportunidades"]["compraLocacao"][number];

const numero = (n: number) => n.toLocaleString("pt-BR");

function Indicador(props: { rotulo: string; valor: string; detalhe?: ReactNode; para?: string; alerta?: boolean }) {
  const corpo = (
    <>
      <span className="c360p-rotulo">{props.rotulo}</span>
      <strong className="c360p-valor">{props.valor}</strong>
      {props.detalhe && <span className="c360p-detalhe">{props.detalhe}</span>}
    </>
  );
  const classe = `c360p-indicador${props.alerta ? " alerta" : ""}`;
  return props.para ? (
    <Link className={classe} to={props.para}>
      {corpo}
    </Link>
  ) : (
    <div className={classe}>{corpo}</div>
  );
}

function Oportunidades(props: {
  titulo: string;
  icone: ReactNode;
  explicacao: string;
  itens: Oportunidade[];
  verTodos: string;
}) {
  return (
    <section className="grupo-cartao c360p-oportunidades" aria-label={props.titulo}>
      <h3>
        {props.icone} {props.titulo}
      </h3>
      <p className="grupo-ajuda">{props.explicacao}</p>
      {props.itens.length === 0 ? (
        <p className="c360-vazio">Nenhum cliente com este score ainda. Os scores são recalculados todas as noites.</p>
      ) : (
        <ol className="c360p-lista">
          {props.itens.map((o) => (
            <li key={o.pessoaId}>
              <Link to={`${BASE}/${o.pessoaId}?aba=scores`}>{o.nome}</Link>
              <span className="grupo-ajuda">{o.cidade ?? "Cidade não informada"}</span>
              <span className="c360p-score" title={FAIXA[o.faixa] ?? o.faixa}>
                {o.valor}
              </span>
            </li>
          ))}
        </ol>
      )}
      <Link className="c360p-ver" to={props.verTodos}>
        Ver todos na lista <ArrowRight size={14} aria-hidden="true" />
      </Link>
    </section>
  );
}

/** Imóvel publicado nos últimos 15 dias × perfis de busca: o corretor liga para quem procura isso. */
function ImoveisNovos() {
  const r = useCarregar(() => api.pessoas.clientes.imoveisNovosCompativeis.query(), []);
  if (r.erro || !r.dados?.disponivel) return null;
  return (
    <section className="grupo-cartao" aria-labelledby="c360p-novos">
      <h3 id="c360p-novos">
        <Home size={16} aria-hidden="true" /> Imóveis novos com clientes compatíveis
      </h3>
      <p className="grupo-ajuda">
        Publicados nos últimos 15 dias, cruzados com o perfil de busca dos clientes (aderência 70 ou mais). Antes de
        oferecer, confira o consentimento e o limite de contato do grupo no perfil.
      </p>
      {r.dados.itens.length === 0 ? (
        <p className="c360-vazio">
          Nenhum cruzamento agora. Quanto mais perfis de busca preenchidos, mais cruzamentos aparecem aqui.
        </p>
      ) : (
        <ul className="c360p-novos">
          {r.dados.itens.map((x) => (
            <li key={x.imovel.imovelId}>
              <a href={x.imovel.url} target="_blank" rel="noreferrer">
                {x.imovel.codigo} · {x.imovel.titulo}
              </a>
              <span className="grupo-ajuda">
                {x.imovel.bairro} ·{" "}
                {x.imovel.preco == null
                  ? "sem preço"
                  : x.imovel.preco.toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                      maximumFractionDigits: 0,
                    })}
              </span>
              <ul className="c360-chips">
                {x.clientes.map((c) => (
                  <li key={c.pessoaId}>
                    <Link className="c360-chip-filtro" to={`${BASE}/${c.pessoaId}?aba=busca`}>
                      {c.nome} · {c.pontos}
                    </Link>
                  </li>
                ))}
                {x.totalClientes > x.clientes.length && (
                  <li className="grupo-ajuda">e mais {x.totalClientes - x.clientes.length}</li>
                )}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Painel de entrada do Cliente 360: indicadores, fila de revisão e onde agir hoje. */
export default function PainelCliente360({ acoes }: { acoes?: ReactNode }) {
  const r = useCarregar(() => api.pessoas.clientes.painel.query(), []);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Montando o painel…" />;
  const p = r.dados;
  const maiorEmpresa = Math.max(1, ...p.porEmpresa.map((e) => e.pessoas));
  const totalFaixas = p.faixasRfm.reduce((s, f) => s + f.pessoas, 0);
  return (
    <div className="c360p">
      <section className="grupo-cartao" aria-labelledby="c360p-titulo">
        <div className="grupo-topo">
          <h2 id="c360p-titulo">Painel do Cliente 360</h2>
          <p className="grupo-ajuda">
            Atualizado em {new Date(p.calculadoEm).toLocaleString("pt-BR", { dateStyle: "short", timeStyle: "short" })}
          </p>
        </div>
        <div className="c360p-indicadores">
          <Indicador
            rotulo="Clientes no grupo"
            valor={numero(p.pessoas)}
            detalhe={`${numero(p.cadastros)} cadastros de ${p.empresas} empresa(s)`}
            para={BASE}
          />
          <Indicador rotulo="Novos em 30 dias" valor={numero(p.novas)} para={`${BASE}?ordem=recentes&desc=1`} />
          <Indicador
            rotulo="Cadastros fracos"
            valor={numero(p.qualidadeBaixa)}
            detalhe={`qualidade média ${p.qualidadeMedia} de 100`}
            para={`${BASE}?qualidade=baixa`}
            alerta={p.pessoas > 0 && p.qualidadeBaixa / p.pessoas > 0.3}
          />
          <Indicador
            rotulo="Duplicidades para revisar"
            valor={numero(p.conflitosPendentes)}
            detalhe={
              <>
                <GitMerge size={12} aria-hidden="true" /> fila de revisão
              </>
            }
            para={`${BASE}/revisao`}
            alerta={p.conflitosPendentes > 0}
          />
        </div>
        {acoes && <div className="c360-completar-acoes">{acoes}</div>}
      </section>

      <div className="c360p-colunas">
        <section className="grupo-cartao" aria-labelledby="c360p-empresas">
          <h3 id="c360p-empresas">
            <Users size={16} aria-hidden="true" /> Clientes por empresa
          </h3>
          {p.porEmpresa.length === 0 ? (
            <p className="c360-vazio">Nenhum cadastro recebido ainda.</p>
          ) : (
            <ul className="c360p-barras">
              {p.porEmpresa.map((e) => (
                <li key={e.empresaTipo}>
                  <Link to={`${BASE}?empresas=${e.empresaTipo}`}>
                    <Chip tom={e.empresaTipo}>{EMPRESA[e.empresaTipo] ?? e.empresaTipo}</Chip>
                  </Link>
                  <span className="c360p-barra" aria-hidden="true">
                    <span style={{ width: `${(e.pessoas / maiorEmpresa) * 100}%` }} />
                  </span>
                  <span className="num">{numero(e.pessoas)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="grupo-ajuda">Quem tem cadastro em mais de uma empresa conta em cada uma.</p>
        </section>
        <section className="grupo-cartao" aria-labelledby="c360p-rfm">
          <h3 id="c360p-rfm">Relacionamento com o grupo (RFM)</h3>
          {totalFaixas === 0 ? (
            <p className="c360-vazio">Sem compras registradas para calcular o RFM.</p>
          ) : (
            <ul className="c360p-barras">
              {p.faixasRfm.map((f) => (
                <li key={f.faixa}>
                  <span className="c360p-faixa">
                    {FAIXA[f.faixa] ?? (f.faixa === "sem_compra" ? "Sem compra" : f.faixa)}
                  </span>
                  <span className="c360p-barra" aria-hidden="true">
                    <span style={{ width: `${(f.pessoas / totalFaixas) * 100}%` }} />
                  </span>
                  <span className="num">{numero(f.pessoas)}</span>
                </li>
              ))}
            </ul>
          )}
          <p className="grupo-ajuda">
            Recência, frequência e valor das compras nos últimos 12 meses, em todas as empresas.
          </p>
        </section>
      </div>

      <div className="c360p-colunas tres">
        <Oportunidades
          titulo="Prontos para imóvel"
          icone={<Sparkles size={16} aria-hidden="true" />}
          explicacao="Maior propensão de compra ou locação: visitas, propostas e pedidos recentes."
          itens={p.oportunidades.compraLocacao}
          verTodos={`${BASE}?score=compra_locacao&scoreMin=50&ordem=recentes&desc=1`}
        />
        <Oportunidades
          titulo="Hora de voltar à ótica"
          icone={<UserPlus size={16} aria-hidden="true" />}
          explicacao="Maior propensão de recompra na ótica pelo tempo desde a última compra."
          itens={p.oportunidades.recompraOtica}
          verTodos={`${BASE}?score=recompra_otica&scoreMin=50`}
        />
        <Oportunidades
          titulo="Em risco de se afastar"
          icone={<TrendingDown size={16} aria-hidden="true" />}
          explicacao="Clientes que compravam e sumiram. Vale um contato de relacionamento, dentro do limite do grupo."
          itens={p.oportunidades.riscoChurn}
          verTodos={`${BASE}?score=risco_churn&scoreMin=50`}
        />
      </div>
      <ImoveisNovos />
      {p.exemplo && (
        <p className="grupo-aviso" role="note">
          <AlertTriangle size={16} aria-hidden="true" /> Indicadores calculados sobre os dados de exemplo.
        </p>
      )}
    </div>
  );
}
