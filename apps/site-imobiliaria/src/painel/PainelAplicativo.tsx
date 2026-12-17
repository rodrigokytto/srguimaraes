import { Smartphone, Tablet } from "lucide-react";
import { Link } from "react-router-dom";
import InstalacaoPwa from "../pwa/InstalacaoPwa";

/** Painel de aplicativos: instalação pelo navegador (PWA). Sem APK para baixar. */
export default function PainelAplicativo() {
  return (
    <div className="conteudo pagina">
      <h1 style={{ display: "flex", alignItems: "center", gap: 8 }}>
        <Smartphone size={28} /> Aplicativos Guimarães
      </h1>
      <p>Instale a plataforma no celular ou no tablet pelo navegador. Tudo sincroniza com a mesma conta.</p>
      <div style={{ maxWidth: 640, margin: "1rem 0" }}>
        <InstalacaoPwa />
      </div>
      <p>
        <Tablet size={16} /> Perfis: Cliente, Campo, Vistoria. Veja o passo a passo em{" "}
        <Link to="/aplicativos">/aplicativos</Link>.
      </p>
    </div>
  );
}
