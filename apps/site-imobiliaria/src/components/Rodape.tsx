import { Clock, Facebook, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { Link } from "react-router-dom";
import { telefone } from "../lib/formato";
import { useSite } from "../lib/marca";
import { Logo } from "./Logo";

export function Rodape() {
  const site = useSite();
  const ehGama = site.chave === "domus" || site.marca.nome.toLowerCase().includes("gama");
  const c = site.contatos;
  return (
    <footer className="rodape">
      <div className="conteudo rodape-grade">
        <div>
          <Logo claro />
          <p className="rodape-sobre">{site.marca.slogan}.</p>
          <p className="rodape-creci">{site.marca.creci}</p>
        </div>
        <div>
          <h2>Fale com a gente</h2>
          <ul className="rodape-lista">
            {c.telefoneFixo && (
              <li>
                <Phone aria-hidden="true" /> Vendas <a href={`tel:${c.telefoneFixo}`}>{telefone(c.telefoneFixo)}</a>
              </li>
            )}
            {c.whatsappLocacao && (
              <li>
                <Phone aria-hidden="true" /> Locação{" "}
                <a href={`tel:${c.whatsappLocacao}`}>{telefone(c.whatsappLocacao)}</a>
              </li>
            )}
            {c.whatsappPlantao && (
              <li>
                <Phone aria-hidden="true" /> Plantão{" "}
                <a href={`tel:${c.whatsappPlantao}`}>{telefone(c.whatsappPlantao)}</a>
              </li>
            )}
            {c.email && (
              <li>
                <Mail aria-hidden="true" /> <a href={`mailto:${c.email}`}>{c.email}</a>
              </li>
            )}
          </ul>
        </div>
        <div>
          <h2>Visite a imobiliária</h2>
          <ul className="rodape-lista">
            <li>
              <MapPin aria-hidden="true" />
              {c.mapaUrl ? (
                <a href={c.mapaUrl} target="_blank" rel="noreferrer">
                  {c.endereco}, {c.cidade} - {c.uf}
                </a>
              ) : (
                `${c.endereco}, ${c.cidade} - ${c.uf}`
              )}
            </li>
            {c.horario && (
              <li>
                <Clock aria-hidden="true" /> {c.horario}
              </li>
            )}
          </ul>
          <div className="rodape-redes">
            {c.instagram && (
              <a href={c.instagram} target="_blank" rel="noreferrer" aria-label="Instagram">
                <Instagram aria-hidden="true" />
              </a>
            )}
            {c.facebook && (
              <a href={c.facebook} target="_blank" rel="noreferrer" aria-label="Facebook">
                <Facebook aria-hidden="true" />
              </a>
            )}
          </div>
        </div>
        <div>
          <h2>Atalhos</h2>
          <ul className="rodape-lista rodape-atalhos">
            <li>
              <Link to="/imoveis?finalidade=venda">Imóveis à venda</Link>
            </li>
            <li>
              <Link to="/imoveis?finalidade=aluguel">Imóveis para alugar</Link>
            </li>
            <li>
              <Link to="/encomendar">Encomendar um imóvel</Link>
            </li>
            <li>
              <Link to="/financiamento">Simular financiamento</Link>
            </li>
            {ehGama && (
              <li>
                <Link to="/consorcios">Consórcios & Soluções Financeiras</Link>
              </li>
            )}
            <li>
              <Link to="/anunciar">Anunciar meu imóvel</Link>
            </li>
            <li>
              <Link to="/a-imobiliaria">A imobiliária</Link>
            </li>
            <li>
              <Link to="/cliente">Área do cliente</Link>
            </li>
            <li>
              <Link to="/cliente?aba=vistorias">Autovistoria Digital com IA (PWA/APK)</Link>
            </li>
            <li>
              <Link to="/aplicativos">Aplicativos Android & PWAs iPhone</Link>
            </li>
            <li>
              <Link to="/privacidade">Privacidade e dados pessoais</Link>
            </li>
            <li>
              <Link to="/painel">Área da equipe</Link>
            </li>
          </ul>
        </div>
      </div>
      <div className="conteudo rodape-base">
        © {new Date().getFullYear()} {site.marca.nome}. Todos os direitos reservados.
      </div>
    </footer>
  );
}
