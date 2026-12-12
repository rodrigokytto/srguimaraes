import { MapPin, MessageCircle } from "lucide-react";
import { FormularioPedido } from "../components/FormularioPedido";
import { linkWhatsApp, telefone } from "../lib/formato";
import { ehGuimaraesConstrutora, useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

export function Empresa() {
  const site = useSite();
  const ehGuimaraes = ehGuimaraesConstrutora(site);
  const c = site.contatos;
  useSeo({
    titulo: `${ehGuimaraes ? "A construtora" : "A imobiliária"} · ${site.marca.nome}`,
    descricao: site.institucional.quemSomos,
  });
  const whats = linkWhatsApp(c.whatsappPlantao, `Olá! Vim pelo site da ${site.marca.nome}.`);
  return (
    <div className="conteudo pagina dupla">
      <div className="pagina-cabeca">
        <h1>{site.marca.nome}</h1>
        <p className="texto-grande">{site.institucional.quemSomos}</p>
        <ul className="lista-check">
          {site.institucional.diferenciais.map((d) => (
            <li key={d}>{d}</li>
          ))}
        </ul>
        <div className="endereco">
          <MapPin aria-hidden="true" />
          <p>
            {c.endereco}
            <br />
            {c.cidade} - {c.uf}
            {c.horario && (
              <>
                <br />
                {c.horario}
              </>
            )}
          </p>
        </div>
        <p>
          Vendas {telefone(c.telefoneFixo || c.whatsappVendas)}
          {c.whatsappLocacao
            ? ` · Locação ${telefone(c.whatsappLocacao)}`
            : ehGuimaraes
              ? ` · Construção & Obras ${telefone(c.whatsappPlantao)}`
              : ""}
          {!ehGuimaraes && c.whatsappPlantao && ` · Plantão ${telefone(c.whatsappPlantao)}`}
        </p>
        <p className="nota">{site.marca.creci}</p>
        {whats && (
          <a className="botao botao-whats" href={whats} target="_blank" rel="noreferrer">
            <MessageCircle aria-hidden="true" /> Falar no WhatsApp
          </a>
        )}
      </div>
      <div className="cartao-formulario">
        <h2>Mande uma mensagem</h2>
        <FormularioPedido tipo="contato" />
      </div>
    </div>
  );
}
