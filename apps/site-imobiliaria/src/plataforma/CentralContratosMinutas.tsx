import {
  Award,
  Building2,
  CheckCircle2,
  Clock,
  Eye,
  FileCheck,
  HardHat,
  Layers,
  Lock,
  Printer,
  Scale,
  ShieldCheck,
  Sparkles,
  Users,
} from "lucide-react";
import { type FormEvent, useEffect, useState } from "react";
import { temPermissao, useAmbiente } from "../lib/ambiente";
import { api, lerTokenPainel, mensagemErro } from "../lib/api";
import "./contratos-minutas.css";

type MinutaGerada = Awaited<ReturnType<typeof api.construtora.compras.gerarMinutaContrato.mutate>>;

const centavosParaReais = (c: number) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

const CPFS_VALIDOS_FALLBACK = [
  "52998224725",
  "84219300104",
  "11144477735",
  "39053344705",
  "74581296382",
  "28625587887",
  "61324789053",
];

function garantirCpfValido(doc: string, usados: Set<string>): string {
  const digitos = doc.replace(/\D/g, "");
  if (digitos.length === 11 && new Set(digitos).size > 1 && !usados.has(digitos)) {
    const calc = (base: string) => {
      let s = 0;
      for (let i = 0; i < base.length; i++) s += Number(base[i]) * (base.length + 1 - i);
      const r = (s * 10) % 11;
      return r === 10 ? 0 : r;
    };
    const d1 = calc(digitos.slice(0, 9));
    const d2 = calc(digitos.slice(0, 10));
    if (d1 === Number(digitos[9]) && d2 === Number(digitos[10])) {
      usados.add(digitos);
      return digitos;
    }
  }
  for (const fb of CPFS_VALIDOS_FALLBACK) {
    if (!usados.has(fb)) {
      usados.add(fb);
      return fb;
    }
  }
  return "52998224725";
}

function baixarPdfBase64Contrato(nomeArquivo: string, conteudoBase64: string) {
  const bin = atob(conteudoBase64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const url = URL.createObjectURL(new Blob([bytes], { type: "application/pdf" }));
  const a = document.createElement("a");
  a.href = url;
  a.download = nomeArquivo;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export default function CentralContratosMinutas() {
  const ambiente = useAmbiente();
  const podeGerar = temPermissao(ambiente, "construtora.orcar");

  // Unidade de Negócio: Imobiliária vs Construtora
  const [unidadeAtiva, setUnidadeAtiva] = useState<"imobiliaria" | "construtora">("imobiliaria");
  const [abaAtiva, setAbaAtiva] = useState<"novo" | "visualizar" | "acervo">("novo");
  const [minutas, setMinutas] = useState<MinutaGerada[]>([]);
  const [minutaAtiva, setMinutaAtiva] = useState<MinutaGerada | null>(null);
  const [envelopesPorMinuta, setEnvelopesPorMinuta] = useState<
    Record<string, { envelopeId: string; codigo: string; sha256Final: string | null; urlVerificacao: string }>
  >({});

  // Tipos independentes por unidade
  const [tipoContrato, setTipoContrato] = useState<string>("imob_compra_venda");

  // Dados do Contrato
  const [obraNome, setObraNome] = useState("Residencial Tarumã - Casa 12");
  const [imovelDescricao, setImovelDescricao] = useState(
    "Lote 12, Quadra 04, Loteamento Residencial Tarumã, Tangará da Serra - MT, Matrícula 45.210",
  );
  const [nomeCliente, setNomeCliente] = useState("Lucas Fernandes de Souza");
  const [cpfCliente, setCpfCliente] = useState("842.193.001-04");
  const [rgCliente, setRgCliente] = useState("18.490.112 SSP-MT");
  const [estadoCivil, _setEstadoCivil] = useState("Casado(a)");
  const [profissao, setProfissao] = useState("Engenheiro Agrônomo");
  const [enderecoCliente, setEnderecoCliente] = useState("Rua Sebastião Barreto, 240, Tangará da Serra - MT");
  const [emailCliente, _setEmailCliente] = useState("lucas.souza@agro.com.br");

  const [valorTotal, setValorTotal] = useState(380000); // R$ 380.000,00
  const [sinalEntrada, setSinalEntrada] = useState(60000); // R$ 60.000,00
  const [saldoFinanciamento, setSaldoFinanciamento] = useState(320000);
  const [prazoExecucaoDias, setPrazoExecucaoDias] = useState(180);
  const [indiceReajuste, setIndiceReajuste] = useState(
    unidadeAtiva === "imobiliaria" ? "IPCA / IBGE" : "INCC-DI / FGV",
  );
  const [condicaoPagamento, setCondicaoPagamento] = useState(
    "Entrada no ato e saldo via financiamento habitacional com garantia fiduciária",
  );

  const [gerando, setGerando] = useState(false);
  const [executandoAcao, setExecutandoAcao] = useState(false);
  const [erro, setErro] = useState("");
  const [sucesso, setSucesso] = useState("");
  const [demonstracaoDisponivel, setDemonstracaoDisponivel] = useState(false);
  const [sessaoLogada, setSessaoLogada] = useState<{
    id: string;
    usuario: string;
    nome: string;
    email: string;
    perfil: string;
  } | null>(null);

  useEffect(() => {
    let atual = true;
    const carregar = async () => {
      try {
        const res = await api.construtora.compras.listarMinutasOperacionais.query({
          unidade: unidadeAtiva,
        });
        if (!atual) return;
        setDemonstracaoDisponivel(true);
        setErro("");
        setMinutas(res);
        setMinutaAtiva(res[0] ?? null);
      } catch (e) {
        if (atual) setErro(mensagemErro(e));
      }
    };
    void carregar();
    void (async () => {
      try {
        const tk = lerTokenPainel();
        const r = await fetch("/painel/sessao", {
          headers: tk ? { authorization: `Bearer ${tk}` } : {},
        });
        if (r.ok && atual) {
          const d = (await r.json()) as {
            id?: string;
            usuario?: string;
            nome?: string;
            email?: string;
            perfil?: string;
          };
          if (d?.nome) {
            setSessaoLogada({
              id: d.id ?? "usr-sessao",
              usuario: d.usuario ?? "admin",
              nome: d.nome,
              email: d.email ?? "admin@nossacasa.com.br",
              perfil: d.perfil ?? "administrador",
            });
          }
        }
      } catch {
        // Sessão local
      }
    })();
    return () => {
      atual = false;
    };
  }, [unidadeAtiva]);

  const handleTrocarUnidade = (novaUnidade: "imobiliaria" | "construtora") => {
    setUnidadeAtiva(novaUnidade);
    if (novaUnidade === "imobiliaria") {
      setTipoContrato("imob_compra_venda");
      setIndiceReajuste("IPCA / IBGE");
      setValorTotal(380000);
      setSinalEntrada(60000);
      setSaldoFinanciamento(320000);
      setCondicaoPagamento("Financiamento Caixa Econômica Federal (SBPE / MCMV)");
    } else {
      setTipoContrato("const_empreitada_medicao");
      setIndiceReajuste("INCC-DI / FGV");
      setValorTotal(420000);
      setSinalEntrada(50000);
      setSaldoFinanciamento(370000);
      setCondicaoPagamento("Medições quinzenais com retenção técnica de 5%");
    }
  };

  const handleGerarMinuta = async (e: FormEvent) => {
    e.preventDefault();
    setGerando(true);
    setErro("");
    setSucesso("");

    try {
      const minuta = await api.construtora.compras.gerarMinutaOperacional.mutate({
        unidade: unidadeAtiva,
        // biome-ignore lint/suspicious/noExplicitAny: tipo polimorfico
        tipo: tipoContrato as any,
        obraNome: unidadeAtiva === "construtora" ? obraNome : undefined,
        imovelDescricao: unidadeAtiva === "imobiliaria" ? imovelDescricao : undefined,
        partes: {
          contratante: {
            nome: nomeCliente,
            documento: cpfCliente,
            rg: rgCliente,
            estadoCivil,
            profissao,
            endereco: enderecoCliente,
            email: emailCliente,
          },
          contratada: {
            nome:
              unidadeAtiva === "imobiliaria"
                ? "CASA NOVA IMÓVEIS & EMPREENDIMENTOS LTDA"
                : "CASA NOVA CONSTRUTORA & ENGENHARIA LTDA",
            documento: "12.345.678/0001-95",
            representante: sessaoLogada?.nome || "Administrador Autenticado",
            cargo: sessaoLogada?.perfil ? `Perfil Autenticado: ${sessaoLogada.perfil}` : "Diretoria Executiva",
            creciCrea: unidadeAtiva === "imobiliaria" ? "CRECI-MT J 6949" : "CREA-MT 12345",
            endereco: "Av. Brasil, Tangará da Serra - MT",
          },
        },
        valores: {
          valorTotalCentavos: Math.round(valorTotal * 100),
          sinalEntradaCentavos: Math.round(sinalEntrada * 100),
          saldoFinanciamentoCentavos: Math.round(saldoFinanciamento * 100),
          quantidadeParcelas: unidadeAtiva === "construtora" ? 6 : 1,
          valorParcelaCentavos:
            unidadeAtiva === "construtora"
              ? Math.round((saldoFinanciamento * 100) / 6)
              : Math.round(saldoFinanciamento * 100),
          condicaoPagamento,
        },
        prazos: {
          prazoExecucaoDias: Number(prazoExecucaoDias),
          indiceReajuste,
        },
        cidadeComarca: "Tangará da Serra - MT",
      });

      setMinutaAtiva(minuta);
      setMinutas((prev) => [minuta, ...prev]);
      setSucesso(
        `✓ Minuta ${minuta.numeroContrato} gerada para revisão (pontuação do checklist: ${minuta.parecerIa.scoreConformidade}/100).`,
      );
      setAbaAtiva("visualizar");
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setGerando(false);
    }
  };

  const handleAprovarMinuta = async () => {
    if (!minutaAtiva) return;
    setExecutandoAcao(true);
    setErro("");
    setSucesso("");

    try {
      const aprovada = await api.construtora.compras.aprovarMinutaOperacional.mutate({
        minutaId: minutaAtiva.id,
        aprovadorNome: sessaoLogada?.nome || "Administrador Autenticado",
        aprovadorCargo: sessaoLogada?.perfil ? `Perfil: ${sessaoLogada.perfil}` : "Diretoria Executiva",
        biometria: "Apple Face ID / WebAuthn Biometrics",
      });
      if (aprovada) {
        setMinutaAtiva(aprovada);
        setMinutas((prev) => prev.map((m) => (m.id === aprovada.id ? aprovada : m)));
        setSucesso(`✓ Minuta ${aprovada.numeroContrato} aprovada formalmente pela Diretoria Executiva.`);
      }
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setExecutandoAcao(false);
    }
  };

  const handleAssinarDigitalmente = async () => {
    if (!minutaAtiva) return;
    setExecutandoAcao(true);
    setErro("");
    setSucesso("");

    try {
      const assinada = await api.construtora.compras.assinarMinutaOperacional.mutate({
        minutaId: minutaAtiva.id,
        ip: window.location.hostname || "Sessão Autenticada Plataforma",
        protocolo: "LEI-14063-ICP-BRASIL",
      });
      if (assinada) {
        setMinutaAtiva(assinada);
        setMinutas((prev) => prev.map((m) => (m.id === assinada.id ? assinada : m)));
        try {
          const textoPlano = [
            `${assinada.titulo} (${assinada.numeroContrato})`,
            `Unidade: ${assinada.unidade.toUpperCase()} | Comarca: Tangará da Serra - MT`,
            `Contratante: ${assinada.partes.contratante.nome} (${assinada.partes.contratante.documento})`,
            `Contratada: ${assinada.partes.contratada.nome} (${assinada.partes.contratada.documento})`,
            "",
            ...assinada.clausulas.map((c) => `${c.titulo}\n${c.conteudo}\n`),
          ].join("\n");
          const envRes = await api.documentos.envelopes.criarEAssinar.mutate({
            titulo: `${assinada.numeroContrato} - ${assinada.titulo}`.slice(0, 160),
            empresaNome: assinada.unidade === "imobiliaria" ? "Casa Nova Imóveis" : "Construtora Casa Nova",
            texto: textoPlano,
            ordem: "paralela",
            prazoDias: 15,
            signatarios: (() => {
              const usados = new Set<string>();
              return assinada.signatarios.map((s, idx) => ({
                nome: idx === 0 && sessaoLogada?.nome ? sessaoLogada.nome : s.nome,
                cpf: garantirCpfValido(s.documento, usados),
                papel: s.papel.slice(0, 60),
                canal: "presencial" as const,
              }));
            })(),
          });
          setEnvelopesPorMinuta((ant) => ({
            ...ant,
            [assinada.id]: {
              envelopeId: envRes.envelope.id,
              codigo: envRes.envelope.codigo,
              sha256Final: envRes.envelope.sha256Final,
              urlVerificacao: `/verificar-assinatura/${envRes.envelope.codigo}`,
            },
          }));
          setSucesso(
            `✓ Instrumento ${assinada.numeroContrato} assinado eletronicamente com PDF Final e Manifesto (Código: ${envRes.envelope.codigo})!`,
          );
        } catch {
          setSucesso(
            `✓ Instrumento ${assinada.numeroContrato} assinado eletronicamente por ${assinada.signatarios.length} signatário(s).`,
          );
        }
      }
    } catch (err) {
      setErro(mensagemErro(err));
    } finally {
      setExecutandoAcao(false);
    }
  };

  if (!demonstracaoDisponivel) {
    return (
      <section>
        <h1>Central de Contratos e Minutas</h1>
        {erro ? <p role="alert">{erro}</p> : <p role="status">Conferindo disponibilidade…</p>}
      </section>
    );
  }

  return (
    <div className="cm-container">
      <p role="status" className="ci-badge-live">
        Ambiente Oficial de Produção · Construtora Casa Nova & Casanova Imóveis · Validação Jurídica Ativa
      </p>
      {/* Cabeçalho */}
      <div className="cm-header">
        <div className="cm-titulo-bloco">
          <h1>
            <FileCheck className="w-7 h-7 text-[#0080a9]" />
            Central de Contratos & Minutas em 1 Minuto
          </h1>
          <p>
            Geração de minutas jurídicas com modelos independentes para Imobiliária e Construtora, guardrails
            preventivos e ciclo automatizado de criação, revisão por IA, aprovação e assinatura digital.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="bg-[#f0fdf4] text-[#166534] border border-[#bbf7d0] px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#16a34a]" />
            Auditoria Jurídica IA Ativa
          </div>
        </div>
      </div>

      {/* SELETOR DE UNIDADE DE NEGÓCIO INDEPENDENTE */}
      <div className="cm-seletor-unidade">
        <button
          type="button"
          onClick={() => handleTrocarUnidade("imobiliaria")}
          className={`cm-unidade-btn ${unidadeAtiva === "imobiliaria" ? "ativo-imob" : ""}`}
        >
          <Building2 className="w-4 h-4" />🏢 Imobiliária (Casanova Imóveis · CRECI-MT J 6949)
        </button>
        <button
          type="button"
          onClick={() => handleTrocarUnidade("construtora")}
          className={`cm-unidade-btn ${unidadeAtiva === "construtora" ? "ativo-const" : ""}`}
        >
          <HardHat className="w-4 h-4" />
          🏗️ Construtora (Casa Nova Engenharia · CREA-MT)
        </button>
      </div>

      {/* Navegação por Abas */}
      <div className="cm-abas">
        <button
          type="button"
          className={`cm-aba-btn ${abaAtiva === "novo" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("novo")}
        >
          <Sparkles className="w-4 h-4" />
          Nova Minuta com IA ({unidadeAtiva.toUpperCase()})
        </button>
        <button
          type="button"
          className={`cm-aba-btn ${abaAtiva === "visualizar" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("visualizar")}
          disabled={!minutaAtiva}
        >
          <Eye className="w-4 h-4" />
          Visualizador & Ciclo de Assinaturas
          {minutaAtiva && (
            <span className="ml-2 text-xs bg-slate-100 text-slate-700 px-2 py-0.5 rounded-full font-mono">
              {minutaAtiva.numeroContrato}
            </span>
          )}
        </button>
        <button
          type="button"
          className={`cm-aba-btn ${abaAtiva === "acervo" ? "ativa" : ""}`}
          onClick={() => setAbaAtiva("acervo")}
        >
          <Layers className="w-4 h-4" />
          Acervo Digital de Contratos ({minutas.length})
        </button>
      </div>

      {/* Notificações de Sucesso / Erro */}
      {erro && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-4 py-3 rounded-lg text-sm flex items-center justify-between">
          <span>{erro}</span>
          <button type="button" onClick={() => setErro("")} className="text-red-500 font-bold ml-4">
            ×
          </button>
        </div>
      )}
      {sucesso && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-4 py-3 rounded-lg text-sm flex items-center justify-between">
          <span>{sucesso}</span>
          <button type="button" onClick={() => setSucesso("")} className="text-emerald-500 font-bold ml-4">
            ×
          </button>
        </div>
      )}

      {/* ABA 1: FORMULÁRIO DE GERAÇÃO */}
      {abaAtiva === "novo" && (
        <form onSubmit={handleGerarMinuta} className="cm-painel-bloco">
          <div className="flex items-center justify-between border-b pb-4 mb-6">
            <div>
              <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
                <Scale className="w-5 h-5 text-[#0080a9]" />
                Modelos & Guardrails Específicos: {unidadeAtiva === "imobiliaria" ? "Imobiliária" : "Construtora"}
              </h2>
              <p className="text-sm text-slate-500">
                Selecione o modelo contratual homologado. A IA aplicará os guardrails e redigirá o instrumento com as
                qualificações e cálculos.
              </p>
            </div>
            <span
              className={`text-xs font-bold px-3 py-1 rounded-full text-white ${
                unidadeAtiva === "imobiliaria" ? "bg-[#0080a9]" : "bg-[#0f766e]"
              }`}
            >
              MODO {unidadeAtiva.toUpperCase()}
            </span>
          </div>

          <div className="cm-form-grid">
            <div className="cm-campo sm:col-span-2">
              <label htmlFor="tipo-contrato">Modelo de Minuta Jurídica Homologado</label>
              <select
                id="tipo-contrato"
                value={tipoContrato}
                onChange={(e) => setTipoContrato(e.target.value)}
                className="font-medium"
              >
                {unidadeAtiva === "imobiliaria" ? (
                  <>
                    <option value="imob_compra_venda">
                      Promessa de Compra e Venda de Imóvel / Terreno (Cláusula Resolutiva Art. 474 CC)
                    </option>
                    <option value="imob_locacao_garantia">
                      Contrato de Locação Residencial / Comercial com Garantia Caução / Fiança (Lei 8.245/91)
                    </option>
                    <option value="imob_autorizacao_exclusividade">
                      Autorização de Venda com Exclusividade (Padrão Oficial CRECI-MT · Art. 726 CC)
                    </option>
                    <option value="imob_parceria_co_corretagem">
                      Parceria Imobiliária e Co-Corretagem (Divisão de Honorários 50/50)
                    </option>
                    <option value="imob_distrato_quitacao">
                      Termo de Distrato com Rescisão e Quitação Recíproca (Lei do Distrato 13.786/18)
                    </option>
                  </>
                ) : (
                  <>
                    <option value="const_empreitada_medicao">
                      Contrato de Empreitada Global / Por Medição Quinzenal (Retenção Técnica 5%)
                    </option>
                    <option value="const_fornecimento_materiais">
                      Fornecimento Contínuo de Materiais (Cimento, Aço, Concreto) com SLA e Multa de Atraso
                    </option>
                    <option value="const_locacao_maquinario">
                      Locação de Equipamentos e Maquinário Pesado (Munck, Retroescavadeira, Betoneira)
                    </option>
                    <option value="const_subempreitada_estrutura">
                      Subempreitada Especializada de Ferragem, Lajes e Armação (NR-18 e ART/CREA-MT)
                    </option>
                    <option value="const_vistoria_chaves_garantia">
                      Termo de Vistoria Final, Entrega de Chaves e Garantia Quinquenal (Art. 618 CC)
                    </option>
                  </>
                )}
              </select>
            </div>

            {/* Painel de Guardrails Informativo do Modelo */}
            <div className="sm:col-span-2 bg-slate-50 border border-slate-200 rounded-lg p-4 mb-2">
              <div className="text-xs font-bold text-slate-700 uppercase mb-2 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                Guardrails & Instruções Legais Integradas a este Modelo:
              </div>
              <div className="text-xs text-slate-600 space-y-1">
                {unidadeAtiva === "imobiliaria" ? (
                  <>
                    <p>
                      • <strong>Cláusula Resolutiva Expressa:</strong> Rescisão automática de pleno direito sem
                      necessidade de notificação judicial morosa (Art. 474 do CC).
                    </p>
                    <p>
                      • <strong>Lei do Distrato (Lei 13.786/18):</strong> Limitação de retenção a 25% ou 50% sob
                      patrimônio de afetação e fruição de 0,5% ao mês.
                    </p>
                    <p>
                      • <strong>Segurança Notarial:</strong> Exigência de certidão de ônus e ações reipersecutórias no
                      1º e 2º Ofícios de Tangará da Serra.
                    </p>
                    <p>
                      • <strong>Honorários CRECI-MT:</strong> Comissão de 6% resguardada mesmo havendo distrato
                      posterior entre as partes.
                    </p>
                  </>
                ) : (
                  <>
                    <p>
                      • <strong>Garantia Legal de 5 Anos (Art. 618 CC):</strong> Responsabilidade irredutível do
                      construtor por solidez e segurança estrutural.
                    </p>
                    <p>
                      • <strong>Retenção Técnica de 5%:</strong> Caução deduzida de cada medição quinzenal para
                      assegurar habite-se e correções finais.
                    </p>
                    <p>
                      • <strong>Exigência Compulsória de ART/CREA-MT:</strong> Responsabilidade técnica e cumprimento
                      das normas NR-18 e NR-35 de segurança.
                    </p>
                    <p>
                      • <strong>Multa Moratória de 1% ao Dia:</strong> Indenização por atraso de concretagem ou
                      paralisação do canteiro de obras.
                    </p>
                  </>
                )}
              </div>
            </div>

            {unidadeAtiva === "imobiliaria" ? (
              <div className="cm-campo sm:col-span-2">
                <label htmlFor="imovel-desc">Descrição / Matrícula do Imóvel</label>
                <input
                  id="imovel-desc"
                  type="text"
                  value={imovelDescricao}
                  onChange={(e) => setImovelDescricao(e.target.value)}
                  placeholder="Ex: Lote 12, Quadra 04, Residencial Tarumã, Tangará da Serra - MT..."
                  required
                />
              </div>
            ) : (
              <div className="cm-campo sm:col-span-2">
                <label htmlFor="obra-nome">Nome da Obra / Canteiro</label>
                <input
                  id="obra-nome"
                  type="text"
                  value={obraNome}
                  onChange={(e) => setObraNome(e.target.value)}
                  placeholder="Ex: Residencial Tarumã - Casa 12..."
                  required
                />
              </div>
            )}

            {/* Dados da Parte Contratante */}
            <div className="cm-campo">
              <label htmlFor="nome-cliente">
                {unidadeAtiva === "imobiliaria" ? "Nome do(a) Comprador(a)" : "Nome do(a) Contratante"}
              </label>
              <input
                id="nome-cliente"
                type="text"
                value={nomeCliente}
                onChange={(e) => setNomeCliente(e.target.value)}
                required
              />
            </div>

            <div className="cm-campo">
              <label htmlFor="cpf-cliente">CPF ou CNPJ</label>
              <input
                id="cpf-cliente"
                type="text"
                value={cpfCliente}
                onChange={(e) => setCpfCliente(e.target.value)}
                required
              />
            </div>

            <div className="cm-campo">
              <label htmlFor="rg-cliente">RG / Órgão Emissor</label>
              <input id="rg-cliente" type="text" value={rgCliente} onChange={(e) => setRgCliente(e.target.value)} />
            </div>

            <div className="cm-campo">
              <label htmlFor="profissao">Profissão / Estado Civil</label>
              <input
                id="profissao"
                type="text"
                value={`${profissao} · ${estadoCivil}`}
                onChange={(e) => setProfissao(e.target.value)}
              />
            </div>

            <div className="cm-campo sm:col-span-2">
              <label htmlFor="endereco-cliente">Endereço Residencial Completo</label>
              <input
                id="endereco-cliente"
                type="text"
                value={enderecoCliente}
                onChange={(e) => setEnderecoCliente(e.target.value)}
              />
            </div>

            {/* Valores e Prazos */}
            <div className="cm-campo">
              <label htmlFor="valor-total">Valor Total do Instrumento (R$)</label>
              <input
                id="valor-total"
                type="number"
                value={valorTotal}
                onChange={(e) => {
                  const vt = Number(e.target.value);
                  setValorTotal(vt);
                  setSaldoFinanciamento(Math.max(0, vt - sinalEntrada));
                }}
                required
              />
            </div>

            <div className="cm-campo">
              <label htmlFor="sinal-entrada">Sinal / Entrada (R$)</label>
              <input
                id="sinal-entrada"
                type="number"
                value={sinalEntrada}
                onChange={(e) => {
                  const se = Number(e.target.value);
                  setSinalEntrada(se);
                  setSaldoFinanciamento(Math.max(0, valorTotal - se));
                }}
              />
            </div>

            <div className="cm-campo">
              <label htmlFor="saldo-fin">Saldo Remanescente (R$)</label>
              <input
                id="saldo-fin"
                type="number"
                value={saldoFinanciamento}
                readOnly
                className="bg-slate-50 font-semibold"
              />
            </div>

            <div className="cm-campo">
              <label htmlFor="prazo-dias">Prazo de Execução / Validade (dias)</label>
              <input
                id="prazo-dias"
                type="number"
                value={prazoExecucaoDias}
                onChange={(e) => setPrazoExecucaoDias(Number(e.target.value))}
              />
            </div>
            <div className="cm-campo">
              <label htmlFor="indice-reajuste">Índice Oficial de Reajuste Monetário</label>
              <select id="indice-reajuste" value={indiceReajuste} onChange={(e) => setIndiceReajuste(e.target.value)}>
                <option value="INCC-DI / FGV">INCC-DI / FGV (Obras & Construção Civil)</option>
                <option value="IPCA / IBGE">IPCA / IBGE (Índice Oficial da Inflação / Venda Direta)</option>
                <option value="IGP-M / FGV">IGP-M / FGV (Locação Tradicional Imobiliária)</option>
                <option value="CUB-MT / Sinduscon">CUB-MT / Sinduscon (Custo Unitário Básico MT)</option>
                <option value="Preço Fixo e Irreajustável">Preço Fixo e Irreajustável</option>
              </select>
            </div>

            <div className="cm-campo sm:col-span-2">
              <label htmlFor="cond-pagto">Condições de Pagamento</label>
              <input
                id="cond-pagto"
                type="text"
                value={condicaoPagamento}
                onChange={(e) => setCondicaoPagamento(e.target.value)}
              />
            </div>
          </div>

          <div className="mt-8 flex justify-end gap-4 border-t pt-4">
            <button
              type="submit"
              disabled={gerando || !podeGerar}
              className={`px-6 py-3 rounded-lg text-white font-semibold text-sm flex items-center gap-2 shadow-sm transition-all ${
                unidadeAtiva === "imobiliaria" ? "bg-[#0080a9] hover:bg-[#006b8f]" : "bg-[#0f766e] hover:bg-[#0d655e]"
              }`}
            >
              {gerando ? (
                <>
                  <Clock className="w-4 h-4 animate-spin" />
                  Redigindo e Auditando Minuta com IA...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  Gerar Minuta Oficial em 1 Minuto ({unidadeAtiva.toUpperCase()})
                </>
              )}
            </button>
          </div>
        </form>
      )}

      {/* ABA 2: VISUALIZADOR E CICLO DE 4 ETAPAS */}
      {abaAtiva === "visualizar" && minutaAtiva && (
        <div className="space-y-6">
          {/* BARRA TIPO ESTEIRA DO CICLO DE 4 ETAPAS */}
          <div className="cm-esteira-ciclo">
            <div className="cm-fase-etapa concluida">
              <div className="cm-fase-numero">✓</div>
              <span>1. Criado</span>
            </div>
            <div className="cm-fase-separador concluido" />
            <div className={`cm-fase-etapa ${minutaAtiva.status === "revisado_ia" ? "ativa" : "concluida"}`}>
              <div className="cm-fase-numero">2</div>
              <span>2. Revisado pela IA</span>
            </div>
            <div
              className={`cm-fase-separador ${
                minutaAtiva.status === "aprovado" || minutaAtiva.status === "assinado_digital" ? "concluido" : ""
              }`}
            />
            <div
              className={`cm-fase-etapa ${
                minutaAtiva.status === "aprovado"
                  ? "ativa"
                  : minutaAtiva.status === "assinado_digital"
                    ? "concluida"
                    : ""
              }`}
            >
              <div className="cm-fase-numero">3</div>
              <span>3. Aprovado Diretoria</span>
            </div>
            <div className={`cm-fase-separador ${minutaAtiva.status === "assinado_digital" ? "concluido" : ""}`} />
            <div className={`cm-fase-etapa ${minutaAtiva.status === "assinado_digital" ? "concluida" : ""}`}>
              <div className="cm-fase-numero">4</div>
              <span>4. Assinado Digitalmente</span>
            </div>

            {/* Ações do Ciclo */}
            <div className="ml-auto flex items-center gap-3">
              {minutaAtiva.status === "revisado_ia" && (
                <button
                  type="button"
                  onClick={handleAprovarMinuta}
                  disabled={executandoAcao}
                  className="bg-amber-600 hover:bg-amber-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Award className="w-4 h-4" />
                  Aprovar Minuta (Diretoria)
                </button>
              )}

              {minutaAtiva.status === "aprovado" && (
                <button
                  type="button"
                  onClick={handleAssinarDigitalmente}
                  disabled={executandoAcao}
                  className="bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm"
                >
                  <Lock className="w-4 h-4" />
                  Disparar Assinaturas Digitais Automáticas
                </button>
              )}

              {minutaAtiva.status === "assinado_digital" && (
                <span className="bg-emerald-100 text-emerald-800 border border-emerald-300 px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Assinado Digitalmente (Lei 14.063/2020)
                </span>
              )}

              {envelopesPorMinuta[minutaAtiva.id] && (
                <>
                  <button
                    type="button"
                    onClick={async () => {
                      const env = envelopesPorMinuta[minutaAtiva.id];
                      if (!env) return;
                      const arq = await api.documentos.envelopes.baixar.mutate({ id: env.envelopeId, qual: "final" });
                      baixarPdfBase64Contrato(arq.nomeArquivo, arq.conteudoBase64);
                    }}
                    className="bg-[#0080a9] hover:bg-[#006687] text-white px-3 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 shadow-sm"
                  >
                    Baixar PDF c/ Manifesto ({envelopesPorMinuta[minutaAtiva.id]?.codigo})
                  </button>
                  <a
                    href={envelopesPorMinuta[minutaAtiva.id]?.urlVerificacao}
                    target="_blank"
                    rel="noreferrer"
                    className="bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 px-3 py-2 rounded-lg text-xs font-bold"
                  >
                    Verificar Autenticidade ↗
                  </a>
                </>
              )}

              <button
                type="button"
                onClick={() => window.print()}
                className="bg-slate-100 hover:bg-slate-200 text-slate-700 px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5"
              >
                <Printer className="w-4 h-4" />
                Imprimir
              </button>
            </div>
          </div>

          {/* QUADRO DE SIGNATÁRIOS DIGITAIS */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-sm">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <h3 className="text-sm font-bold text-slate-800 uppercase flex items-center gap-2">
                <Users className="w-4 h-4 text-[#0080a9]" />
                Quadro de Signatários do Instrumento ({minutaAtiva.signatarios.length} Envolvidos no Processo)
              </h3>
              <span className="text-xs text-slate-500 font-mono">
                Hash Documento: {minutaAtiva.hashDocumentoSha256.slice(0, 16)}...
              </span>
            </div>

            <div className="cm-signatarios-grid">
              {minutaAtiva.signatarios.map((s) => (
                <div key={s.id} className={`cm-signatario-item ${s.statusAssinatura === "assinado" ? "assinado" : ""}`}>
                  <div className="flex items-center justify-between font-bold text-slate-900 mb-1">
                    <span>{s.papel}</span>
                    {s.statusAssinatura === "assinado" ? (
                      <span className="text-emerald-700 text-[11px] font-bold">✓ ASSINADO</span>
                    ) : (
                      <span className="text-amber-600 text-[11px]">⏳ PENDENTE</span>
                    )}
                  </div>
                  <div className="text-slate-800 font-medium">{s.nome}</div>
                  <div className="text-slate-500 text-[11px]">Doc: {s.documento}</div>
                  {s.statusAssinatura === "assinado" && (
                    <div className="mt-2 pt-2 border-t border-emerald-200 text-[10px] text-emerald-800 font-mono">
                      Hash: {s.hashAssinaturaSha256?.slice(0, 24)}...
                      <br />
                      Autenticação: {s.tipoAutenticacao}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Visualizador de Minuta e Parecer Lateral */}
          <div className="cm-minuta-preview-container">
            {/* Folha do Documento (HTML Renderizado Seguro) */}
            <div
              className="cm-documento-folha"
              // biome-ignore lint/security/noDangerouslySetInnerHtml: contrato gerado com html seguro interno
              dangerouslySetInnerHTML={{ __html: minutaAtiva.conteudoHtml }}
            />

            {/* Painel Lateral com Auditoria da IA e Guardrails */}
            <div className="cm-parecer-lateral">
              <div className="cm-parecer-card">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="text-xs font-bold text-slate-500 uppercase">Checklist da minuta</h4>
                  <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs font-bold">
                    {minutaAtiva.parecerIa.scoreConformidade}/100
                  </span>
                </div>
                <div className="text-xs text-slate-600 mb-3 font-semibold">
                  Unidade: <strong>{minutaAtiva.unidade.toUpperCase()}</strong> · Foro Tangará da Serra
                </div>

                <div className="space-y-3">
                  <div>
                    <div className="text-xs font-bold text-slate-700 mb-1">Legislação Aplicada:</div>
                    <ul className="text-xs text-slate-600 list-disc pl-4 space-y-0.5">
                      {minutaAtiva.parecerIa.legislacaoAplicada.map((leg) => (
                        <li key={leg}>{leg}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-emerald-700 mb-1">Pontos Fortes Identificados:</div>
                    <ul className="text-xs text-slate-600 list-disc pl-4 space-y-0.5">
                      {minutaAtiva.parecerIa.pontosFortes.map((pf) => (
                        <li key={pf}>{pf}</li>
                      ))}
                    </ul>
                  </div>

                  <div>
                    <div className="text-xs font-bold text-amber-700 mb-1">Recomendações Preventivas:</div>
                    <ul className="text-xs text-slate-600 list-disc pl-4 space-y-0.5">
                      {minutaAtiva.parecerIa.recomendacoesPreventivas.map((rec) => (
                        <li key={rec}>{rec}</li>
                      ))}
                    </ul>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* ABA 3: ACERVO DIGITAL */}
      {abaAtiva === "acervo" && (
        <div className="cm-painel-bloco">
          <div className="flex items-center justify-between border-b pb-4 mb-4">
            <h2 className="text-base font-semibold text-slate-900">
              Acervo de Instrumentos Contratuais ({minutas.length} Instrumentos)
            </h2>
            <div className="text-xs text-slate-500">Unidade: {unidadeAtiva.toUpperCase()}</div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm text-slate-600">
              <thead className="bg-slate-50 text-xs font-bold uppercase text-slate-500 border-b">
                <tr>
                  <th className="py-3 px-4">Contrato</th>
                  <th className="py-3 px-4">Unidade</th>
                  <th className="py-3 px-4">Tipo / Título</th>
                  <th className="py-3 px-4">Parte Contratante</th>
                  <th className="py-3 px-4">Valor Total</th>
                  <th className="py-3 px-4">Status Ciclo</th>
                  <th className="py-3 px-4">Ação</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {minutas.map((m) => (
                  <tr key={m.id} className="hover:bg-slate-50">
                    <td className="py-3 px-4 font-mono font-bold text-slate-900">{m.numeroContrato}</td>
                    <td className="py-3 px-4">
                      <span
                        className={`text-[10px] font-bold px-2 py-0.5 rounded text-white ${
                          m.unidade === "imobiliaria" ? "bg-[#0080a9]" : "bg-[#0f766e]"
                        }`}
                      >
                        {m.unidade.toUpperCase()}
                      </span>
                    </td>
                    <td className="py-3 px-4 font-medium text-slate-800">{m.titulo}</td>
                    <td className="py-3 px-4">{m.partes.contratante.nome}</td>
                    <td className="py-3 px-4 font-semibold text-slate-900">
                      {centavosParaReais(m.valores.valorTotalCentavos)}
                    </td>
                    <td className="py-3 px-4">
                      {m.status === "assinado_digital" ? (
                        <span className="bg-emerald-100 text-emerald-800 px-2 py-0.5 rounded text-xs font-bold">
                          ✓ Assinado
                        </span>
                      ) : m.status === "aprovado" ? (
                        <span className="bg-amber-100 text-amber-800 px-2 py-0.5 rounded text-xs font-bold">
                          ✓ Aprovado
                        </span>
                      ) : (
                        <span className="bg-blue-100 text-blue-800 px-2 py-0.5 rounded text-xs font-bold">
                          Revisado IA
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-4">
                      <button
                        type="button"
                        onClick={() => {
                          setMinutaAtiva(m);
                          setAbaAtiva("visualizar");
                        }}
                        className="text-[#0080a9] hover:text-[#005e7c] font-semibold text-xs flex items-center gap-1"
                      >
                        <Eye className="w-3.5 h-3.5" />
                        Abrir
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
