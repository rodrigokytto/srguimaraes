/**
 * App do técnico da Resolve (PWA). Tudo é gravado no servidor: ordens do dia do técnico logado, a caminho,
 * início com localização, checklist, fotos, materiais, laudo, assinatura do cliente e conclusão.
 * Sem login da plataforma ou sem técnico ligado ao usuário, a tela diz isso e não mostra dado de exemplo.
 */
import { useCallback, useEffect, useRef, useState } from "react";
import { lerTokenPainel } from "../lib/api";
import {
  type OrdemResolve,
  ROTULO_FAIXA,
  ROTULO_STATUS_RESOLVE,
  resolveEquipe,
  type TecnicoResolve,
} from "../lib/resolveApi";
import { type ExecucaoResolve, type MaterialResolve, reduzirFoto, tecnicoApi } from "../lib/resolveOperacaoApi";
import "../plataforma/operacao/operacao.css";

type FotoPendente = {
  imagem: Promise<string | null>;
  tipo: "antes" | "depois" | "outro";
  legenda: string;
  envioId: string;
};

const LAUDO_VAZIO = { diagnostico: "", solucao: "", recomendacoes: "" };
const hojeLocal = () => new Date(Date.now() - 4 * 3600_000).toISOString().slice(0, 10);

function Assinatura({ aoSalvar, ocupado }: { aoSalvar: (nome: string, dataUrl: string) => void; ocupado: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const desenhando = useRef(false);
  const [nome, setNome] = useState("");
  const [vazio, setVazio] = useState(true);
  const ponto = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    return {
      x: ((e.clientX - r.left) / r.width) * e.currentTarget.width,
      y: ((e.clientY - r.top) / r.height) * e.currentTarget.height,
    };
  };
  const ctx = () => ref.current?.getContext("2d") ?? null;
  return (
    <div className="op-form">
      <label>
        Nome de quem assina
        <input value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome do cliente ou responsável" />
      </label>
      <canvas
        ref={ref}
        width={600}
        height={180}
        style={{
          width: "100%",
          height: 150,
          border: "1px dashed #94a3b8",
          borderRadius: 8,
          touchAction: "none",
          background: "#fff",
        }}
        onPointerDown={(e) => {
          const c = ctx();
          if (!c) return;
          desenhando.current = true;
          const p = ponto(e);
          c.lineWidth = 3;
          c.lineCap = "round";
          c.beginPath();
          c.moveTo(p.x, p.y);
        }}
        onPointerMove={(e) => {
          if (!desenhando.current) return;
          const c = ctx();
          if (!c) return;
          const p = ponto(e);
          c.lineTo(p.x, p.y);
          c.stroke();
          setVazio(false);
        }}
        onPointerUp={() => {
          desenhando.current = false;
        }}
        onPointerLeave={() => {
          desenhando.current = false;
        }}
      />
      <div className="op-acoes">
        <button
          type="button"
          className="op-botao sec"
          onClick={() => {
            const c = ctx();
            if (c && ref.current) c.clearRect(0, 0, ref.current.width, ref.current.height);
            setVazio(true);
          }}
        >
          Limpar
        </button>
        <button
          type="button"
          className="op-botao"
          disabled={ocupado || vazio || nome.trim().length < 2}
          onClick={() => ref.current && aoSalvar(nome.trim(), ref.current.toDataURL("image/png"))}
        >
          Gravar assinatura
        </button>
      </div>
    </div>
  );
}

function Detalhe({ protocolo, aoVoltar }: { protocolo: string; aoVoltar: () => void }) {
  const [ordem, setOrdem] = useState<OrdemResolve | null>(null);
  const [exec, setExec] = useState<ExecucaoResolve | null>(null);
  const [materiais, setMateriais] = useState<MaterialResolve[]>([]);
  const [aviso, setAviso] = useState<{ tipo: "erro" | "ok" | "info"; texto: string } | null>(null);
  const [ocupado, setOcupado] = useState(false);
  const [laudo, setLaudo] = useState(LAUDO_VAZIO);
  const laudoAlterado = useRef(false);
  const acaoEmAndamento = useRef(false);
  const [fotoPendente, setFotoPendente] = useState<FotoPendente | null>(null);
  const [tipoFoto, setTipoFoto] = useState<"antes" | "depois" | "outro">("depois");
  const [legenda, setLegenda] = useState("");
  const [material, setMaterial] = useState({ id: "", quantidade: 1 });

  const carregar = useCallback(async () => {
    const r = await tecnicoApi.detalhe(protocolo);
    if (!r.ok) return setAviso({ tipo: "erro", texto: r.erro });
    if (!r.dados.ordem || !r.dados.execucao)
      return setAviso({ tipo: "erro", texto: "A plataforma retornou uma ordem incompleta. Tente novamente." });
    setAviso((atual) => (atual?.tipo === "erro" ? null : atual));
    setOrdem(r.dados.ordem);
    setExec(r.dados.execucao);
    if (!laudoAlterado.current) setLaudo(r.dados.execucao.laudo ?? LAUDO_VAZIO);
  }, [protocolo]);
  useEffect(() => {
    carregar();
    tecnicoApi.materiais().then((r) => r.ok && setMateriais(r.dados.materiais));
  }, [carregar]);

  const executar = async (
    fn: () => Promise<{ ok: boolean; erro?: string }>,
    sucesso: string,
    confirmar?: () => void,
  ) => {
    if (acaoEmAndamento.current) return false;
    acaoEmAndamento.current = true;
    setOcupado(true);
    setAviso(null);
    try {
      const r = await fn();
      if (!r.ok) {
        setAviso({ tipo: "erro", texto: r.erro ?? "A plataforma recusou a operação. Tente novamente." });
        return false;
      }
      confirmar?.();
      setAviso({ tipo: "ok", texto: sucesso });
      await carregar();
      return true;
    } catch {
      setAviso({ tipo: "erro", texto: "Falha na comunicação com a plataforma. Confira a conexão e tente novamente." });
      return false;
    } finally {
      acaoEmAndamento.current = false;
      setOcupado(false);
    }
  };

  const alterarLaudo = (campo: keyof typeof laudo, valor: string) => {
    laudoAlterado.current = true;
    setLaudo((anterior) => ({ ...anterior, [campo]: valor }));
  };

  const voltar = () => {
    if (laudoAlterado.current && !window.confirm("O laudo tem alterações pendentes. Descartar e voltar às ordens?"))
      return;
    aoVoltar();
  };

  const enviarFoto = (foto: FotoPendente) =>
    executar(
      async () => {
        const imagem = await foto.imagem;
        if (!imagem) return { ok: false, erro: "Não foi possível ler a foto. Selecione outra imagem." };
        const resultado = await tecnicoApi.foto(protocolo, foto.tipo, imagem, foto.legenda, foto.envioId);
        return resultado.ok && !Array.isArray(resultado.dados.fotos)
          ? { ok: false, erro: "A plataforma ainda não confirmou a foto. Tente reenviar." }
          : resultado;
      },
      "Foto enviada.",
      () => {
        setFotoPendente(null);
        setLegenda("");
      },
    );

  const localizacao = () =>
    new Promise<{ latitude: number; longitude: number } | null>((resolve) => {
      if (!navigator.geolocation) return resolve(null);
      navigator.geolocation.getCurrentPosition(
        (p) => resolve({ latitude: p.coords.latitude, longitude: p.coords.longitude }),
        () => resolve(null),
        { enableHighAccuracy: true, timeout: 8000 },
      );
    });

  const verLaudo = async () => {
    const r = await fetch(`/api/resolve/tecnico/ordens/${protocolo}/laudo`, {
      headers: { authorization: `Bearer ${lerTokenPainel() ?? ""}` },
    });
    if (!r.ok) return setAviso({ tipo: "erro", texto: "Não foi possível abrir o laudo." });
    const url = URL.createObjectURL(new Blob([await r.text()], { type: "text/html" }));
    window.open(url, "_blank", "noopener");
  };

  if (!ordem || !exec)
    return (
      <div className="op-pagina">
        <button type="button" className="op-botao sec" onClick={aoVoltar}>
          ← Voltar
        </button>
        {aviso ? (
          <div className={`op-aviso ${aviso.tipo}`} role="alert">
            <p>{aviso.texto}</p>
            <button type="button" className="op-botao sec" onClick={() => void carregar()}>
              Tentar novamente
            </button>
          </div>
        ) : (
          <div className="op-vazio" role="status">
            Carregando ordem…
          </div>
        )}
      </div>
    );
  const emAndamento = ordem.status === "em_execucao";
  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>{ordem.protocolo}</h1>
          <p>
            {ROTULO_STATUS_RESOLVE[ordem.status]} · {ordem.cliente.nome} · {ordem.cliente.endereco},{" "}
            {ordem.cliente.bairro}
          </p>
        </div>
        <button type="button" className="op-botao sec" onClick={voltar} disabled={ocupado}>
          ← Minhas ordens
        </button>
      </div>
      {aviso && (
        <div className={`op-aviso ${aviso.tipo}`} role={aviso.tipo === "erro" ? "alert" : "status"}>
          {aviso.texto}
        </div>
      )}

      <section className="op-cartao">
        <h2>Serviços</h2>
        <ul>
          {ordem.itens.map((i) => (
            <li key={`${i.codigo}-${i.nome}`}>
              {i.quantidade}× {i.nome}
            </li>
          ))}
        </ul>
        {ordem.observacao && <p>Obs. do cliente: {ordem.observacao}</p>}
        <div className="op-acoes">
          <a
            className="op-botao sec"
            href={`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(`${ordem.cliente.endereco}, ${ordem.cliente.bairro}, ${ordem.cliente.cidade}`)}`}
            target="_blank"
            rel="noreferrer"
          >
            Abrir no mapa
          </a>
          {ordem.status === "agendada" && (
            <button
              type="button"
              className="op-botao"
              disabled={ocupado}
              onClick={() => executar(() => tecnicoApi.aCaminho(protocolo), "Cliente avisado: técnico a caminho.")}
            >
              Estou a caminho
            </button>
          )}
          {ordem.status === "a_caminho" && (
            <button
              type="button"
              className="op-botao"
              disabled={ocupado}
              onClick={() =>
                executar(async () => tecnicoApi.iniciar(protocolo, await localizacao()), "Atendimento iniciado.")
              }
            >
              Cheguei: iniciar atendimento
            </button>
          )}
          {ordem.status === "concluida" && (
            <button type="button" className="op-botao" onClick={verLaudo}>
              Ver laudo
            </button>
          )}
        </div>
      </section>

      <section className="op-cartao">
        <h2>Checklist</h2>
        {exec.checklist.map((c, i) => (
          <label key={c.item} style={{ display: "flex", gap: 8, alignItems: "center" }}>
            <input
              type="checkbox"
              checked={c.feito}
              disabled={!emAndamento || ocupado}
              onChange={(e) => {
                const itens = exec.checklist.map((x, j) => (j === i ? { ...x, feito: e.target.checked } : x));
                setExec({ ...exec, checklist: itens });
                executar(() => tecnicoApi.checklist(protocolo, itens), "Checklist salvo.");
              }}
            />
            {c.item}
          </label>
        ))}
      </section>

      <section className="op-cartao">
        <h2>Fotos ({exec.fotos.length}/12)</h2>
        <div className="op-grade">
          {exec.fotos.map((f) => (
            <div key={f.id} className="op-indicador">
              <strong>{f.tipo}</strong>
              <span>{f.legenda || "sem legenda"}</span>
              {emAndamento && (
                <button
                  type="button"
                  className="op-botao sec"
                  onClick={() => executar(() => tecnicoApi.removerFoto(protocolo, f.id), "Foto removida.")}
                >
                  Remover
                </button>
              )}
            </div>
          ))}
        </div>
        {emAndamento && (
          <div className="op-form">
            <label>
              Tipo
              <select value={tipoFoto} onChange={(e) => setTipoFoto(e.target.value as typeof tipoFoto)}>
                <option value="antes">Antes</option>
                <option value="depois">Depois (serviço pronto)</option>
                <option value="outro">Outro</option>
              </select>
            </label>
            <label>
              Legenda
              <input value={legenda} onChange={(e) => setLegenda(e.target.value)} maxLength={200} />
            </label>
            <label>
              Foto
              <input
                type="file"
                accept="image/*"
                capture="environment"
                disabled={ocupado}
                onChange={(e) => {
                  const arquivo = e.currentTarget.files?.[0];
                  e.currentTarget.value = "";
                  if (!arquivo) return;
                  const foto = {
                    imagem: reduzirFoto(arquivo).catch(() => null),
                    tipo: tipoFoto,
                    legenda,
                    envioId: crypto.randomUUID(),
                  };
                  setFotoPendente(foto);
                  void enviarFoto(foto);
                }}
              />
            </label>
            {fotoPendente && !ocupado && (
              <button type="button" className="op-botao sec" onClick={() => void enviarFoto(fotoPendente)}>
                Reenviar foto selecionada
              </button>
            )}
          </div>
        )}
      </section>

      <section className="op-cartao">
        <h2>Materiais usados</h2>
        {exec.materiais.length ? (
          <ul>
            {[
              ...exec.materiais
                .reduce((acc, m) => {
                  const a = acc.get(m.materialId);
                  acc.set(m.materialId, a ? { ...a, quantidade: a.quantidade + m.quantidade } : { ...m });
                  return acc;
                }, new Map<string, ExecucaoResolve["materiais"][number]>())
                .values(),
            ].map((m) => (
              <li key={m.materialId}>
                {m.quantidade} {m.unidade} · {m.nome}
              </li>
            ))}
          </ul>
        ) : (
          <div className="op-vazio">Nenhum material lançado.</div>
        )}
        {emAndamento && (
          <div className="op-form">
            <label>
              Material do almoxarifado
              <select value={material.id} onChange={(e) => setMaterial({ ...material, id: e.target.value })}>
                <option value="">Escolha…</option>
                {materiais.map((m) => (
                  <option key={m.id} value={m.id}>
                    {m.nome} (saldo {m.saldo} {m.unidade})
                  </option>
                ))}
              </select>
            </label>
            <label>
              Quantidade
              <input
                type="number"
                min={0.01}
                step="any"
                value={material.quantidade}
                onChange={(e) => setMaterial({ ...material, quantidade: Number(e.target.value) })}
              />
            </label>
            <div className="op-acoes">
              <button
                type="button"
                className="op-botao"
                disabled={ocupado || !material.id || material.quantidade <= 0}
                onClick={() =>
                  executar(
                    () => tecnicoApi.material(protocolo, material.id, material.quantidade),
                    "Material baixado do estoque.",
                  )
                }
              >
                Lançar material
              </button>
            </div>
          </div>
        )}
      </section>

      <section className="op-cartao">
        <h2>Laudo</h2>
        <div className="op-form">
          <label className="op-inteiro">
            Diagnóstico
            <textarea
              value={laudo.diagnostico}
              disabled={!emAndamento || ocupado}
              onChange={(e) => alterarLaudo("diagnostico", e.target.value)}
            />
          </label>
          <label className="op-inteiro">
            Solução aplicada
            <textarea
              value={laudo.solucao}
              disabled={!emAndamento || ocupado}
              onChange={(e) => alterarLaudo("solucao", e.target.value)}
            />
          </label>
          <label className="op-inteiro">
            Recomendações ao cliente
            <textarea
              value={laudo.recomendacoes}
              disabled={!emAndamento || ocupado}
              onChange={(e) => alterarLaudo("recomendacoes", e.target.value)}
            />
          </label>
        </div>
        {emAndamento && (
          <div className="op-acoes">
            <button
              type="button"
              className="op-botao"
              disabled={ocupado}
              onClick={() =>
                executar(
                  () => tecnicoApi.laudo(protocolo, laudo),
                  "Laudo salvo.",
                  () => {
                    laudoAlterado.current = false;
                  },
                )
              }
            >
              Salvar laudo
            </button>
          </div>
        )}
      </section>

      <section className="op-cartao">
        <h2>Assinatura do cliente</h2>
        {exec.assinatura ? (
          <div>
            <img src={exec.assinatura.dataUrl} alt="Assinatura do cliente" style={{ maxHeight: 90 }} />
            <p>
              {exec.assinatura.nome} · {new Date(exec.assinatura.em).toLocaleString("pt-BR")}
            </p>
          </div>
        ) : emAndamento ? (
          <Assinatura
            ocupado={ocupado}
            aoSalvar={(nome, dataUrl) =>
              executar(() => tecnicoApi.assinatura(protocolo, nome, dataUrl), "Assinatura gravada.")
            }
          />
        ) : (
          <div className="op-vazio">A assinatura é colhida com o atendimento em andamento.</div>
        )}
      </section>

      {emAndamento && (
        <div className="op-acoes">
          <button
            type="button"
            className="op-botao"
            disabled={ocupado}
            onClick={() => executar(() => tecnicoApi.concluir(protocolo), "Ordem concluída. Garantia registrada.")}
          >
            Concluir atendimento
          </button>
        </div>
      )}
      {exec.garantias.length > 0 && (
        <section className="op-cartao">
          <h2>Garantia</h2>
          <ul>
            {exec.garantias.map((g) => (
              <li key={g.item}>
                {g.item}: {g.dias} dias, até {g.validaAte.split("-").reverse().join("/")}
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

export default function AppTecnicoResolve() {
  const [dia, setDia] = useState(hojeLocal());
  const [tecnicoId, setTecnicoId] = useState("");
  const [tecnicos, setTecnicos] = useState<TecnicoResolve[]>([]);
  const [lista, setLista] = useState<{ chave: string; ordens: OrdemResolve[] } | null>(null);
  const [atualizando, setAtualizando] = useState(false);
  const consulta = useRef(0);
  const chave = `${dia}:${tecnicoId}`;
  const ordens = lista?.chave === chave ? lista.ordens : null;
  const [erro, setErro] = useState<{ texto: string; exigeLogin: boolean } | null>(null);
  const [aberta, setAberta] = useState<string | null>(null);

  useEffect(() => {
    resolveEquipe
      .tecnicos()
      .then((r) => {
        setTecnicos(r.tecnicos.filter((t) => t.ativo));
      })
      .catch(() => {});
  }, []);

  const carregar = useCallback(async () => {
    const versao = ++consulta.current;
    setAtualizando(true);
    setErro(null);
    try {
      const r = await tecnicoApi.ordens(dia, tecnicoId || undefined);
      if (versao !== consulta.current) return;
      if (r.ok) {
        if (Array.isArray(r.dados.ordens)) setLista({ chave, ordens: r.dados.ordens });
        else setErro({ exigeLogin: false, texto: "A plataforma retornou uma lista incompleta. Tente novamente." });
      } else {
        const exigeLogin = r.status === 401;
        if (exigeLogin || r.status === 403) setLista(null);
        setErro({ exigeLogin, texto: exigeLogin ? "Entre na plataforma com o seu usuário de técnico." : r.erro });
      }
    } catch {
      if (versao === consulta.current)
        setErro({ texto: "Confira sua conexão para atualizar as ordens.", exigeLogin: false });
    } finally {
      if (versao === consulta.current) setAtualizando(false);
    }
  }, [chave, dia, tecnicoId]);
  useEffect(() => {
    if (aberta) return;
    void carregar();
    return () => {
      consulta.current++;
    };
  }, [carregar, aberta]);

  if (aberta) return <Detalhe protocolo={aberta} aoVoltar={() => setAberta(null)} />;
  return (
    <div className="op-pagina">
      <div className="op-topo">
        <div>
          <h1>Resolve · App do técnico</h1>
          <p>Suas ordens agendadas. Tudo o que você registra aqui fica gravado na ordem.</p>
        </div>
        <div className="op-form">
          {tecnicos.length > 0 && (
            <label>
              Técnico
              <select value={tecnicoId} onChange={(e) => setTecnicoId(e.target.value)}>
                <option value="">Todos os técnicos</option>
                {tecnicos.map((t) => (
                  <option key={t.id} value={t.id}>
                    {t.nome}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label>
            Dia
            <input type="date" value={dia} onChange={(e) => setDia(e.target.value)} />
          </label>
          <button type="button" className="op-botao sec" onClick={() => void carregar()} disabled={atualizando}>
            {atualizando ? "Atualizando…" : "Atualizar ordens"}
          </button>
        </div>
      </div>
      {erro && (
        <div
          className="op-aviso erro"
          role="alert"
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            flexWrap: "wrap",
          }}
        >
          <span>
            {erro.texto}
            {ordens ? " A última lista carregada continua visível." : ""}
          </span>
          {erro.exigeLogin ? (
            <a href="/painel" className="op-botao sec" style={{ textDecoration: "none", display: "inline-block" }}>
              Entrar
            </a>
          ) : (
            <button type="button" className="op-botao sec" onClick={() => void carregar()}>
              Tentar novamente
            </button>
          )}
        </div>
      )}
      {atualizando && !ordens && (
        <div className="op-vazio" role="status">
          Carregando ordens…
        </div>
      )}
      {!atualizando && ordens && ordens.length === 0 && <div className="op-vazio">Nenhuma ordem para este dia.</div>}
      {ordens?.map((o) => (
        <button
          key={o.protocolo}
          type="button"
          className="op-cartao"
          style={{ textAlign: "left", cursor: "pointer" }}
          onClick={() => setAberta(o.protocolo)}
        >
          <strong>
            {o.protocolo} · {ROTULO_STATUS_RESOLVE[o.status]}
          </strong>
          <span>
            {o.agendamento
              ? `${o.agendamento.data.split("-").reverse().join("/")} · ${ROTULO_FAIXA[o.agendamento.faixa]}`
              : ""}{" "}
            · {o.cliente.bairro}
          </span>
          <span>{o.itens.map((i) => i.nome).join(", ")}</span>
        </button>
      ))}
    </div>
  );
}
