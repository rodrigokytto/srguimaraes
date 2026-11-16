import { Link } from "react-router-dom";
import { useSeo } from "../lib/seo";

export function NaoEncontrado({ mensagem = "O endereço que você abriu não existe ou mudou." }: { mensagem?: string }) {
  useSeo({ titulo: "Página não encontrada" });
  return (
    <div className="conteudo vazio pagina-vazia">
      <h1>Não encontramos esta página</h1>
      <p>{mensagem}</p>
      <div className="vazio-acoes">
        <Link className="botao" to="/imoveis">
          Ver imóveis
        </Link>
        <Link className="botao botao-contorno" to="/">
          Ir para o início
        </Link>
      </div>
    </div>
  );
}
