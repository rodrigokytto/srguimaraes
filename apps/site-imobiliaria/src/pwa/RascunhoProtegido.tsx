import { useEffect, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import {
  abrirRascunho,
  apagarRascunhos,
  cifrarRascunho,
  contextoRascunho,
  guardarRascunho,
  listarRascunhos,
} from "./rascunhos";
export default function RascunhoProtegido({
  identificador,
  dados,
  aoRecuperar,
}: {
  identificador: string;
  dados: unknown;
  aoRecuperar: (d: unknown) => void;
}) {
  const [contexto, setContexto] = useState(""),
    [senha, setSenha] = useState(""),
    [mensagem, setMensagem] = useState(""),
    [ocupado, setOcupado] = useState(false);
  useEffect(() => {
    let vivo = true;
    fetch("/painel/sessao", { headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` } })
      .then(async (r) => {
        if (!r.ok) return;
        const s = await r.json();
        if (!s.usuario?.id) return;
        const c = await contextoRascunho(`${location.origin}:${s.usuario.id}:${identificador}`);
        if (vivo) setContexto(c);
      })
      .catch(() => {});
    return () => {
      vivo = false;
    };
  }, [identificador]);
  async function executar(acao: "guardar" | "recuperar") {
    setOcupado(true);
    try {
      if (acao === "guardar") {
        guardarRascunho(await cifrarRascunho(contexto, dados, senha));
        setMensagem("Rascunho protegido salvo neste aparelho por até 24 horas. Ainda não foi salvo no CRM.");
      } else {
        const r = listarRascunhos().find((r) => r.contexto === contexto);
        if (!r) throw Error("Não há rascunho desta versão para este usuário e atendimento.");
        aoRecuperar(await abrirRascunho(r, senha, contexto));
        setMensagem("Rascunho recuperado. Revise todos os campos e confirme as autorizações antes de salvar no CRM.");
      }
      setSenha("");
    } catch (e) {
      setMensagem(e instanceof Error ? e.message : "Armazenamento indisponível neste aparelho.");
    } finally {
      setOcupado(false);
    }
  }
  return (
    <details className="pwa-painel">
      <summary>Rascunho protegido para trabalhar sem internet</summary>
      <p>
        Prepare aqui antes de sair. Guarde a senha: não há recuperação. Fotos, PDFs, campos bancários e autorizações não
        entram no rascunho. Revise também o texto livre para não incluir informações bancárias. Em aparelho
        compartilhado, apague-o ao concluir.
      </p>
      <label>
        Senha exclusiva do rascunho (mínimo 12 caracteres)
        <input
          type="password"
          autoComplete="new-password"
          minLength={12}
          value={senha}
          onChange={(e) => setSenha(e.target.value)}
        />
      </label>
      <div className="pwa-acoes">
        <button
          type="button"
          disabled={!contexto || ocupado || senha.length < 12}
          onClick={() => void executar("guardar")}
        >
          Guardar rascunho no aparelho
        </button>
        <button
          type="button"
          disabled={!contexto || ocupado || senha.length < 12}
          onClick={() => void executar("recuperar")}
        >
          Recuperar rascunho para revisar
        </button>
        <button
          type="button"
          disabled={!contexto || ocupado}
          onClick={() => {
            apagarRascunhos(contexto);
            setMensagem("Rascunho deste atendimento apagado.");
          }}
        >
          Apagar este rascunho
        </button>
      </div>
      <p role="status">{mensagem}</p>
      <a href="/campo-offline.html">Abrir área de campo sem internet</a>
    </details>
  );
}
