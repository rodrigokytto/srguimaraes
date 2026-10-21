import { useState } from "react";
import { api, mensagemErro, SITE } from "../lib/api";
import { useSite } from "../lib/marca";

export function Importar() {
  const site = useSite();
  const [xml, setXml] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<{ criados: number; ignorados: number; erros: { codigo: string; motivo: string }[] } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const urlFeed = `${site.urlPublica.replace(/\/$/, "")}/imobiliaria/${site.chave}/vrsync.xml?token=…`;

  const lerArquivo = async (arquivo: File | undefined) => {
    if (arquivo) setXml(await arquivo.text());
  };
  const importar = async () => {
    setEnviando(true);
    setErro(null);
    setResultado(null);
    try {
      setResultado(await api.imobiliaria.admin.imoveis.importarVrsync.mutate({ site: SITE, xml }));
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setEnviando(false);
    }
  };

  return (
    <div className="painel-pagina">
      <h1>Portais e importação</h1>
      <section className="painel-bloco">
        <h2>Anúncios nos portais</h2>
        <p>
          ZAP Imóveis, Viva Real e OLX leem os imóveis publicados por este endereço (padrão VRSync). Cadastre-o na área do anunciante de cada
          portal; a senha do endereço fica com o administrador do sistema.
        </p>
        <code className="codigo-bloco">{urlFeed}</code>
        <p className="nota">Entram só imóveis no site e com foto. O endereço exato nunca vai para os portais: eles mostram bairro e cidade.</p>
      </section>
      <section className="painel-bloco">
        <h2>Trazer o acervo do sistema atual</h2>
        <p>
          Peça ao fornecedor do site atual a exportação dos imóveis no padrão VRSync (o mesmo usado pelos portais). Os imóveis entram como
          rascunho, com o código antigo, para revisão antes de publicar. Imóveis com código já cadastrado são ignorados.
        </p>
        <div className="campo">
          <label htmlFor="arquivo-xml">Arquivo XML</label>
          <input id="arquivo-xml" type="file" accept=".xml,text/xml,application/xml" onChange={(e) => lerArquivo(e.target.files?.[0])} />
        </div>
        <div className="campo">
          <label htmlFor="xml">Ou cole o conteúdo</label>
          <textarea id="xml" rows={6} value={xml} onChange={(e) => setXml(e.target.value)} placeholder="<ListingDataFeed …>" />
        </div>
        <button type="button" className="botao" disabled={enviando || xml.length < 20} onClick={importar}>{enviando ? "Importando…" : "Importar imóveis"}</button>
        {erro && <p className="erro">{erro}</p>}
        {resultado && (
          <div className="sucesso" role="status">
            <p>{resultado.criados} imóvel(is) importado(s) como rascunho, {resultado.ignorados} já existiam.</p>
            {resultado.erros.length > 0 && (
              <ul>{resultado.erros.map((e) => <li key={e.codigo}>{e.codigo}: {e.motivo}</li>)}</ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
