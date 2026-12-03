import { Link } from "react-router-dom";
import { useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

export function Privacidade() {
  const site = useSite();
  useSeo({ titulo: `Privacidade · ${site.marca.nomeCurto}` });
  return (
    <div className="conteudo pagina texto-corrido">
      <h1>Como usamos seus dados</h1>
      <p>
        A {site.marca.nome} usa os dados que você informa nos formulários (nome, telefone, e-mail e o que você procura)
        só para responder ao seu pedido: agendar visitas, levar propostas ao proprietário, simular financiamento ou
        avisar sobre imóveis que combinam com a sua encomenda.
      </p>
      <h2>O que guardamos neste aparelho</h2>
      <p>
        Seus imóveis favoritos e o aviso de privacidade ficam salvos no seu navegador. Não usamos cookies de propaganda
        nem rastreadores de terceiros.
      </p>
      <p>
        Você pode escolher lembrar a campanha de origem nesta aba, nas preferências ao final da página. Essa opção dura
        até 30 minutos e pode ser desmarcada para apagar o registro. Não guardamos a URL completa nem usamos essa
        preferência para identificar sua localização.
      </p>
      <p>
        Seleções privadas de imóveis usam links com prazo de validade. Quem possui o link pode ver os anúncios
        selecionados e registrar preferências; a equipe pode revogá-lo. O link não exibe documentos ou dados de outros
        clientes.
      </p>
      <h2>Ofertas das empresas do grupo</h2>
      <p>
        A imobiliária faz parte de um grupo com outras empresas. Só enviamos ofertas delas se você marcar essa opção no
        formulário. Você pode retirar a autorização quando quiser, pelos contatos abaixo.
      </p>
      <h2>Quanto tempo guardamos</h2>
      <p>
        Mantemos o pedido pelo tempo do atendimento e pelos prazos exigidos em lei para contratos de compra, venda e
        locação.
      </p>
      <h2 id="excluir-conta">Excluir sua conta do app</h2>
      <p>
        Se você tem acesso à Área do Cliente (no site ou no app), pode excluir a conta sozinho, na hora: entre, abra{" "}
        <Link to="/cliente?aba=acesso">Meu acesso</Link> e use <strong>Excluir minha conta</strong>. Pedimos a sua senha
        e a palavra EXCLUIR para confirmar. Depois disso o login deixa de funcionar e as sessões abertas são encerradas.
      </p>
      <p>
        Contratos, recibos e cobranças continuam guardados pela imobiliária pelo prazo da lei, só para cumprir
        obrigações legais. Para voltar a usar o app, peça um novo convite à equipe.
      </p>
      <p>
        Se você não tem conta na Área do Cliente e quer apagar dados de formulários ou atendimentos, escreva para os
        contatos abaixo.
      </p>
      <h2>Seus direitos</h2>
      <p>
        Você pode pedir para ver, corrigir ou apagar seus dados e saber com quem eles foram compartilhados (Lei
        13.709/2018, art. 18). Escreva para{" "}
        {site.contatos.email ? <a href={`mailto:${site.contatos.email}`}>{site.contatos.email}</a> : "a imobiliária"}.
      </p>
    </div>
  );
}
