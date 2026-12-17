const fontes = [
  ["Vendas em Tangará da Serra - MT", "678313962283114"],
  ["Compra e Vendas Tangará da Serra - MT", "651533469018490"],
  ["Compra e Venda Marketplace Tangará", "716895115128661"],
  ["Bom Negócio Tangará da Serra", "1502851989968331"],
  ["Tangará da serra compra venda aluga", "2396515573850815"],
  ["TANGARÁ DA SERRA/MT & REGIÃO - CLASSIFICADOS I", "220793564639260"],
] as const;
export default function FontesSociaisRegionais() {
  return (
    <details className="grupo-cartao">
      <summary>Fontes comunitárias de Tangará da Serra e região</summary>
      <p>
        Grupos encontrados na pesquisa do Facebook em 27/10/2026. Lista para conferência humana; não significa parceria,
        ingresso no grupo ou coleta habilitada.
      </p>
      <p>
        Perfil público localizado da imobiliária:{" "}
        <a href="https://www.instagram.com/guimaraesconstrutora/" target="_blank" rel="noreferrer">
          @guimaraesconstrutora
        </a>
        , com CRECI J6949 e referência ao site da Guimarães Construtora. Página Facebook localizada:{" "}
        <a href="https://www.facebook.com/guimaraesconstrutora/" target="_blank" rel="noreferrer">
          Guimarães Construtora
        </a>
        , com o mesmo domínio na apresentação. Perfil identificado não significa conta conectada; ativos da ótica e
        construtora ainda precisam ser identificados.
      </p>
      <ul>
        {fontes.map(([nome, id]) => (
          <li key={id}>
            <a href={`https://www.facebook.com/groups/${id}/`} target="_blank" rel="noreferrer">
              {nome}
            </a>{" "}
            · acompanhamento assistido
          </li>
        ))}
      </ul>
      <p>
        O conector de formulários Meta não lê grupos nem todo o Marketplace. Não há coleta automática habilitada para
        estas fontes. Registre somente ofertas com origem verificável; não importe membros ou contatos de publicações em
        massa.
      </p>
      <p>
        Imobiliária e construtora: ofertas de imóveis e terrenos, preço, área/base, bairro, data e URL podem ser
        conferidos no radar. Ótica: captar solicitações por formulário próprio da empresa, com autorização de
        atendimento; nunca inferir necessidade de saúde pelo perfil ou comentário.
      </p>
      <a href="/plataforma/mercado">Abrir radar para conferir ou importar ofertas autorizadas</a>
    </details>
  );
}
