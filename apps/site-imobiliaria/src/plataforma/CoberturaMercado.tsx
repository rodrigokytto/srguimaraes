import { Link } from "react-router-dom";
import { api, SITE } from "../lib/api";
import { useCarregar } from "../lib/marca";
import { numero } from "./comum";

const empresasPesquisadas = [
  "Aí Achei Imóveis",
  "Pompeu Imobiliária",
  "Remax Tga Imóveis",
  "Realize Imobiliária",
  "KCF Imobiliária",
  "Grupo Moradda",
  "Mais Imóveis Imobiliária",
  "Diego Rocha Imobiliária",
  "Golin Imobiliária",
  "Denilson Imobiliária",
  "Consorte Imobiliária",
  "FV Imóveis",
  "Bem Mais Imobiliária",
  "Vilar Imobiliária",
  "Andry Imobiliária",
  "Édna Telles Imobiliária",
  "Versare Imóveis",
  "HabitaBem Imobiliária",
  "Potencial Administradora",
];

/** Consulta somente a projeção autorizada; não inicia coleta ao abrir a tela. */
export function CoberturaMercado({ cidade }: { cidade: string }) {
  const r = useCarregar(() => api.leiloes.mercado.consultar.query({ site: SITE }), []);
  return (
    <section className="grupo-cartao" aria-label="Cobertura da concorrência">
      <h2>Cobertura da concorrência</h2>
      <p>
        Preço anunciado não é preço de venda. Anúncios podem representar o mesmo imóvel em diferentes portais; a
        quantidade abaixo não representa imóveis únicos nem compradores.
      </p>
      {r.erro ? (
        <p role="alert">
          Não foi possível consultar a cobertura. Ausência de dados não significa ausência de concorrência.
        </p>
      ) : r.carregando || !r.dados ? (
        <p>Consultando fontes e últimas coletas…</p>
      ) : (
        <ul>
          {r.dados.fontes.map((f) => {
            const execucoes = r
              .dados!.execucoes.filter((e) => e.fonte === f.id)
              .sort((a, b) => b.iniciadaEm.localeCompare(a.iniciadaEm));
            const sucesso = execucoes.find((e) => e.estado === "concluida");
            const recentes = r.dados!.analises.filter(
              (a) =>
                a.anuncio.fonte === f.id &&
                (!cidade || a.anuncio.cidade === cidade) &&
                Date.parse(a.anuncio.observadoEm) >= Date.parse(r.dados!.consultadoEm) - 30 * 86400000,
            );
            return (
              <li key={f.id}>
                <strong>{f.nome}</strong>: {numero(recentes.length)} anúncios reobservados nos últimos 30 dias
                {cidade ? ` em ${cidade}` : " na região"}. Última tentativa:{" "}
                {execucoes[0]?.estado ?? "sem execução registrada"}. Último sucesso:{" "}
                {sucesso
                  ? new Date(sucesso.iniciadaEm).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })
                  : "ainda não confirmado"}
                .
              </li>
            );
          })}
        </ul>
      )}
      <p>
        Uma lista pública da Câmara identificou 20 imobiliárias em Tangará da Serra em novembro de 2025, incluindo a
        Guimarães Construtora. Ela é uma referência de pesquisa, não um censo atualizado de todo o mercado.
      </p>
      <details>
        <summary>Empresas identificadas para ampliar a cobertura</summary>
        <p>Identificação pública não confirma integração nem disponibilidade atual de anúncios.</p>
        <ul>
          {empresasPesquisadas.map((nome) => (
            <li key={nome}>{nome}</li>
          ))}
        </ul>
      </details>
      <p>
        <a
          href="https://sapl.tangaradaserra.mt.leg.br/media/sapl/public/materialegislativa/2025/11012/mocao_imobiliarias.pdf"
          target="_blank"
          rel="noreferrer"
        >
          Conferir relação oficial e data da publicação
        </a>{" "}
        · <Link to="/plataforma/mercado">Consultar comparativos e evidências de mercado</Link>
      </p>
    </section>
  );
}
