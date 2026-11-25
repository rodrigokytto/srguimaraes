import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api } from "../lib/api";
import { useCarregar } from "../lib/marca";
import "./PerfilTerritorial.css";

type Consulta = Awaited<ReturnType<typeof api.imobiliaria.admin.territorio.consultar.query>>;
export type Perfil = NonNullable<Consulta["perfil"]>;
type Ranking = Awaited<ReturnType<typeof api.imobiliaria.admin.territorio.bairros.query>>;

const reais = (v: number | null | undefined) =>
  v === null || v === undefined
    ? "—"
    : v.toLocaleString("pt-BR", { style: "currency", currency: "BRL", maximumFractionDigits: 0 });
const pct = (v: number | null | undefined) => (v === null || v === undefined ? "—" : `${v.toLocaleString("pt-BR")}%`);
const NIVEL: Record<Perfil["nivel"], string> = {
  setor: "Setor censitário",
  bairro: "Bairro (IBGE)",
  municipio: "Município",
};
const FAIXA: Record<NonNullable<Perfil["renda"]["faixa"]>, string> = {
  abaixo: "Abaixo da mediana do município",
  na_media: "Na média do município",
  acima: "Acima da mediana do município",
};

/** Perfil do entorno pelo Censo 2022. Só dados agregados do território, nunca da pessoa. */
export function CartaoPerfilTerritorial({ perfil, titulo }: { perfil: Perfil; titulo?: string }) {
  const p = perfil;
  return (
    <section className="territorio-perfil" aria-label={titulo ?? "Perfil do entorno"}>
      <header className="territorio-cabecalho">
        <h4>{titulo ?? "Perfil do entorno (Censo 2022)"}</h4>
        <span className="territorio-nivel">
          {NIVEL[p.nivel]} · {p.nome}
          {p.nivel !== "municipio" && ` · ${p.municipio.nome}/${p.municipio.uf}`}
        </span>
      </header>
      <dl className="territorio-numeros">
        <div>
          <dt>Renda mediana do responsável</dt>
          <dd>{reais(p.renda.mediana)}</dd>
        </div>
        <div>
          <dt>Renda média</dt>
          <dd>{reais(p.renda.media)}</dd>
        </div>
        {p.nivel !== "municipio" && (
          <div>
            <dt>Mediana do município</dt>
            <dd>{reais(p.renda.medianaMunicipio)}</dd>
          </div>
        )}
        <div>
          <dt>Moradores</dt>
          <dd>{p.populacao.pessoas?.toLocaleString("pt-BR") ?? "—"}</dd>
        </div>
        <div>
          <dt>Média por domicílio</dt>
          <dd>{p.populacao.mediaMoradores?.toLocaleString("pt-BR") ?? "—"}</dd>
        </div>
        <div>
          <dt>Domicílios vagos</dt>
          <dd>{pct(p.populacao.vagosPct)}</dd>
        </div>
      </dl>
      {p.renda.faixa && <p className={`territorio-faixa territorio-faixa-${p.renda.faixa}`}>{FAIXA[p.renda.faixa]}</p>}
      {p.leitura.length > 0 && (
        <ul className="territorio-leitura">
          {p.leitura.map((l) => (
            <li key={l}>{l}</li>
          ))}
        </ul>
      )}
      <details>
        <summary>Todos os indicadores</summary>
        <table className="territorio-tabela">
          <tbody>
            <tr>
              <th scope="row">Casa / condomínio / apartamento</th>
              <td>
                {pct(p.moradia.casaPct)} / {pct(p.moradia.condominioPct)} / {pct(p.moradia.apartamentoPct)}
              </td>
            </tr>
            <tr>
              <th scope="row">Domicílios com 2+ banheiros</th>
              <td>{pct(p.moradia.doisOuMaisBanheirosPct)}</td>
            </tr>
            <tr>
              <th scope="row">1 morador / 2 moradores</th>
              <td>
                {pct(p.populacao.umMoradorPct)} / {pct(p.populacao.doisMoradoresPct)}
              </td>
            </tr>
            <tr>
              <th scope="row">Idade: até 14 · 15–29 · 30–59 · 60+</th>
              <td>
                {pct(p.idade.ate14Pct)} · {pct(p.idade.de15a29Pct)} · {pct(p.idade.de30a59Pct)} ·{" "}
                {pct(p.idade.de60maisPct)}
              </td>
            </tr>
            <tr>
              <th scope="row">Uso ocasional (veraneio, segunda casa)</th>
              <td>{pct(p.populacao.usoOcasionalPct)}</td>
            </tr>
            <tr>
              <th scope="row">Água da rede / esgoto na rede / lixo coletado</th>
              <td>
                {pct(p.saneamento.aguaRedePct)} / {pct(p.saneamento.esgotoRedePct)} /{" "}
                {pct(p.saneamento.lixoColetadoPct)}
              </td>
            </tr>
            {p.entorno && (
              <>
                <tr>
                  <th scope="row">Rua pavimentada / iluminação / calçada</th>
                  <td>
                    {pct(p.entorno.pavimentadaPct)} / {pct(p.entorno.iluminacaoPct)} / {pct(p.entorno.calcadaPct)}
                  </td>
                </tr>
                <tr>
                  <th scope="row">Rua arborizada / bueiro / ponto de ônibus</th>
                  <td>
                    {pct(p.entorno.arborizadaPct)} / {pct(p.entorno.bueiroPct)} / {pct(p.entorno.pontoOnibusPct)}
                  </td>
                </tr>
              </>
            )}
            {p.renda.faixaSetores && (
              <tr>
                <th scope="row">Mediana entre setores do bairro</th>
                <td>
                  {reais(p.renda.faixaSetores.minima)} a {reais(p.renda.faixaSetores.maxima)} (
                  {p.renda.faixaSetores.setores} setores)
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </details>
      <p className="territorio-aviso">
        {p.aviso}{" "}
        <a href={p.fonte.url} target="_blank" rel="noreferrer">
          Fonte: {p.fonte.nome}
        </a>
        .
      </p>
    </section>
  );
}

/**
 * Carrega o perfil pelo bairro/cidade ou pela coordenada já existente. Não aparece para quem não tem
 * imobiliaria.ler e não envia nada para fora: a base do IBGE fica no servidor.
 */
export function PerfilEntorno(props: {
  bairro?: string | null;
  cidade?: string | null;
  uf?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  titulo?: string;
}) {
  const ambiente = useAmbiente();
  const pode = temPermissao(ambiente, "imobiliaria.ler");
  const entrada = {
    bairro: props.bairro?.trim() || undefined,
    cidade: props.cidade?.trim() || undefined,
    uf: props.uf?.trim().length === 2 ? props.uf.trim().toUpperCase() : undefined,
    latitude: props.latitude ?? undefined,
    longitude: props.longitude ?? undefined,
  };
  const temEntrada =
    !!entrada.bairro || !!entrada.cidade || (entrada.latitude !== undefined && entrada.longitude !== undefined);
  const r = useCarregar(
    () => (pode && temEntrada ? api.imobiliaria.admin.territorio.consultar.query(entrada) : Promise.resolve(null)),
    [pode, entrada.bairro, entrada.cidade, entrada.uf, entrada.latitude, entrada.longitude],
  );
  if (!pode || !temEntrada || r.erro) return null;
  if (!r.dados) return <p className="c360-vazio">Carregando perfil do entorno…</p>;
  if (!r.dados.perfil)
    return (
      <p className="c360-vazio">
        Sem perfil do Censo para este endereço. A base cobre os {r.dados.cobertura.municipios} municípios de{" "}
        {r.dados.cobertura.uf}, {r.dados.cobertura.bairros} bairros oficiais e{" "}
        {r.dados.cobertura.setoresComPoligono.toLocaleString("pt-BR")} setores censitários.
      </p>
    );
  return <CartaoPerfilTerritorial perfil={r.dados.perfil} titulo={props.titulo} />;
}

/** Perfil do entorno de um imóvel do acervo (coordenada do imóvel, senão bairro e cidade). */
export function PerfilEntornoImovel({ site, imovelId }: { site: string; imovelId: string }) {
  const ambiente = useAmbiente();
  const pode = temPermissao(ambiente, "imobiliaria.ler");
  const r = useCarregar(
    () => (pode ? api.imobiliaria.admin.territorio.porImovel.query({ site, imovelId }) : Promise.resolve(null)),
    [pode, site, imovelId],
  );
  if (!pode || r.erro) return null;
  if (!r.dados) return <p className="c360-vazio">Carregando perfil do entorno…</p>;
  if (!r.dados.perfil)
    return <p className="c360-vazio">Sem perfil do Censo: informe bairro e cidade (ou a coordenada) do imóvel.</p>;
  return <CartaoPerfilTerritorial perfil={r.dados.perfil} titulo="Perfil do entorno do imóvel (Censo 2022)" />;
}

/** Bairros oficiais do município ordenados pela renda mediana do responsável. */
export function RankingBairrosCenso({ cidade, uf = "MT" }: { cidade: string; uf?: string }) {
  const ambiente = useAmbiente();
  const pode = temPermissao(ambiente, "imobiliaria.ler");
  const r = useCarregar<Ranking | null>(
    () => (pode ? api.imobiliaria.admin.territorio.bairros.query({ cidade, uf }) : Promise.resolve(null)),
    [pode, cidade, uf],
  );
  if (!pode || r.erro || !r.dados?.length) return null;
  return (
    <section className="territorio-ranking" aria-labelledby="territorio-ranking-titulo">
      <h3 id="territorio-ranking-titulo">Bairros de {cidade} pela renda (Censo 2022)</h3>
      <div className="territorio-rolagem">
        <table className="territorio-tabela">
          <thead>
            <tr>
              <th scope="col">Bairro</th>
              <th scope="col">Mediana</th>
              <th scope="col">Média</th>
              <th scope="col">Moradores</th>
              <th scope="col">2+ banheiros</th>
              <th scope="col">Vagos</th>
            </tr>
          </thead>
          <tbody>
            {r.dados.map((b) => (
              <tr key={b.codigo}>
                <th scope="row">
                  {b.nome}
                  {b.basePequena && <span title="Poucos domicílios: leia com cautela"> *</span>}
                </th>
                <td>{reais(b.renda.mediana)}</td>
                <td>{reais(b.renda.media)}</td>
                <td>{b.populacao.pessoas?.toLocaleString("pt-BR") ?? "—"}</td>
                <td>{pct(b.moradia.doisOuMaisBanheirosPct)}</td>
                <td>{pct(b.populacao.vagosPct)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="territorio-aviso">
        Renda nominal mensal do responsável pelo domicílio, IBGE Censo 2022. Dado do território, não de pessoas. * base
        pequena.
      </p>
    </section>
  );
}
