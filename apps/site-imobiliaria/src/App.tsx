import { MessageCircle } from "lucide-react";
import { Outlet, Route, Routes } from "react-router-dom";
import { AvisoLgpd } from "./components/AvisoLgpd";
import { Cabecalho } from "./components/Cabecalho";
import { Rodape } from "./components/Rodape";
import { linkWhatsApp } from "./lib/formato";
import { useSite } from "./lib/marca";
import { Anunciar } from "./pages/Anunciar";
import { Busca } from "./pages/Busca";
import { Detalhe } from "./pages/Detalhe";
import { Empresa } from "./pages/Empresa";
import { Encomendar } from "./pages/Encomendar";
import { Favoritos } from "./pages/Favoritos";
import { Financiamento } from "./pages/Financiamento";
import { Inicio } from "./pages/Inicio";
import { NaoEncontrado } from "./pages/NaoEncontrado";
import { Privacidade } from "./pages/Privacidade";
import { EditarImovel } from "./painel/EditarImovel";
import { Imoveis } from "./painel/Imoveis";
import { Importar } from "./painel/Importar";
import { Painel } from "./painel/Painel";
import { Pedidos } from "./painel/Pedidos";
import { Resumo } from "./painel/Resumo";

function SitePublico() {
  const site = useSite();
  const whats = linkWhatsApp(site.contatos.whatsappPlantao, `Olá! Vim pelo site da ${site.marca.nome}.`);
  return (
    <>
      <a href="#conteudo" className="pular">Ir para o conteúdo</a>
      <Cabecalho />
      <main id="conteudo">
        <Outlet />
      </main>
      <Rodape />
      {whats && (
        <a className="whats-flutuante so-celular" href={whats} target="_blank" rel="noreferrer" aria-label="Conversar no WhatsApp">
          <MessageCircle aria-hidden="true" />
        </a>
      )}
      <AvisoLgpd />
    </>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/painel" element={<Painel />}>
        <Route index element={<Resumo />} />
        <Route path="imoveis" element={<Imoveis />} />
        <Route path="imoveis/:id" element={<EditarImovel />} />
        <Route path="pedidos" element={<Pedidos />} />
        <Route path="importar" element={<Importar />} />
      </Route>
      <Route element={<SitePublico />}>
        <Route index element={<Inicio />} />
        <Route path="imoveis" element={<Busca />} />
        <Route path="imovel/:slug" element={<Detalhe />} />
        <Route path="favoritos" element={<Favoritos />} />
        <Route path="financiamento" element={<Financiamento />} />
        <Route path="anunciar" element={<Anunciar />} />
        <Route path="encomendar" element={<Encomendar />} />
        <Route path="a-imobiliaria" element={<Empresa />} />
        <Route path="privacidade" element={<Privacidade />} />
        <Route path="*" element={<NaoEncontrado />} />
      </Route>
    </Routes>
  );
}
