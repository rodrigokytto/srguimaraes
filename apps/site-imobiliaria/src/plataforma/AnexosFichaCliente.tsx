import { useState } from "react";
import { api, mensagemErro } from "../lib/api";
import type { ColetaDocumento as DadosColeta } from "../lib/coleta-documento";
import { useCarregar } from "../lib/marca";
import ProtecaoSaida from "../pwa/ProtecaoSaida";
import ColetaDocumento from "./ColetaDocumento";
import { Carregando, Erro } from "./comum";
export function arquivoEmBase64(arquivo: File) {
  return new Promise<string>((ok, erro) => {
    const leitor = new FileReader();
    leitor.onload = () => ok(String(leitor.result).split(",")[1] ?? "");
    leitor.onerror = () => erro(new Error("Não foi possível ler o arquivo."));
    leitor.readAsDataURL(arquivo);
  });
}
export default function AnexosFichaCliente(props: {
  empresaId: string;
  pessoaId: string;
  fichaId: string;
  expandido?: boolean;
}) {
  const [abrir, setAbrir] = useState(false);
  if (props.expandido)
    return <Arquivos empresaId={props.empresaId} pessoaId={props.pessoaId} fichaId={props.fichaId} />;
  return (
    <details onToggle={(e) => setAbrir(e.currentTarget.open)}>
      <summary>Documentos privados desta ficha</summary>
      {abrir && <Arquivos {...props} />}
    </details>
  );
}
function Arquivos(props: { empresaId: string; pessoaId: string; fichaId: string }) {
  const r = useCarregar(() => api.crm.fichas.anexos.query(props), [props.fichaId, props.pessoaId, props.empresaId]),
    [erro, setErro] = useState(""),
    [sucesso, setSucesso] = useState(""),
    [ocupado, setOcupado] = useState(false);
  const [tipo, setTipo] = useState<Parameters<typeof api.crm.fichas.anexarDocumento.mutate>[0]["tipo"]>("outros");
  if (r.erro) return <Erro mensagem={r.erro} tentar={r.recarregar} />;
  if (!r.dados) return <Carregando />;
  const d = r.dados;
  async function enviar(a: File, coleta: DadosColeta) {
    setOcupado(true);
    setErro("");
    setSucesso("");
    try {
      if (a.size > 8 * 1024 * 1024) throw new Error("Anexo acima de 8 MB.");
      if (!["image/jpeg", "image/png", "application/pdf"].includes(a.type)) throw new Error("Anexe JPEG, PNG ou PDF.");
      await api.crm.fichas.anexarDocumento.mutate({
        ...props,
        coleta,
        nomeArquivo: a.name,
        mime: a.type as "image/jpeg",
        tipo,
        conteudoBase64: await arquivoEmBase64(a),
      });
      setSucesso("Documento anexado à ficha. A conferência continua pendente.");
      r.recarregar();
    } catch (e) {
      setErro(e instanceof Error ? e.message : mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  async function baixar(id: string) {
    setOcupado(true);
    setErro("");
    setSucesso("");
    try {
      const d = await api.crm.fichas.baixarDocumento.mutate({ ...props, documentoId: id });
      const bytes = Uint8Array.from(atob(d.conteudoBase64), (c) => c.charCodeAt(0));
      const url = URL.createObjectURL(new Blob([bytes], { type: d.mime }));
      const a = document.createElement("a");
      a.href = url;
      a.download = d.nomeArquivo;
      a.click();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    } catch (e) {
      setErro(mensagemErro(e));
    } finally {
      setOcupado(false);
    }
  }
  return (
    <section>
      <ProtecaoSaida pendente={ocupado} />
      {sucesso && <p role="status">{sucesso}</p>}
      <p>Originais privados, separados dos anúncios públicos. Recebimento e OCR não equivalem a documento validado.</p>
      {!d.disponivel ? (
        <p>Armazenamento privado ainda não disponível nesta instalação.</p>
      ) : (
        <>
          {d.podeEnviar && (
            <label>
              Tipo de documento
              <select disabled={ocupado} value={tipo} onChange={(e) => setTipo(e.target.value as typeof tipo)}>
                {Object.entries({
                  rg: "RG",
                  cnh: "CNH",
                  cin: "Carteira de identidade nacional",
                  comprovante_residencia: "Comprovante de residência",
                  matricula_imovel: "Matrícula do imóvel",
                  contrato: "Contrato",
                  outros: "Outros documentos",
                }).map(([v, n]) => (
                  <option key={v} value={v}>
                    {n}
                  </option>
                ))}
              </select>
            </label>
          )}
          {d.podeEnviar && (
            <ColetaDocumento
              ocupado={ocupado}
              rotuloArquivo="Anexar original (JPEG, PNG ou PDF; até 8 MB)"
              rotuloCamera="Fotografar original pela câmera"
              aoSelecionar={enviar}
            />
          )}
          <ul>
            {d.itens.map((a) => (
              <li key={a.id}>
                {a.nomeArquivo} · {a.estado} · verificação {a.antivirus}
                <p>
                  {a.coletaRegistrada
                    ? "Coleta com localização registrada na versão privada."
                    : "Arquivo histórico sem localização registrada."}{" "}
                  Autenticidade não presumida.
                </p>
                <button className="plat-botao sec" disabled={ocupado} type="button" onClick={() => void baixar(a.id)}>
                  Baixar documento privado
                </button>
              </li>
            ))}
          </ul>
          {!d.itens.length && <p>Nenhum original anexado.</p>}
        </>
      )}
      {erro && <p role="alert">{erro}</p>}
    </section>
  );
}
