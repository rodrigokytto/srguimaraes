import { useState } from "react";
import { dia, type ResumoPortal, requisicao } from "./api";
import { Formulario } from "./comum";

type Enviar = (caminho: string, dados: unknown) => Promise<unknown>;
type Cliente = ResumoPortal["clientes"][number];
type Contrato = ResumoPortal["contratos"][number];
type Documento = ResumoPortal["documentos"][number];

export function EditarCliente({ cliente: c, enviar }: { cliente: Cliente; enviar: Enviar }) {
  const [editando, setEditando] = useState(false);
  if (!c.ativo) return null;
  return editando ? (
    <Formulario
      campos={[
        { nome: "nome", rotulo: "Nome do cliente", valor: c.nome, max: 200 },
        {
          nome: "login",
          rotulo: "Login do cliente",
          valor: c.login,
          min: 3,
          max: 100,
          ajuda: "Alterar o login encerra as sessões atuais. O papel e o vínculo ao Cliente 360 são preservados.",
        },
      ]}
      botao="Salvar cliente"
      cancelar={() => setEditando(false)}
      limparAoEnviar={false}
      enviar={async (f) => {
        await enviar(`/clientes/${c.id}/editar`, { ...Object.fromEntries(f), revisao: c.revisaoCadastro ?? 1 });
        setEditando(false);
      }}
    />
  ) : (
    <button type="button" className="portal-botao secundario" onClick={() => setEditando(true)}>
      Editar cliente
    </button>
  );
}

export function EditarContrato({ contrato: c, enviar }: { contrato: Contrato; enviar: Enviar }) {
  const [editando, setEditando] = useState(false);
  if (c.confirmacao)
    return (
      <p className="portal-ajuda">
        Contrato conferido: o conteúdo fica preservado. Para mudar condições, inclua um novo contrato ou aditivo.
      </p>
    );
  return editando ? (
    <Formulario
      campos={[
        { nome: "referencia", rotulo: "Referência do contrato", valor: c.referencia, max: 200 },
        { nome: "titulo", rotulo: "Título do contrato", valor: c.titulo, max: 200 },
        { nome: "inicio", rotulo: "Início do contrato", valor: c.inicio, tipo: "date" },
        { nome: "fim", rotulo: "Término do contrato", valor: c.fim, tipo: "date", opcional: true },
        { nome: "texto", rotulo: "Texto do contrato", valor: c.texto, tipo: "textarea", min: 10, max: 100000 },
      ]}
      botao="Salvar contrato"
      cancelar={() => setEditando(false)}
      limparAoEnviar={false}
      enviar={async (f) => {
        await enviar(`/contratos/${c.id}/editar`, {
          ...Object.fromEntries(f),
          fim: f.get("fim") || undefined,
          revisao: c.revisao ?? 1,
        });
        setEditando(false);
      }}
    >
      <p className="portal-ajuda">
        A versão anterior será preservada. O participante e o imóvel vinculados permanecem os mesmos.
      </p>
    </Formulario>
  ) : (
    <button type="button" className="portal-botao secundario" onClick={() => setEditando(true)}>
      Editar contrato
    </button>
  );
}

export function AcoesDocumento({ documento: d, enviar }: { documento: Documento; enviar: Enviar }) {
  const [editando, setEditando] = useState(false);
  const [ocupado, setOcupado] = useState(false);
  const [erro, setErro] = useState("");
  async function manter(acao: "arquivar" | "restaurar") {
    setOcupado(true);
    setErro("");
    try {
      await enviar(`/documentos/${d.id}/manter`, { revisao: d.revisao ?? 1, acao });
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível atualizar o documento.");
    } finally {
      setOcupado(false);
    }
  }
  return (
    <div className="portal-acoes-documento">
      <p>
        {d.arquivado ? "Excluído do portal · recuperável" : "Disponível ao cliente"} · incluído em {dia(d.criadoEm)}
      </p>
      {erro && (
        <p role="alert" className="portal-erro">
          {erro}
        </p>
      )}
      {editando ? (
        <Formulario
          campos={[
            {
              nome: "nome",
              rotulo: "Nome do PDF",
              valor: d.nome,
              min: 5,
              max: 100,
              ajuda: "Mantenha a extensão .pdf. O conteúdo original não será alterado.",
            },
          ]}
          botao="Salvar nome do documento"
          cancelar={() => setEditando(false)}
          limparAoEnviar={false}
          enviar={async (f) => {
            await enviar(`/documentos/${d.id}/manter`, {
              revisao: d.revisao ?? 1,
              acao: "renomear",
              nome: f.get("nome"),
            });
            setEditando(false);
          }}
        />
      ) : (
        <div className="portal-acoes">
          <button
            type="button"
            className="portal-botao secundario"
            disabled={ocupado}
            onClick={() => setEditando(true)}
          >
            Editar nome
          </button>
          {d.arquivado ? (
            <button type="button" className="portal-botao" disabled={ocupado} onClick={() => manter("restaurar")}>
              Restaurar documento
            </button>
          ) : (
            <details>
              <summary>Excluir do portal</summary>
              <p>O cliente perderá acesso ao PDF. O arquivo fica preservado e pode ser restaurado aqui.</p>
              <button
                type="button"
                className="portal-botao secundario"
                disabled={ocupado}
                onClick={() => manter("arquivar")}
              >
                Confirmar exclusão recuperável
              </button>
            </details>
          )}
        </div>
      )}
    </div>
  );
}

export function HistoricoContrato({ id, revisao }: { id: string; revisao: number }) {
  const [historico, setHistorico] = useState<{ total: number; versoes: { contrato: Contrato; em: string }[] } | null>(
    null,
  );
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  if (revisao === 1) return null;
  return (
    <section aria-label="Histórico do contrato">
      <p>Versão atual: {revisao}</p>
      <button
        type="button"
        className="portal-botao secundario"
        disabled={ocupado}
        onClick={async () => {
          setOcupado(true);
          setErro("");
          try {
            setHistorico(await requisicao(`/contratos/${id}/versoes`, undefined, true));
          } catch (e) {
            setErro(e instanceof Error ? e.message : "Não foi possível consultar o histórico.");
          } finally {
            setOcupado(false);
          }
        }}
      >
        {ocupado ? "Consultando versões…" : "Ver versões anteriores"}
      </button>
      {erro && <p role="alert">{erro}</p>}
      {historico && (
        <div>
          <p>{historico.total} versões anteriores preservadas. Exibindo até 10 mais recentes.</p>
          {historico.versoes.map((v) => (
            <details key={v.contrato.revisao ?? 1}>
              <summary>
                Versão {v.contrato.revisao ?? 1} · substituída em {dia(v.em)}
              </summary>
              <h4>{v.contrato.titulo}</h4>
              <p>
                {v.contrato.referencia} · {dia(v.contrato.inicio)}
              </p>
              <pre>{v.contrato.texto}</pre>
            </details>
          ))}
        </div>
      )}
    </section>
  );
}
