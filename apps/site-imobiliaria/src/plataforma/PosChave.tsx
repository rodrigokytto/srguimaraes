/**
 * "Casa nova, vida nova" (pós-chave): a equipe registra a entrega das chaves e a plataforma cria o checklist de
 * mudança do cliente (link público), os lembretes de manutenção e, só com consentimento do cliente, a oferta da
 * Resolve. Lembretes respeitam o limite de contato do grupo; sem configuração, a tela diz o que falta.
 */
import { useCallback, useEffect, useState } from "react";
import { chamar } from "./operacao/api";
import "./operacao/operacao.css";

type Aviso = { tipo: "erro" | "ok" | "info"; texto: string } | null;
interface Configuracao {
  consentimento: boolean;
  resolve: boolean;
  contatosGrupo: boolean;
  envioAutomatico: boolean;
}
interface Lembrete {
  id: string;
  titulo: string;
  data: string;
  enviadoEm: string | null;
  canal: string | null;
}
interface Checklist {
  id: string;
  leadId: string;
  imovelCodigo: string;
  imovelTitulo: string;
  tipoNegocio: "venda" | "locacao";
  entregaEm: string;
  itens: { id: string; titulo: string; feito: boolean }[];
  lembretes: Lembrete[];
  pedidosResolve: { protocolo: string; em: string }[];
  feitos: number;
  total: number;
  criadoEm: string;
}
interface Candidato {
  id: string;
  nome: string;
  imovelCodigo: string;
  status: string;
}
const diaBr = (d: string) => d.split("-").reverse().join("/");
const hoje = () => new Date().toLocaleDateString("sv-SE", { timeZone: "America/Cuiaba" });

export default function PosChave() {
  const [lista, setLista] = useState<Checklist[] | null>(null);
  const [cfg, setCfg] = useState<Configuracao | null>(null);
  const [candidatos, setCandidatos] = useState<Candidato[]>([]);
  const [aviso, setAviso] = useState<Aviso>(null);
  const [link, setLink] = useState<string | null>(null);
  const [form, setForm] = useState({ leadId: "", tipoNegocio: "venda", entregaEm: hoje(), vistoriaLink: "" });

  const carregar = useCallback(async () => {
    const [r, c] = await Promise.all([
      chamar<{ configuracao: Configuracao; checklists: Checklist[] }>("/api/imobiliaria/pos-chave"),
      chamar<{ leads: Candidato[] }>("/api/imobiliaria/pos-chave/candidatos"),
    ]);
    if (r.ok) {
      setLista(r.dados.checklists);
      setCfg(r.dados.configuracao);
    } else setAviso({ tipo: "erro", texto: r.erro });
    if (c.ok) setCandidatos(c.dados.leads);
  }, []);
  useEffect(() => {
    carregar();
  }, [carregar]);

  const registrar = async () => {
    setLink(null);
    const r = await chamar<{ link: string; ofertaResolve: boolean }>("/api/imobiliaria/pos-chave", {
      corpo: {
        leadId: form.leadId,
        tipoNegocio: form.tipoNegocio,
        entregaEm: form.entregaEm,
        vistoriaLink: form.vistoriaLink.trim() || undefined,
      },
    });
    if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
    setLink(r.dados.link);
    setAviso({
      tipo: "ok",
      texto: r.dados.ofertaResolve
        ? "Entrega registrada. O cliente tem consentimento: a oferta da Resolve aparece no link."
        : "Entrega registrada. Sem consentimento de compartilhamento no grupo: o link não mostra oferta da Resolve.",
    });
    carregar();
  };

  const enviarLembrete = async (c: Checklist, l: Lembrete) => {
    let canal: string | undefined;
    if (!cfg?.envioAutomatico) {
      const resp = window.prompt(
        "Envio automático não configurado. Envie pelo seu canal e informe qual foi usado (whatsapp, email, telefone, presencial):",
        "whatsapp",
      );
      if (!resp) return;
      canal = resp.trim();
    }
    const r = await chamar<{ texto: string }>(`/api/imobiliaria/pos-chave/${c.id}/lembretes/${l.id}/enviar`, {
      corpo: canal ? { canal } : {},
    });
    if (r.ok) {
      setAviso({ tipo: "ok", texto: `Lembrete registrado. Texto: ${r.dados.texto}` });
      carregar();
    } else {
      const liberado = typeof r.extra?.liberadoEm === "string" ? r.extra.liberadoEm : null;
      setAviso({
        tipo: "erro",
        texto: liberado
          ? `${r.erro} Liberado em ${new Date(liberado).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}.`
          : r.erro,
      });
    }
  };

  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Pós-chave: casa nova, vida nova</h1>
          <p>Checklist de mudança para o cliente, lembretes de manutenção e serviços da Resolve com consentimento.</p>
        </div>
      </div>
      {aviso && <div className={`op-aviso ${aviso.tipo}`}>{aviso.texto}</div>}
      {cfg && (
        <div className="op-aviso info">
          {cfg.consentimento && cfg.resolve
            ? "Oferta da Resolve: só para clientes que consentiram o compartilhamento no grupo."
            : "Oferta da Resolve desligada (consentimento ou Resolve não configurados)."}{" "}
          {cfg.contatosGrupo
            ? "Limite de contato considera todos os contatos ativos do grupo (4 em 30 dias, 48 h entre contatos)."
            : "Limite de contato conta só os lembretes desta tela (contatos do grupo não ligados)."}{" "}
          {cfg.envioAutomatico
            ? "Lembretes enviados automaticamente."
            : "Envio automático não configurado: a equipe envia e registra o canal."}
        </div>
      )}

      <section className="op-cartao">
        <h2>Registrar entrega das chaves</h2>
        <div className="op-form">
          <label>
            Negócio (lead ganho ou em proposta)
            <select value={form.leadId} onChange={(e) => setForm({ ...form, leadId: e.target.value })}>
              <option value="">Escolha…</option>
              {candidatos.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome} · {c.imovelCodigo} · {c.status}
                </option>
              ))}
            </select>
          </label>
          <label>
            Tipo
            <select value={form.tipoNegocio} onChange={(e) => setForm({ ...form, tipoNegocio: e.target.value })}>
              <option value="venda">Venda</option>
              <option value="locacao">Locação</option>
            </select>
          </label>
          <label>
            Data da entrega
            <input
              type="date"
              value={form.entregaEm}
              onChange={(e) => setForm({ ...form, entregaEm: e.target.value })}
            />
          </label>
          <label className="op-inteiro">
            Link da vistoria de entrada (opcional, https)
            <input
              value={form.vistoriaLink}
              onChange={(e) => setForm({ ...form, vistoriaLink: e.target.value })}
              placeholder="https://…"
            />
          </label>
        </div>
        {candidatos.length === 0 && (
          <div className="op-vazio">Nenhum negócio ganho ou em proposta ligado a um imóvel.</div>
        )}
        <div className="op-acoes">
          <button type="button" className="op-botao" disabled={!form.leadId} onClick={registrar}>
            Registrar entrega e gerar link
          </button>
        </div>
        {link && (
          <div className="op-aviso ok">
            Link do cliente (aparece só agora; copie e envie): <code>{link}</code>{" "}
            <button type="button" className="op-botao sec" onClick={() => navigator.clipboard.writeText(link)}>
              Copiar
            </button>
          </div>
        )}
      </section>

      <section className="op-cartao">
        <h2>Checklists criados</h2>
        {lista && lista.length === 0 && <div className="op-vazio">Nenhuma entrega registrada.</div>}
        {lista?.map((c) => (
          <div key={c.id} className="op-cartao">
            <strong>
              {c.imovelCodigo} · {c.imovelTitulo} · {c.tipoNegocio === "venda" ? "venda" : "locação"} · entrega{" "}
              {diaBr(c.entregaEm)}{" "}
              <span className={`op-selo ${c.feitos === c.total ? "bom" : "alerta"}`}>
                {c.feitos}/{c.total} itens feitos
              </span>
            </strong>
            {c.pedidosResolve.length > 0 && (
              <p>Pedidos à Resolve: {c.pedidosResolve.map((p) => p.protocolo).join(", ")}</p>
            )}
            <div className="op-tabela-rolagem">
              <table className="op-tabela">
                <thead>
                  <tr>
                    <th>Lembrete de manutenção</th>
                    <th>Data</th>
                    <th>Envio</th>
                  </tr>
                </thead>
                <tbody>
                  {c.lembretes.map((l) => (
                    <tr key={l.id}>
                      <td>{l.titulo}</td>
                      <td>{diaBr(l.data)}</td>
                      <td>
                        {l.enviadoEm ? (
                          <span className="op-selo bom">
                            enviado ({l.canal}) {new Date(l.enviadoEm).toLocaleDateString("pt-BR")}
                          </span>
                        ) : (
                          <button type="button" className="op-botao sec" onClick={() => enviarLembrete(c, l)}>
                            Enviar lembrete
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </section>
    </div>
  );
}
