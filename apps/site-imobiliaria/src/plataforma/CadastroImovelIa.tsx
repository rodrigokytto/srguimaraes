import { useState } from "react";
import { arquivoParaBase64, chamar } from "./operacao/api";
import "./operacao/operacao.css";

/**
 * Cadastro de imóvel por áudio, texto ou matrícula. O áudio é transcrito pelo serviço de fala da
 * plataforma, a matrícula é lida pelo modelo de visão configurado e o texto passa por extração de campos
 * que nunca completa o que não foi dito. O resultado é um rascunho revisado aqui e salvo no acervo como
 * rascunho; a publicação acontece na ficha do imóvel.
 */

interface Extraido {
  tipo: string | null;
  bairro: string | null;
  valorVenda: number | null;
  valorLocacao: number | null;
  areaConstruidaM2: number | null;
  areaTotalM2: number | null;
  quartos: number | null;
  suites: number | null;
  vagas: number | null;
  endereco: string | null;
  matricula: string | null;
  caracteristicas: string[];
  camposNaoInformados: string[];
}

const TIPOS = ["casa", "apartamento", "sobrado", "terreno", "chacara", "sala_comercial"];

export function CadastroImovelIa() {
  const [modo, setModo] = useState<"texto" | "audio" | "matricula">("texto");
  const [texto, setTexto] = useState("");
  const [erro, setErro] = useState<string | null>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [rascunho, setRascunho] = useState<Record<string, string> | null>(null);
  const [faltando, setFaltando] = useState<string[]>([]);

  const preencher = (d: Extraido) => {
    setFaltando(d.camposNaoInformados);
    setRascunho({
      tipo: d.tipo ?? "",
      finalidade: d.valorLocacao && !d.valorVenda ? "aluguel" : "venda",
      titulo: "",
      bairro: d.bairro ?? "",
      cidade: "",
      uf: "MT",
      enderecoPrivado: d.endereco ?? "",
      precoVenda: d.valorVenda?.toString() ?? "",
      precoAluguel: d.valorLocacao?.toString() ?? "",
      quartos: d.quartos?.toString() ?? "",
      suites: d.suites?.toString() ?? "",
      vagas: d.vagas?.toString() ?? "",
      areaConstruida: d.areaConstruidaM2?.toString() ?? "",
      areaTerreno: d.areaTotalM2?.toString() ?? "",
      caracteristicas: d.caracteristicas.join(", "),
      descricao: "",
    });
  };

  const analisarTexto = async (conteudo: string, tipoEntrada: "texto" | "audio") => {
    const r = await chamar<{ imovel: Extraido; mensagem: string }>("/api/imoveis/cadastro-inteligente-ia/analisar", {
      corpo: { tipoEntrada, conteudo },
    });
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setAviso(r.dados.mensagem);
    preencher(r.dados.imovel);
  };

  const enviarArquivo = async (arquivo: File | undefined) => {
    if (!arquivo) return;
    setOcupado(true);
    const base64 = await arquivoParaBase64(arquivo);
    if (modo === "audio") {
      const t = await chamar<{ transcricao: string }>("/api/imoveis/cadastro-inteligente-ia/transcrever-audio", {
        corpo: { audioBase64: base64, nomeArquivo: arquivo.name.slice(0, 120), mime: arquivo.type || "audio/ogg" },
      });
      if (!t.ok) setErro(t.erro);
      else {
        setTexto(t.dados.transcricao);
        await analisarTexto(t.dados.transcricao, "audio");
      }
    } else {
      const r = await chamar<{ imovel: Extraido; textoBase: string; mensagem: string }>(
        "/api/imoveis/cadastro-inteligente-ia/analisar",
        {
          corpo: { tipoEntrada: "matricula", arquivoBase64: base64, mime: arquivo.type },
        },
      );
      if (!r.ok) setErro(r.erro);
      else {
        setErro(null);
        setTexto(r.dados.textoBase);
        setAviso(r.dados.mensagem);
        preencher(r.dados.imovel);
      }
    }
    setOcupado(false);
  };

  const salvar = async () => {
    if (!rascunho) return;
    const n = (v: string | undefined) => (v?.trim() ? Number(v.replace(",", ".")) : undefined);
    const r = await chamar<{ codigo: string; mensagem: string }>("/api/imoveis/cadastro-inteligente-ia/salvar", {
      corpo: {
        tipo: rascunho.tipo,
        finalidades: [rascunho.finalidade],
        titulo: rascunho.titulo,
        descricao: rascunho.descricao,
        bairro: rascunho.bairro,
        cidade: rascunho.cidade,
        uf: rascunho.uf,
        ...(rascunho.enderecoPrivado ? { enderecoPrivado: rascunho.enderecoPrivado } : {}),
        precoVenda: n(rascunho.precoVenda),
        precoAluguel: n(rascunho.precoAluguel),
        quartos: n(rascunho.quartos) ?? 0,
        suites: n(rascunho.suites) ?? 0,
        vagas: n(rascunho.vagas) ?? 0,
        areaConstruida: n(rascunho.areaConstruida),
        areaTerreno: n(rascunho.areaTerreno),
        caracteristicas: (rascunho.caracteristicas ?? "")
          .split(",")
          .map((x) => x.trim())
          .filter((x) => x.length >= 2),
        origemEntrada: modo,
      },
    });
    if (!r.ok) return setErro(r.erro);
    setErro(null);
    setAviso(`${r.dados.mensagem} Código ${r.dados.codigo}.`);
    setRascunho(null);
    setTexto("");
  };

  const campo = (chave: string, rotulo: string, tipo = "text") =>
    rascunho && (
      <label key={chave}>
        {rotulo}
        {faltando.some((f) => chave.toLowerCase().includes(f.toLowerCase().replace("m2", ""))) && (
          <span className="op-selo alerta">não informado</span>
        )}
        <input
          type={tipo}
          value={rascunho[chave] ?? ""}
          onChange={(e) => setRascunho({ ...rascunho, [chave]: e.target.value })}
        />
      </label>
    );

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Cadastro de imóvel por áudio, texto ou matrícula</h1>
          <p>O que não foi dito fica em branco para você completar. O imóvel entra no acervo como rascunho.</p>
        </div>
      </div>
      {erro && <div className="op-aviso erro">{erro}</div>}
      {aviso && !erro && <div className="op-aviso ok">{aviso}</div>}

      <section className="op-cartao">
        <div className="op-acoes">
          {(["texto", "audio", "matricula"] as const).map((m) => (
            <button key={m} type="button" className={`op-botao ${modo === m ? "" : "sec"}`} onClick={() => setModo(m)}>
              {m === "texto" ? "Texto" : m === "audio" ? "Áudio do corretor" : "Matrícula (PDF/foto)"}
            </button>
          ))}
        </div>
        {modo === "texto" ? (
          <form
            className="op-form"
            onSubmit={(e) => {
              e.preventDefault();
              void analisarTexto(texto, "texto");
            }}
          >
            <label className="op-inteiro">
              Descrição do imóvel
              <textarea rows={5} required minLength={10} value={texto} onChange={(e) => setTexto(e.target.value)} />
            </label>
            <div className="op-acoes">
              <button type="submit" className="op-botao">
                Extrair campos
              </button>
            </div>
          </form>
        ) : (
          <div className="op-form">
            <label className="op-inteiro">
              {modo === "audio" ? "Arquivo de áudio (gravação do celular, WhatsApp)" : "Matrícula em PDF ou foto"}
              <input
                type="file"
                accept={modo === "audio" ? "audio/*" : "application/pdf,image/jpeg,image/png,image/webp"}
                disabled={ocupado}
                onChange={(e) => void enviarArquivo(e.target.files?.[0])}
              />
            </label>
            {ocupado && <div className="op-vazio">Processando…</div>}
            {texto && (
              <label className="op-inteiro">
                {modo === "audio" ? "Transcrição" : "Texto lido da matrícula"}
                <textarea rows={5} readOnly value={texto} />
              </label>
            )}
          </div>
        )}
      </section>

      {rascunho && (
        <section className="op-cartao">
          <h2>Revisão do rascunho</h2>
          <div className="op-form">
            <label>
              Tipo
              <select value={rascunho.tipo} onChange={(e) => setRascunho({ ...rascunho, tipo: e.target.value })}>
                <option value="">Selecione</option>
                {TIPOS.map((t) => (
                  <option key={t} value={t}>
                    {t.replace("_", " ")}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Finalidade
              <select
                value={rascunho.finalidade}
                onChange={(e) => setRascunho({ ...rascunho, finalidade: e.target.value })}
              >
                <option value="venda">Venda</option>
                <option value="aluguel">Aluguel</option>
              </select>
            </label>
            {campo("titulo", "Título do anúncio")}
            {campo("bairro", "Bairro")}
            {campo("cidade", "Cidade")}
            {campo("uf", "UF")}
            {campo("enderecoPrivado", "Endereço (só equipe)")}
            {campo("precoVenda", "Preço de venda (R$)")}
            {campo("precoAluguel", "Aluguel (R$)")}
            {campo("quartos", "Quartos", "number")}
            {campo("suites", "Suítes", "number")}
            {campo("vagas", "Vagas", "number")}
            {campo("areaConstruida", "Área construída (m²)")}
            {campo("areaTerreno", "Área do terreno (m²)")}
            {campo("caracteristicas", "Características (vírgula)")}
            <label className="op-inteiro">
              Descrição
              <textarea
                rows={4}
                value={rascunho.descricao}
                onChange={(e) => setRascunho({ ...rascunho, descricao: e.target.value })}
              />
            </label>
            <div className="op-acoes">
              <button type="button" className="op-botao" onClick={() => void salvar()}>
                Salvar como rascunho
              </button>
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default CadastroImovelIa;
