import { useState } from "react";
import { api, mensagemErro, SITE } from "../lib/api";
import { useSite } from "../lib/marca";

export function Importar() {
  const site = useSite();
  const [xml, setXml] = useState("");
  const [previa, setPrevia] = useState<Awaited<
    ReturnType<typeof api.imobiliaria.admin.imoveis.previaVrsync.mutate>
  > | null>(null);
  const [enviando, setEnviando] = useState(false);
  const [resultado, setResultado] = useState<{
    criados: number;
    ignorados: number;
    erros: { codigo: string; motivo: string }[];
  } | null>(null);
  const [erro, setErro] = useState<string | null>(null);
  const urlFeed = `${site.urlPublica.replace(/\/$/, "")}/imobiliaria/${site.chave}/vrsync.xml?token=…`;
  const urlFeedOpennavent = `${site.urlPublica.replace(/\/$/, "")}/imobiliaria/${site.chave}/opennavent.xml?token=…`;

  const lerArquivo = async (arquivo: File | undefined) => {
    if (arquivo) {
      setXml(await arquivo.text());
      setPrevia(null);
      setResultado(null);
    }
  };
  const importar = async (confirmar: boolean) => {
    setEnviando(true);
    setErro(null);
    setResultado(null);
    try {
      if (!confirmar) setPrevia(await api.imobiliaria.admin.imoveis.previaVrsync.mutate({ site: SITE, xml }));
      else if (previa) {
        setResultado(
          await api.imobiliaria.admin.imoveis.importarVrsync.mutate({
            site: SITE,
            xml,
            assinaturaPrevia: previa.assinatura,
          }),
        );
        setPrevia(null);
      }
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
          O endereço abaixo disponibiliza anúncios no padrão VRSync para portais compatíveis. A leitura e a aprovação
          dependem de cada portal. Cadastre-o na área do anunciante de cada portal; a senha do endereço fica com o
          administrador do sistema.
        </p>
        <div style={{ marginBottom: "1rem" }}>
          <strong>Padrão VRSync (ZAP Imóveis, VivaReal, OLX Brasil):</strong>
          <code className="codigo-bloco" style={{ display: "block", marginTop: "0.25rem" }}>
            {urlFeed}
          </code>
        </div>
        <div style={{ marginBottom: "1rem" }}>
          <strong>Padrão OpenNavent 2.0 (Imovelweb, Navent, Grupo QuintoAndar):</strong>
          <code className="codigo-bloco" style={{ display: "block", marginTop: "0.25rem" }}>
            {urlFeedOpennavent}
          </code>
        </div>
        <p className="nota">
          Entram apenas imóveis ativos com fotos cadastradas. O endereço exato é preservado sob sigilo notarial: os
          portais exibem apenas o bairro e a cidade.
        </p>
      </section>
      <section className="painel-bloco">
        <h2>Trazer o acervo do sistema atual</h2>
        <p>
          Peça ao fornecedor do site atual a exportação dos imóveis no padrão VRSync (o mesmo usado pelos portais). Os
          imóveis entram como rascunho, com o código antigo, para revisão antes de publicar. Imóveis com código já
          cadastrado são ignorados.
        </p>
        <div className="campo">
          <label htmlFor="arquivo-xml">Arquivo XML</label>
          <input
            id="arquivo-xml"
            type="file"
            accept=".xml,text/xml,application/xml"
            onChange={(e) => lerArquivo(e.target.files?.[0])}
          />
        </div>
        <div className="campo">
          <label htmlFor="xml">Ou cole o conteúdo</label>
          <textarea
            id="xml"
            rows={6}
            value={xml}
            onChange={(e) => {
              setXml(e.target.value);
              setPrevia(null);
              setResultado(null);
            }}
            placeholder="<ListingDataFeed …>"
          />
        </div>
        <button type="button" className="botao" disabled={enviando || xml.length < 20} onClick={() => importar(false)}>
          {enviando ? "Conferindo…" : "Conferir prévia"}
        </button>
        {previa && (
          <section aria-label="Prévia da importação">
            <h3>Confira antes de importar</h3>
            <p>
              {previa.itens.filter((i) => i.estado === "rascunho").length} novos rascunhos;{" "}
              {previa.itens.filter((i) => i.estado === "ignorado").length} códigos já existentes;{" "}
              {previa.itens.filter((i) => i.estado === "invalido").length + previa.erros.length} erros. Nenhum imóvel
              foi gravado nesta prévia.
            </p>
            <ul>
              {previa.itens.slice(0, 100).map((i) => (
                <li key={i.linha}>
                  <strong>{i.codigo}</strong> · {i.titulo} · {i.motivo}
                </li>
              ))}
            </ul>
            {previa.itens.length > 100 && <p>Mostrando os primeiros 100 itens de {previa.itens.length}.</p>}
            {Array.from(new Map(previa.erros.map((e) => [`${e.codigo}: ${e.motivo}`, e])).values()).map((e) => (
              <p key={`${e.codigo}: ${e.motivo}`}>
                {e.codigo}: {e.motivo}
              </p>
            ))}
            <button
              type="button"
              className="botao"
              disabled={enviando || !previa.itens.some((i) => i.estado === "rascunho")}
              onClick={() => importar(true)}
            >
              Confirmar criação dos rascunhos
            </button>
          </section>
        )}
        {erro && <p className="erro">{erro}</p>}
        {resultado && (
          <div className="sucesso" role="status">
            <p>
              {resultado.criados} imóvel(is) importado(s) como rascunho, {resultado.ignorados} já existiam.
            </p>
            {resultado.erros.length > 0 && (
              <ul>
                {resultado.erros.map((e) => (
                  <li key={e.codigo}>
                    {e.codigo}: {e.motivo}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </section>
    </div>
  );
}
