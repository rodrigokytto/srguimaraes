import { lazy, Suspense, useEffect, useRef, useState } from "react";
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
import InstalacaoPwa from "../pwa/InstalacaoPwa";

const CentralCorretor = lazy(() => import("./CentralCorretor"));
export default function CaptacaoCorretor() {
  const [documentoInicial, setDocumentoInicial] = useState<(DocumentoParaFicha & { pessoaId: string }) | null>(null);
  const [params, setParams] = useSearchParams(),
    [termo, setTermo] = useState(""),
    [busca, setBusca] = useState("");
  const campoBusca = useRef<HTMLInputElement>(null);
  const cliente = params.get("cliente");
  useEffect(() => {
    if (!cliente) setDocumentoInicial(null);
  }, [cliente]);
  const painel = params.get("painel");
  const central = painel === "hoje" || painel === "agenda" || painel === "oportunidades" ? painel : null;
  const termoNormalizado = termo.trim();
  useEffect(() => {
    if (central || cliente || !termoNormalizado) {
      setBusca("");
      return;
    }
    const espera = window.setTimeout(() => setBusca(termoNormalizado), 300);
    return () => window.clearTimeout(espera);
  }, [termoNormalizado, central, cliente]);
  return (
    <div className="grupo-pagina c360 campo-captacao">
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
        <Link aria-current={central === "hoje" ? "page" : undefined} to="/plataforma/captacao?painel=hoje">
          Meu dia
        </Link>
        <Link aria-current={!central ? "page" : undefined} to="/plataforma/captacao">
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
          <section className="grupo-cartao campo-busca-clientes" aria-labelledby="campo-busca-titulo">
            <h2 id="campo-busca-titulo">Cliente já cadastrado</h2>
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setBusca(termoNormalizado);
              }}
            >
              <label>
                Buscar cliente pelo nome ou contato
                <input
                  ref={campoBusca}
                  type="search"
                  enterKeyHint="search"
                  autoCapitalize="none"
                  spellCheck={false}
                  aria-describedby="campo-busca-ajuda"
                  autoComplete="off"
                  placeholder="Digite o nome, telefone ou e-mail"
                  maxLength={120}
                  value={termo}
                  onChange={(e) => setTermo(e.target.value)}
                />
              </label>
              <button type="submit" disabled={!termoNormalizado}>
                Buscar cliente
              </button>
              {termo && (
                <button
                  type="button"
                  onClick={() => {
                    setTermo("");
                    setBusca("");
                    campoBusca.current?.focus();
                  }}
                >
                  Limpar busca
                </button>
              )}
            </form>
            <p id="campo-busca-ajuda">Os nomes aparecem somente quando você digita. A busca é automática.</p>
            {!termoNormalizado ? (
              <p role="status">Digite o nome ou contato para buscar um cliente.</p>
            ) : busca !== termoNormalizado ? (
              <p role="status">Preparando busca…</p>
            ) : (
              <ResultadosClientes
                key={busca}
                termo={busca}
                selecionar={(pessoaId) => setParams({ cliente: pessoaId })}
              />
            )}
          </section>
        </>
      )}
      <p>
        A câmera depende da permissão do aparelho. Use boa luz, documento inteiro e sem reflexos. A leitura pode errar:
        revise antes de salvar. É necessária conexão para carregar o leitor e gravar a ficha.
      </p>
      <Link to="/plataforma/cliente-360">Abrir Cliente 360</Link>
    </div>
  );
}
function ResultadosClientes({ termo, selecionar }: { termo: string; selecionar: (id: string) => void }) {
  const r = useCarregar(() => api.pessoas.clientes.pesquisar.mutate({ termo, limite: 20 }), [termo]);
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  if (!r.dados.length)
    return <p role="status">Nenhum cliente encontrado. Confira a busca ou cadastre um novo cliente.</p>;
  return (
    <>
      <p role="status">
        {r.dados.length} cliente(s) encontrado(s).
        {r.dados.length === 20 && " Exibindo até 20 resultados. Refine a busca se necessário."}
      </p>
      <ul className="campo-clientes-resultados" aria-label="Clientes encontrados">
        {r.dados.map((p) => (
          <li key={p.id}>
            <button type="button" onClick={() => selecionar(p.id)}>
              {p.nome}
            </button>
          </li>
        ))}
      </ul>
    </>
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
