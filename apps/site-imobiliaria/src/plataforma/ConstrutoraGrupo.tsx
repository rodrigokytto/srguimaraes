import { useState } from "react";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { moeda } from "../portal/api";
import { type Campo, Formulario } from "../portal/comum";
import { Carregando, Erro } from "./comum";
import "../portal/portal.css";
import "./construtora.css";
export default function ConstrutoraGrupo() {
  const r = useCarregar(() => api.construtora.obras.resumo.query({ site: SITE }), []),
    [aviso, setAviso] = useState("");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando texto="Abrindo obras e medições…" />;
  const d = r.dados,
    texto = (f: FormData, k: string) => String(f.get(k) ?? ""),
    numero = (f: FormData, k: string) => Number(f.get(k));
  const campoObra: Campo = {
    nome: "obraId",
    rotulo: "Obra",
    tipo: "select",
    opcoes: d.obras.map((o) => ({ valor: o.id, rotulo: o.nome })),
  };
  const valor: Campo = { nome: "valor", rotulo: "Valor (R$)", tipo: "number", min: 0, passo: "0.01" };
  const executar = async (p: Promise<unknown>) => {
    await p;
    r.recarregar();
    setAviso("Registro salvo. Informações atualizadas.");
  };
  return (
    <div className="portal-gestao construtora-operacao">
      <header className="plat-topo">
        <div>
          <h1>Construtora</h1>
          <p>Obras, etapas, compras e medições da empresa. Custos realizados refletem as medições aprovadas.</p>
        </div>
      </header>
      {d.modo !== "postgres" && (
        <p role="status" className="portal-aviso">
          Ambiente temporário. Os dados serão perdidos ao reiniciar.
        </p>
      )}
      {aviso && (
        <p role="status" className="portal-aviso">
          {aviso}
        </p>
      )}
      <section className="portal-grade">
        <article className="portal-cartao">
          <h2>Obras em execução</h2>
          <strong>{d.emObra}</strong>
        </article>
        <article className="portal-cartao">
          <h2>Custo previsto</h2>
          <strong>{moeda(Math.round(d.custoPrevisto * 100))}</strong>
        </article>
        <article className="portal-cartao">
          <h2>Medições aprovadas</h2>
          <strong>{moeda(Math.round(d.custoRealizado * 100))}</strong>
        </article>
      </section>
      <section className="portal-cartao">
        <h2>Nova obra</h2>
        <Formulario
          botao="Cadastrar obra"
          campos={[
            { nome: "nome", rotulo: "Nome da obra", min: 2, max: 160 },
            {
              nome: "tipo",
              rotulo: "Tipo de obra",
              tipo: "select",
              opcoes: [
                { valor: "casa_venda", rotulo: "Casa para venda" },
                { valor: "encomenda", rotulo: "Encomenda" },
                { valor: "reforma", rotulo: "Reforma" },
              ],
            },
            { nome: "custoPrevisto", rotulo: "Custo previsto (R$)", tipo: "number", min: 0, passo: "0.01" },
          ]}
          enviar={(f) =>
            executar(
              api.construtora.obras.criar.mutate({
                site: SITE,
                nome: texto(f, "nome"),
                tipo: texto(f, "tipo") as "casa_venda" | "encomenda" | "reforma",
                custoPrevisto: numero(f, "custoPrevisto"),
              }),
            )
          }
        />
      </section>
      <section className="portal-cartao">
        <h2>Etapas da obra</h2>
        <Formulario
          botao="Cadastrar etapa"
          campos={[
            campoObra,
            { nome: "nome", rotulo: "Nome da etapa", min: 2 },
            { nome: "ordem", rotulo: "Ordem", tipo: "number", min: 0 },
            { nome: "previsto", rotulo: "Orçamento da etapa (R$)", tipo: "number", min: 0, passo: "0.01" },
          ]}
          enviar={(f) =>
            executar(
              api.construtora.etapas.criar.mutate({
                site: SITE,
                obraId: texto(f, "obraId"),
                nome: texto(f, "nome"),
                ordem: numero(f, "ordem"),
                previsto: numero(f, "previsto"),
              }),
            )
          }
        />
      </section>
      <section className="portal-cartao">
        <h2>Compras e materiais</h2>
        <Formulario
          botao="Registrar compra"
          campos={[
            campoObra,
            { nome: "fornecedor", rotulo: "Fornecedor", min: 2 },
            { nome: "descricao", rotulo: "Descrição do material", min: 2 },
            valor,
          ]}
          enviar={(f) =>
            executar(
              api.construtora.compras.registrar.mutate({
                site: SITE,
                obraId: texto(f, "obraId"),
                fornecedor: texto(f, "fornecedor"),
                descricao: texto(f, "descricao"),
                valor: numero(f, "valor"),
              }),
            )
          }
        />
        <ul>
          {d.compras.map((c) => (
            <li key={c.id}>
              {c.descricao} · {c.fornecedor} · {moeda(Math.round(c.valor * 100))} · {c.status}
            </li>
          ))}
        </ul>
      </section>
      <section className="portal-cartao">
        <h2>Medições</h2>
        <p>Informe o valor desta medição. A soma aprovada atualiza o custo da obra uma única vez.</p>
        <Formulario
          botao="Enviar medição"
          campos={[
            campoObra,
            {
              nome: "etapaId",
              rotulo: "Etapa da medição (confira a obra)",
              tipo: "select",
              opcoes: d.etapas.map((e) => ({
                valor: e.id,
                rotulo: `${d.obras.find((o) => o.id === e.obraId)?.nome} · ${e.nome}`,
              })),
            },
            { nome: "percentual", rotulo: "Execução acumulada (%)", tipo: "number", min: 0, max: 100, passo: "0.01" },
            valor,
          ]}
          enviar={(f) =>
            executar(
              api.construtora.medicoes.enviar.mutate({
                site: SITE,
                obraId: texto(f, "obraId"),
                etapaId: texto(f, "etapaId"),
                percentual: numero(f, "percentual"),
                valor: numero(f, "valor"),
              }),
            )
          }
        />
        {d.medicoes.map((m) => (
          <article key={m.id} className="portal-documento">
            <h3>
              {d.etapas.find((e) => e.id === m.etapaId)?.nome} · {m.percentual}%
            </h3>
            <p>
              {moeda(Math.round(m.valor * 100))} · {m.status}
            </p>
            {m.status === "enviada" && (
              <Formulario
                campos={[]}
                botao={`Aprovar medição de ${m.percentual}%`}
                enviar={() => executar(api.construtora.medicoes.aprovar.mutate({ site: SITE, medicaoId: m.id }))}
              />
            )}
          </article>
        ))}
      </section>
      <section className="portal-cartao">
        <h2>Solicitar publicação da unidade</h2>
        <p>
          Registra o evento interno para acompanhamento. O anúncio na imobiliária ainda exige cadastro e revisão da
          equipe.
        </p>
        <Formulario
          botao="Registrar solicitação de publicação"
          campos={[
            campoObra,
            { nome: "codigoImovel", rotulo: "Código desejado do imóvel", min: 2 },
            { nome: "precoVenda", rotulo: "Preço de venda (R$)", tipo: "number", min: 0.01, passo: "0.01" },
          ]}
          enviar={(f) =>
            executar(
              api.construtora.obras.publicarUnidade.mutate({
                site: SITE,
                obraId: texto(f, "obraId"),
                codigoImovel: texto(f, "codigoImovel"),
                precoVenda: numero(f, "precoVenda"),
              }),
            )
          }
        />
      </section>
      <section className="portal-cartao">
        <h2>Obras cadastradas</h2>
        {d.obras.map((o) => (
          <article key={o.id} className="portal-documento">
            <h3>{o.nome}</h3>
            <p>
              {o.status} · previsto {moeda(Math.round(o.custoPrevisto * 100))} · aprovado{" "}
              {moeda(Math.round(o.custoRealizado * 100))}
            </p>
          </article>
        ))}
      </section>
    </div>
  );
}
