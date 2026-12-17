import { Building2, ClipboardCheck, HardHat, Smartphone, Tablet, UserRound } from "lucide-react";
import { Link } from "react-router-dom";
import { useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";

/**
 * Aplicativos da Guimarães Construtora.
 * Instalação pelo navegador (PWA): Android, iPhone/iPad e tablet de campo. Não há APK/IPA para baixar:
 * cada perfil usa o próprio manifesto e abre as telas da plataforma.
 */
const PERFIS = [
  {
    chave: "cliente",
    nome: "Guimarães Cliente",
    papel: "Acompanhar a obra, vistorias e documentos",
    icone: UserRound,
    manifesto: "/manifest-cliente.webmanifest",
    destino: "/portal",
  },
  {
    chave: "campo",
    nome: "Guimarães Campo",
    papel: "Diário de obra, fotos e medições em campo",
    icone: HardHat,
    manifesto: "/manifest-corretor.webmanifest",
    destino: "/plataforma",
  },
  {
    chave: "vistoria",
    nome: "Vistorias e Laudos IA",
    papel: "Vistoria com fotos e laudo gerado pela IA",
    icone: ClipboardCheck,
    manifesto: "/manifest-vistoria.webmanifest",
    destino: "/plataforma",
  },
] as const;

export default function PaginaAplicativosAndroid() {
  const site = useSite();
  useSeo({
    titulo: `Aplicativos · ${site.marca.nome}`,
    descricao: "Instale o aplicativo da Guimarães Construtora no celular, no iPhone ou no tablet de campo.",
  });

  const abrirPerfil = (manifesto: string, destino: string) => {
    for (const l of Array.from(document.head.querySelectorAll('link[rel="manifest"]'))) l.remove();
    const link = document.createElement("link");
    link.rel = "manifest";
    link.href = manifesto;
    document.head.appendChild(link);
    window.location.href = destino;
  };

  return (
    <div className="conteudo pagina">
      <section className="pagina-cabeca">
        <h1>Aplicativos Guimarães</h1>
        <p className="texto-grande">
          Instale a plataforma no celular, no iPhone ou no tablet de campo direto pelo navegador. Abra o perfil, toque
          em "Adicionar à tela inicial" e use como qualquer aplicativo.
        </p>
      </section>

      <section style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit,minmax(240px,1fr))" }}>
        {PERFIS.map((p) => {
          const Icone = p.icone;
          return (
            <article
              key={p.chave}
              style={{ padding: "1.25rem", border: "1px solid var(--nevoa)", borderRadius: "12px" }}
            >
              <Icone size={32} aria-hidden="true" />
              <h2 style={{ margin: "0.5rem 0 0.25rem" }}>{p.nome}</h2>
              <p style={{ marginBottom: "0.75rem" }}>{p.papel}</p>
              <button type="button" className="botao" onClick={() => abrirPerfil(p.manifesto, p.destino)}>
                Abrir e instalar
              </button>
            </article>
          );
        })}
      </section>

      <section style={{ marginTop: "2rem" }}>
        <h2>Como instalar</h2>
        <div style={{ display: "grid", gap: "1rem", gridTemplateColumns: "repeat(auto-fit,minmax(260px,1fr))" }}>
          <article>
            <h3>
              <Smartphone size={18} aria-hidden="true" /> Android (Chrome)
            </h3>
            <ol className="lista-check">
              <li>Abra o perfil desejado e entre com seu acesso.</li>
              <li>No menu do navegador, toque em "Instalar app" ou "Adicionar à tela inicial".</li>
              <li>O ícone da Guimarães aparece na tela como um aplicativo.</li>
            </ol>
          </article>
          <article>
            <h3>
              <Tablet size={18} aria-hidden="true" /> iPhone e iPad (Safari)
            </h3>
            <ol className="lista-check">
              <li>Abra o perfil desejado no Safari.</li>
              <li>Toque em Compartilhar e depois em "Adicionar à Tela de Início".</li>
              <li>Confirme o nome e toque em "Adicionar".</li>
            </ol>
          </article>
          <article>
            <h3>
              <Building2 size={18} aria-hidden="true" /> Tablet de campo
            </h3>
            <ol className="lista-check">
              <li>Instale pelo Chrome, igual ao Android.</li>
              <li>Na primeira abertura, autorize a câmera para fotos da obra.</li>
              <li>Fotos e medições ficam guardadas no aparelho e sobem quando a conexão volta.</li>
            </ol>
          </article>
        </div>
        <p style={{ marginTop: "1.5rem" }}>
          Já tem acesso? <Link to="/plataforma">Entrar na plataforma</Link>
        </p>
      </section>
    </div>
  );
}
