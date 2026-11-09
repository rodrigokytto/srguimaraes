import { lazy, Suspense, useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { api } from "../lib/api";
import type { DocumentoParaFicha } from "../lib/coleta-documento";
import { useCarregar } from "../lib/marca";
import ProtecaoSaida from "../pwa/ProtecaoSaida";
import { Carregando, Erro } from "./comum";
import FichaCliente360 from "./FichaCliente360";
import NovoCliente360 from "./NovoCliente360";
import "./grupo.css";
import "./cliente360.css";
import "./agenda-campo.css";
import InstalacaoPwa from "../pwa/InstalacaoPwa";

const CentralCorretor = lazy(() => import("./CentralCorretor"));
export default function CaptacaoCorretor() {
  const [documentoInicial, setDocumentoInicial] = useState<(DocumentoParaFicha & { pessoaId: string }) | null>(null);
  const [params, setParams] = useSearchParams(),
    [termo, setTermo] = useState(""),
    [busca, setBusca] = useState("");
  const cliente = params.get("cliente");
  useEffect(() => {
    if (!cliente) setDocumentoInicial(null);
  }, [cliente]);
  const painel = params.get("painel");
  const central = painel === "hoje" || painel === "agenda" || painel === "oportunidades" ? painel : null;
  const r = useCarregar(
    () =>
      central ? Promise.resolve([]) : api.pessoas.clientes.pesquisar.mutate({ termo: busca || undefined, limite: 50 }),
    [busca, central],
  );
  return (
    <div className="grupo-pagina c360">
      <ProtecaoSaida pendente={!!documentoInicial} />
      <header className="plat-topo">
        <div>
          <span className="grupo-eyebrow">Casa Nova · atendimento em campo</span>
          <h1>{central ? "Central do corretor" : "Captação pelo celular"}</h1>
          <p>
            {central
              ? "Ações, agenda e opções do acervo para organizar seu atendimento."
              : "Fotografe documentos, confira a leitura e complete a ficha de venda ou locação. O cadastro fica integrado ao Cliente 360."}
          </p>
        </div>
      </header>
      <nav className="campo-atalhos" aria-label="Atalhos do corretor">
        <Link to="/plataforma/captacao?painel=hoje" aria-current={central === "hoje" ? "page" : undefined}>
          Meu dia
        </Link>
        <Link to="/plataforma/captacao" aria-current={!central ? "page" : undefined}>
          Clientes
        </Link>
        <Link to="/plataforma/imoveis">Imóveis</Link>
        <Link
          aria-label="Agenda de ações"
          aria-current={central === "agenda" ? "page" : undefined}
          to="/plataforma/captacao?painel=agenda"
        >
          Agenda
        </Link>
        <Link
          aria-label="Oportunidades"
          aria-current={central === "oportunidades" ? "page" : undefined}
          to="/plataforma/captacao?painel=oportunidades"
        >
          Opções
        </Link>
      </nav>
      <InstalacaoPwa compacto={!!central} />
      {!central && (
        <nav aria-label="Etapas da captação">
          <ol>
            <li>Selecione ou cadastre o cliente</li>
            <li>Digitalize e confira os documentos</li>
            <li>Complete a ficha e defina o próximo passo</li>
          </ol>
        </nav>
      )}
      {central ? (
        <Suspense fallback={<Carregando />}>
          <CentralCorretor painel={central} />
        </Suspense>
      ) : cliente ? (
        <>
          <button
            type="button"
            onClick={() => {
              setParams({});
            }}
          >
            Trocar cliente
          </button>
          <PerfilCaptacao
            pessoaId={cliente}
            documentoInicial={documentoInicial?.pessoaId === cliente ? documentoInicial : undefined}
            consumirDocumento={() => setDocumentoInicial(null)}
          />
        </>
      ) : (
        <>
          <NovoCliente360
            destinoCaptacao
            aoClienteCriado={(pessoaId, documento) =>
              setDocumentoInicial(documento ? { ...documento, pessoaId } : null)
            }
          />
          <section className="grupo-cartao">
            <h2>Cliente já cadastrado</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setBusca(termo);
              }}
            >
              <label>
                Buscar cliente pelo nome ou contato
                <input maxLength={120} value={termo} onChange={(e) => setTermo(e.target.value)} />
              </label>
              <button type="submit">Buscar cliente</button>
            </form>
            {r.erro ? (
              <Erro mensagem={r.erro} tentar={r.recarregar} />
            ) : !r.dados ? (
              <Carregando />
            ) : (
              <ul>
                {r.dados.map((p) => (
                  <li key={p.id}>
                    <button type="button" onClick={() => setParams({ cliente: p.id })}>
                      {p.nome}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </>
      )}
      {!central && (
        <p>
          A câmera depende da permissão do aparelho. Use boa luz, documento inteiro e sem reflexos. A leitura pode
          errar: revise antes de salvar. É necessária conexão para carregar o leitor e gravar a ficha.
        </p>
      )}
      <Link to="/plataforma/cliente-360">Abrir Cliente 360</Link>
    </div>
  );
}
function PerfilCaptacao({
  pessoaId,
  documentoInicial,
  consumirDocumento,
}: {
  pessoaId: string;
  documentoInicial?: DocumentoParaFicha;
  consumirDocumento: () => void;
}) {
  const r = useCarregar(() => api.pessoas.clientes.perfil.query({ pessoaId }), [pessoaId]);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  const p = r.dados;
  const empresas = [...new Map(p.cadastros.map((c) => [c.empresaId, c])).values()];
  return (
    <section>
      <h2>Atendimento de {p.pessoa.nome}</h2>
      <FichaCliente360
        documentoInicial={documentoInicial}
        consumirDocumento={consumirDocumento}
        pessoaId={p.pessoa.id}
        empresas={empresas}
        cadastro={{ nome: p.pessoa.nome, documento: p.pessoa.campos.documento?.valor ?? null }}
      />
    </section>
  );
}
