import type { ImovelPublico } from "../lib/api";
import { num, reais } from "../lib/formato";
import { useSite } from "../lib/marca";
import { conferirAreaDescricao, custosPublicos } from "../lib/qualidade-publica";

export function DadosAnuncio({ imovel: i }: { imovel: ImovelPublico }) {
  const site = useSite();
  const custos = custosPublicos(i),
    conflito = conferirAreaDescricao(i);
  return (
    <section className="detalhe-secao" aria-label="Dados e custos do anúncio">
      <h2>Dados para sua decisão</h2>
      <dl className="valores">
        <div>
          <dt>Área construída</dt>
          <dd>{i.areaConstruida ? `${num(i.areaConstruida)} m²` : "Não informada"}</dd>
        </div>
        <div>
          <dt>Área do terreno</dt>
          <dd>{i.areaTerreno ? `${num(i.areaTerreno)} m²` : "Não informada"}</dd>
        </div>
        <div>
          <dt>Condomínio mensal</dt>
          <dd>{i.valorCondominio != null ? reais(i.valorCondominio, true) : "Não informado · confirmar"}</dd>
        </div>
        <div>
          <dt>IPTU anual</dt>
          <dd>{i.iptuAnual != null ? reais(i.iptuAnual, true) : "Não informado · confirmar"}</dd>
        </div>
        <div>
          <dt>Anunciante e origem</dt>
          <dd>{site.marca.nome} · acervo próprio</dd>
        </div>
        <div>
          <dt>Atualização do cadastro</dt>
          <dd>
            <time dateTime={String(i.atualizadoEm)}>{new Date(i.atualizadoEm).toLocaleString("pt-BR")}</time>
          </dd>
        </div>
      </dl>
      {conflito && (
        <p className={conflito.arredondamento ? "nota" : "aviso"}>
          {conflito.arredondamento ? "Precisão das medidas a conferir" : "Área a confirmar"}: o cadastro informa{" "}
          {num(conflito.cadastrada)} m² e a descrição informa {num(conflito.descrita)} m² construídos. Confirme com a
          equipe antes de decidir; nenhuma das fontes foi substituída.{" "}
          {conflito.arredondamento
            ? "Os valores são compatíveis com arredondamento; isso não confirma a medida documental."
            : ""}
        </p>
      )}
      {i.finalidades.includes("aluguel") && (
        <p>
          {custos.mensal !== null
            ? `Aluguel + condomínio + IPTU proporcional: ${reais(custos.mensal, true)}/mês. Não inclui consumo, seguros ou tarifas.`
            : "Total mensal não calculado: aluguel, condomínio ou IPTU ainda precisam ser informados. Consumo, seguros e tarifas também devem ser confirmados."}
        </p>
      )}
      <p className="nota">
        Preço pedido em anúncio, sujeito à confirmação. A data de edição não comprova disponibilidade nem situação
        documental. Valores não informados não significam isenção. Peça à equipe a conferência dos documentos e demais
        despesas.
      </p>
    </section>
  );
}
