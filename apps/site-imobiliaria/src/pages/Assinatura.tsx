import { CheckCircle2, FileText, ShieldCheck, XCircle } from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { Link, useParams } from "react-router-dom";
import { useSite } from "../lib/marca";
import { useSeo } from "../lib/seo";
import "./assinatura.css";

type Abertura = {
  titulo: string;
  codigo: string;
  estado: "enviado" | "concluido" | "cancelado" | "recusado" | "expirado";
  paginas: number;
  sha256Original: string;
  voce: {
    nome: string;
    papel: string;
    canal: "email" | "presencial" | "whatsapp";
    contatoMascarado?: string | null;
    emailMascarado: string | null;
    estado: string;
  };
  podeAssinar: boolean;
  aguardando: string[];
  signatarios: { nome: string; papel: string; estado: string }[];
  consentimento: { versao: string; texto: string };
  concluido: boolean;
  pdfPronto: boolean;
  finalizacaoPendente: boolean;
};
type Verificacao = {
  codigo: string;
  titulo: string;
  estado: string;
  criadoEm: string;
  sha256Original: string;
  sha256Final: string | null;
  seloIcp: { titular: string; emissor: string; validoAte: string } | null;
  carimboTempo?: { politicaCarimboOid: string; dataHoraUtc: string; tokenCarimboTempoDerBase64: string } | null;
  cadeiaIntegra: boolean;
  alerta?: string | null;
  signatarios: { nome: string; cpf: string; papel: string; estado: string; assinadoEm: string | null }[];
  arquivo: { sha256: string; confere: "final" | "original" | "nao_confere" } | null;
};

async function chamar<T>(url: string, corpo?: unknown): Promise<T> {
  const r = await fetch(url, {
    method: corpo === undefined ? "GET" : "POST",
    headers: corpo === undefined ? undefined : { "content-type": "application/json" },
    body: corpo === undefined ? undefined : JSON.stringify(corpo),
    credentials: "omit",
  });
  const json = (await r.json().catch(() => ({}))) as T & { erro?: string };
  if (!r.ok) throw new Error(json.erro ?? "Não foi possível concluir. Tente de novo.");
  return json;
}
function useSemIndexacao() {
  useEffect(() => {
    const meta = document.createElement("meta");
    meta.name = "robots";
    meta.content = "noindex, nofollow";
    document.head.appendChild(meta);
    return () => meta.remove();
  }, []);
}
const ESTADO: Record<string, string> = {
  pendente: "aguardando",
  visualizado: "abriu o documento",
  assinado: "assinou",
  recusado: "recusou",
  registrado_por_terceiro: "marcado por um usuário da plataforma, sem confirmação da pessoa",
};
const dataHora = (iso: string) => new Date(iso).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" });

/** Página pública de assinatura: abre o PDF, pede o código e registra a assinatura eletrônica com código e evidências. */
export function AssinarDocumento() {
  const { token = "" } = useParams();
  const site = useSite();
  useSeo({ titulo: `Assinatura eletrônica · ${site.marca.nomeCurto}` });
  useSemIndexacao();
  const [dados, setDados] = useState<Abertura | null>(null);
  const [erro, setErro] = useState("");
  const [aviso, setAviso] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const [cpf, setCpf] = useState("");
  const [codigo, setCodigo] = useState("");
  const [aceite, setAceite] = useState(false);
  const [posicao, setPosicao] = useState<{ latitude: number; longitude: number; precisaoMetros: number }>();
  const [lendoGps, setLendoGps] = useState(false);
  const [recusando, setRecusando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const base = `/assinar/api/${encodeURIComponent(token)}`;
  const carregar = () =>
    chamar<Abertura>(base)
      .then(setDados)
      .catch((e: Error) => {
        setDados(null);
        setErro(e.message);
      });
  // biome-ignore lint/correctness/useExhaustiveDependencies: recarrega só quando o link muda.
  useEffect(() => {
    void carregar();
  }, [token]);
  const agir = async (fazer: () => Promise<unknown>, sucesso: string) => {
    setOcupado(true);
    setAviso("");
    setErro("");
    try {
      await fazer();
      setAviso(sucesso);
      await carregar();
    } catch (e) {
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };
  if (!dados && erro)
    return (
      <div className="conteudo pagina assinatura">
        <h1>Link indisponível</h1>
        <p>{erro}</p>
      </div>
    );
  if (!dados)
    return (
      <div className="conteudo pagina">
        <span className="girando" aria-busy="true" />
      </div>
    );
  const d = dados;
  const incluirPosicao = () => {
    if (!navigator.geolocation) {
      setErro("Este aparelho não oferece localização.");
      return;
    }
    setLendoGps(true);
    setErro("");
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        setPosicao({ latitude: coords.latitude, longitude: coords.longitude, precisaoMetros: coords.accuracy });
        setLendoGps(false);
      },
      () => {
        setErro("Não foi possível obter a localização. Você pode continuar sem ela.");
        setLendoGps(false);
      },
      { maximumAge: 0, timeout: 12_000 },
    );
  };
  const assinar = (e: FormEvent) => {
    e.preventDefault();
    void agir(
      () => chamar(`${base}/assinar`, { cpf, codigo, aceite: true, posicao }),
      "Assinatura confirmada pela plataforma.",
    );
  };
  return (
    <div className="conteudo pagina assinatura">
      <span className="rotulo">
        <ShieldCheck aria-hidden="true" /> Assinatura eletrônica · {site.marca.nome}
      </span>
      <h1>{d.titulo}</h1>
      <p className="nota">
        Código do documento <strong>{d.codigo}</strong> · {d.paginas} página(s). Olá, {d.voce.nome}: você assina como{" "}
        <strong>{d.voce.papel}</strong>.
      </p>
      {d.finalizacaoPendente && (
        <p role="status" className="nota">
          Sua assinatura está registrada. O PDF final ainda está em preparação; a equipe precisa concluir esta etapa.
        </p>
      )}
      {!d.finalizacaoPendente && !["cancelado", "recusado", "expirado"].includes(d.estado) && (
        <div className="assinatura-documento">
          <a className="botao botao-contorno" href={`${base}/pdf`} target="_blank" rel="noopener">
            <FileText aria-hidden="true" /> Abrir o documento {d.concluido ? "assinado" : "para leitura"}
          </a>
          <iframe title="Documento para assinatura" src={`${base}/pdf`} />
        </div>
      )}
      {erro && (
        <p role="alert" className="assinatura-erro">
          {erro}
        </p>
      )}
      {aviso && (
        <p role="status" className="assinatura-ok">
          {aviso}
        </p>
      )}
      {d.voce.estado === "assinado" ? (
        <p className="assinatura-ok">
          <CheckCircle2 aria-hidden="true" /> Você já assinou este documento.
          {d.concluido
            ? d.pdfPronto
              ? " Todos assinaram: o arquivo acima já é a versão final."
              : " Todos assinaram; a finalização do arquivo está pendente."
            : ` Aguardando: ${d.aguardando.join(", ")}.`}
        </p>
      ) : d.estado !== "enviado" ? (
        <p className="assinatura-erro">
          <XCircle aria-hidden="true" />{" "}
          {
            {
              concluido: "Documento já assinado por todos.",
              cancelado: "Este documento foi cancelado por quem enviou.",
              recusado: "Este documento foi recusado por um dos signatários.",
              expirado: "O prazo para assinar terminou. Peça um novo envio ao corretor.",
              enviado: "",
            }[d.estado]
          }
        </p>
      ) : !d.podeAssinar ? (
        <p className="nota">Ainda não é a sua vez: aguardando {d.aguardando.join(", ")}.</p>
      ) : recusando ? (
        <form
          className="assinatura-form"
          onSubmit={(e) => {
            e.preventDefault();
            void agir(() => chamar(`${base}/recusar`, { motivo }), "Recusa registrada.");
          }}
        >
          <div className="campo">
            <label htmlFor="motivo">Por que você não vai assinar?</label>
            <textarea
              id="motivo"
              required
              minLength={5}
              maxLength={500}
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
            />
          </div>
          <div className="assinatura-acoes">
            <button type="submit" className="botao" disabled={ocupado}>
              Confirmar recusa
            </button>
            <button type="button" className="botao botao-contorno" onClick={() => setRecusando(false)}>
              Voltar
            </button>
          </div>
        </form>
      ) : (
        <form className="assinatura-form" onSubmit={assinar}>
          <h2>Assinar</h2>
          <div className="campo">
            <label htmlFor="cpf">Seu CPF</label>
            <input
              id="cpf"
              inputMode="numeric"
              autoComplete="off"
              required
              maxLength={14}
              value={cpf}
              onChange={(e) => setCpf(e.target.value)}
            />
          </div>
          <div className="campo">
            <label htmlFor="codigo">Código de 6 dígitos</label>
            <input
              id="codigo"
              inputMode="numeric"
              autoComplete="one-time-code"
              required
              pattern="\d{6}"
              maxLength={6}
              value={codigo}
              onChange={(e) => setCodigo(e.target.value.replace(/\D/g, ""))}
            />
            <small>
              {d.voce.canal === "email"
                ? `O código vai para ${d.voce.emailMascarado}.`
                : d.voce.canal === "whatsapp"
                  ? `O código vai para o WhatsApp ${d.voce.contatoMascarado}.`
                  : "Peça o código ao corretor que está com você; ele confere o seu documento com foto."}
            </small>
            {d.voce.canal !== "presencial" && (
              <button
                type="button"
                className="botao-texto"
                disabled={ocupado}
                onClick={() =>
                  void agir(
                    () => chamar<{ contatoMascarado: string }>(`${base}/codigo`, {}),
                    "Código enviado para o contato cadastrado. Ele vale por 10 minutos.",
                  )
                }
              >
                {d.voce.canal === "whatsapp" ? "Enviar código por WhatsApp" : "Enviar código por e-mail"}
              </button>
            )}
          </div>
          <p className="nota">Se você escolher incluir a localização, ela será registrada com a assinatura.</p>
          <button
            type="button"
            className="botao-texto"
            disabled={lendoGps || ocupado}
            onClick={() => (posicao ? setPosicao(undefined) : incluirPosicao())}
          >
            {lendoGps
              ? "Obtendo localização…"
              : posicao
                ? "Remover localização da assinatura"
                : "Incluir localização (opcional)"}
          </button>
          <label className="assinatura-aceite">
            <input type="checkbox" checked={aceite} onChange={(e) => setAceite(e.target.checked)} required />
            <span>{d.consentimento.texto}</span>
          </label>
          <div className="assinatura-acoes">
            <button type="submit" className="botao botao-grande" disabled={ocupado || !aceite || lendoGps}>
              {ocupado ? "Assinando…" : "Assinar o documento"}
            </button>
            <button type="button" className="botao-texto" onClick={() => setRecusando(true)}>
              Não vou assinar
            </button>
          </div>
        </form>
      )}
      <h2>Quem assina</h2>
      <ul className="assinatura-lista">
        {d.signatarios.map((s) => (
          <li key={`${s.nome}-${s.papel}`}>
            {s.nome} · {s.papel} · <strong>{ESTADO[s.estado] ?? s.estado}</strong>
          </li>
        ))}
      </ul>
      <p className="nota">
        A plataforma registra os dados de confirmação da assinatura, data, hora e informações da sessão. Consulte a
        autenticidade em <Link to={`/verificar-assinatura/${d.codigo}`}>verificar assinatura</Link>.
      </p>
    </div>
  );
}

/** Verificação pública pelo código impresso no rodapé do PDF (com conferência opcional do arquivo). */
export function VerificarAssinatura() {
  const { codigo: inicial = "" } = useParams();
  const site = useSite();
  useSeo({ titulo: `Verificar assinatura · ${site.marca.nomeCurto}` });
  useSemIndexacao();
  const [codigo, setCodigo] = useState(inicial);
  const [r, setR] = useState<Verificacao | null>(null);
  const [erro, setErro] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const consultar = async (arquivo?: File) => {
    setOcupado(true);
    setErro("");
    try {
      const url = `/verificar-assinatura/api/${encodeURIComponent(codigo.trim())}`;
      if (arquivo) {
        const b64 = await new Promise<string>((ok, falha) => {
          const l = new FileReader();
          l.onload = () => ok(String(l.result).split(",")[1] ?? "");
          l.onerror = () => falha(new Error("Não foi possível ler o arquivo."));
          l.readAsDataURL(arquivo);
        });
        setR(await chamar<Verificacao>(url, { conteudoBase64: b64 }));
      } else setR(await chamar<Verificacao>(url));
    } catch (e) {
      setR(null);
      setErro((e as Error).message);
    } finally {
      setOcupado(false);
    }
  };
  // biome-ignore lint/correctness/useExhaustiveDependencies: consulta automática só com o código do endereço.
  useEffect(() => {
    if (inicial) void consultar();
  }, [inicial]);
  return (
    <div className="conteudo pagina assinatura">
      <span className="rotulo">
        <ShieldCheck aria-hidden="true" /> Verificação de assinatura · {site.marca.nome}
      </span>
      <h1>Verificar documento assinado</h1>
      <form
        className="assinatura-form"
        onSubmit={(e) => {
          e.preventDefault();
          void consultar();
        }}
      >
        <div className="campo">
          <label htmlFor="codigo-verificacao">Código impresso no rodapé do documento</label>
          <input
            id="codigo-verificacao"
            required
            value={codigo}
            maxLength={36}
            onChange={(e) => setCodigo(e.target.value)}
            placeholder="XXXX-XXXX-XXXX ou NC-ENV-..."
          />
        </div>
        <div className="assinatura-acoes">
          <button type="submit" className="botao" disabled={ocupado}>
            Verificar
          </button>
          <label className="botao botao-contorno">
            Conferir também o arquivo PDF
            <input
              type="file"
              accept="application/pdf"
              className="so-leitor"
              onChange={(e) => e.target.files?.[0] && void consultar(e.target.files[0])}
            />
          </label>
        </div>
      </form>
      {erro && (
        <p role="alert" className="assinatura-erro">
          {erro}
        </p>
      )}
      {r && (
        <section className="assinatura-resultado" aria-live="polite">
          <h2>{r.titulo}</h2>
          <p>
            Código <strong>{r.codigo}</strong> · situação: <strong>{r.estado}</strong> · trilha de eventos{" "}
            <strong>{r.cadeiaIntegra ? "íntegra" : "com divergência"}</strong>
          </p>
          {r.alerta && (
            <p role="alert" className="assinatura-erro">
              {r.alerta}
            </p>
          )}
          {r.arquivo && (
            <p className={r.arquivo.confere === "nao_confere" ? "assinatura-erro" : "assinatura-ok"}>
              {r.arquivo.confere === "final"
                ? "O arquivo enviado é idêntico ao documento final assinado."
                : r.arquivo.confere === "original"
                  ? "O arquivo enviado é o original, antes das assinaturas."
                  : "O arquivo enviado NÃO é igual ao registrado: pode ter sido alterado."}
            </p>
          )}
          <ul className="assinatura-lista">
            {r.signatarios.map((s) => (
              <li key={`${s.nome}-${s.cpf}`}>
                {s.nome} ({s.cpf}) · {s.papel} · <strong>{ESTADO[s.estado] ?? s.estado}</strong>
                {s.assinadoEm ? ` em ${dataHora(s.assinadoEm)}` : ""}
              </li>
            ))}
          </ul>
          <p className="nota">
            {r.seloIcp
              ? `Assinatura digital da empresa ${r.seloIcp.titular} (emitida por ${r.seloIcp.emissor}). A cadeia ICP-Brasil não foi validada pela plataforma; confira no validador oficial: validar.iti.gov.br.`
              : "Documento sem selo ICP-Brasil."}
          </p>
          {r.carimboTempo && (
            <p className="nota">
              Carimbo do tempo RFC 3161 emitido para o PDF final em {dataHora(r.carimboTempo.dataHoraUtc)} · Política{" "}
              <code>{r.carimboTempo.politicaCarimboOid}</code> ·{" "}
              <a
                href={`data:application/timestamp-token;base64,${r.carimboTempo.tokenCarimboTempoDerBase64}`}
                download={`${r.codigo}.tst`}
              >
                Baixar token do carimbo
              </a>
            </p>
          )}
          <p className="nota assinatura-hash">
            SHA-256 do original: {r.sha256Original}
            {r.sha256Final ? ` · do final: ${r.sha256Final}` : ""}
          </p>
        </section>
      )}
    </div>
  );
}
