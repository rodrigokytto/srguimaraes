import {
  Building2,
  Camera,
  CheckCircle2,
  DollarSign,
  FileCheck,
  FileText,
  HardHat,
  Layers,
  MapPin,
  Percent,
  Plus,
  ShieldCheck,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type React from "react";
import { useId, useState } from "react";
import type { AnexoObra, EtapaObra, MedicaoCanteiro, ObraConstrucao, TituloContasPagarObra } from "./tiposObrasSinapi";

interface ItemEvidenciaMedicao {
  id: string;
  nome: string;
  categoria:
    | "foto_canteiro"
    | "laudo_fck"
    | "nota_fiscal"
    | "comprovante_baixa"
    | "art_projeto"
    | "laudo_pericial"
    | "rdo_diario"
    | "ensaio_tecnologico";
  tamanhoKb: number;
  dataUpload: string;
  previewUrl?: string;
  geolocalizacao?: string;
  descricao?: string;
  arquivo?: File;
}

interface ModalNovaMedicaoTecnicaProps {
  aberto: boolean;
  onFechar: () => void;
  obra: ObraConstrucao;
  etapaPreSelecionada?: string;
  servicoPreSelecionado?: string;
  onSalvarMedicao: (
    novaMedicao: MedicaoCanteiro,
    novoTituloPagar: TituloContasPagarObra,
    obraAtualizada: ObraConstrucao,
  ) => void;
  onExibirToast: (msg: string) => void;
}

export const ModalNovaMedicaoTecnica: React.FC<ModalNovaMedicaoTecnicaProps> = ({
  aberto,
  onFechar,
  obra,
  etapaPreSelecionada,
  servicoPreSelecionado,
  onSalvarMedicao,
  onExibirToast,
}) => {
  const fileInputId = useId();

  // 1. TIPO DE AMARRAÇÃO: FASE MACRO, TAREFA EAP OU CENTRO DE CUSTO
  const [tipoVinculo, setTipoVinculo] = useState<"fase" | "tarefa" | "centro_custo">("fase");

  // ETAPAS DA OBRA
  const etapasObra = obra.etapas || [];
  const [faseMacroNome, setFaseMacroNome] = useState<string>(() => {
    if (etapaPreSelecionada) return etapaPreSelecionada;
    if (etapasObra.length > 0) return etapasObra[0].nome;
    return "Demolições Controladas & Reforço Metálico";
  });

  // TAREFAS TÉCNICAS EAP
  const tarefasEap = obra.servicosTecnicos || [];
  const [tarefaNome, setTarefaNome] = useState<string>(() => {
    if (servicoPreSelecionado) return servicoPreSelecionado;
    if (tarefasEap.length > 0) return tarefasEap[0].descricao;
    return "Alvenaria e Vedações Técnicas (SINAPI 87520)";
  });

  // CENTRO DE CUSTO GERAL
  const [centroCustoGeral, setCentroCustoGeral] = useState<string>("Canteiro de Obras & Instalações Provisórias");

  // DADOS DA FISCALIZAÇÃO E MEDIÇÃO
  const numeroProximoBoletim = `BM-0${(obra.medicoesCanteiro?.length || 0) + 1}/2026`;
  const [numeroBoletim] = useState<string>(numeroProximoBoletim);
  const [dataMedicao, setDataMedicao] = useState<string>(() => new Date().toISOString().split("T")[0]);
  const [engenheiroFiscal, setEngenheiroFiscal] = useState<string>(
    obra.engenheiroResponsavel || "Engª Juliana Mendes Prado",
  );
  const [creaFiscal, setCreaFiscal] = useState<string>(obra.creaRt || "CREA-MT 098432/D");
  const [parecerTecnico, setParecerTecnico] = useState<string>(
    "Vistoria realizada no canteiro. Execução atende às especificações do projeto, ensaios de campo e normas NBR aplicáveis.",
  );

  // FAVORECIDO (EMPREITEIRO / FORNECEDOR)
  const [favorecidoNome, setFavorecidoNome] = useState<string>("Alumínios Tangará & Comunicação Visual");
  const [favorecidoCnpj, setFavorecidoCnpj] = useState<string>("19.821.440/0001-92");
  const [chavePix, setChavePix] = useState<string>("financeiro@aluminiostangara.com.br");

  // % DE AVANÇO DESTA MEDIÇÃO
  const [avancoPeriodoPct, setAvancoPeriodoPct] = useState<number>(10);

  // VALOR BRUTO MEDIDO
  const [valorBruto, setValorBruto] = useState<number>(9974.5);

  // ALÍQUOTAS DE RETENÇÃO (%)
  const [aliquotaInss, setAliquotaInss] = useState<number>(3.5);
  const [aliquotaIss, setAliquotaIss] = useState<number>(3.0);
  const [aliquotaCaucao, setAliquotaCaucao] = useState<number>(5.0);

  // EVIDÊNCIAS ANEXADAS DENTRO DA MEDIÇÃO
  const [evidencias, setEvidencias] = useState<ItemEvidenciaMedicao[]>([
    {
      id: "ev-init-1",
      nome: "Vistoria_Final_Fachada_Letreiro.jpg",
      categoria: "foto_canteiro",
      tamanhoKb: 1420,
      dataUpload: new Date().toLocaleDateString("pt-BR"),
      geolocalizacao: "Tangará da Serra - MT · Canteiro Central",
      descricao: "Vistoria e acabamento final da fachada com perfis em ACM e iluminação LED integrada.",
    },
    {
      id: "ev-init-2",
      nome: "Laudo_Tecnico_AVCB_Bombeiros.pdf",
      categoria: "laudo_pericial",
      tamanhoKb: 2150,
      dataUpload: new Date().toLocaleDateString("pt-BR"),
      geolocalizacao: "19º GBM Tangará da Serra",
      descricao: "Parecer de conformidade com exigências do Corpo de Bombeiros Militar para liberação do Habite-se.",
    },
  ]);

  if (!aberto) return null;

  // CÁLCULO DO AVANÇO ANTERIOR E NOVO % ACUMULADO DA FASE
  const etapaSelecionada = etapasObra.find((e) => e.nome === faseMacroNome);
  const avancoAnteriorFase = etapaSelecionada ? etapaSelecionada.realizadoPct : 0;
  const novoAvancoFase = Math.min(100, Math.round((avancoAnteriorFase + Number(avancoPeriodoPct || 0)) * 10) / 10);
  const orcadoFase =
    etapaSelecionada?.custoOrcado || (obra.custoOrcadoSinapi * (etapaSelecionada?.pesoPct || 10)) / 100;
  const valorProporcionalSugerido = Math.round(((orcadoFase * Number(avancoPeriodoPct || 0)) / 100) * 100) / 100;

  // CÁLCULO DE RETENÇÕES E LÍQUIDO
  const retInssValor = Math.round(((valorBruto * aliquotaInss) / 100) * 100) / 100;
  const retIssValor = Math.round(((valorBruto * aliquotaIss) / 100) * 100) / 100;
  const retCaucaoValor = Math.round(((valorBruto * aliquotaCaucao) / 100) * 100) / 100;
  const totalRetencoes = retInssValor + retIssValor + retCaucaoValor;
  const valorLiquido = Math.max(0, Math.round((valorBruto - totalRetencoes) * 100) / 100);

  // UPLOAD DE NOVOS ARQUIVOS REAIS DO DISPOSITIVO
  const handleUploadArquivos = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!e.target.files || e.target.files.length === 0) return;
    const novosItens: ItemEvidenciaMedicao[] = [];

    for (let i = 0; i < e.target.files.length; i++) {
      const arq = e.target.files[i];
      const isFoto = arq.type.startsWith("image/");
      const isPdf = arq.type === "application/pdf" || arq.name.toLowerCase().endsWith(".pdf");

      novosItens.push({
        id: `ev-up-${Date.now()}-${i}`,
        nome: arq.name,
        categoria: isFoto ? "foto_canteiro" : isPdf ? "laudo_pericial" : "rdo_diario",
        tamanhoKb: Math.round(arq.size / 1024),
        dataUpload: new Date().toLocaleDateString("pt-BR"),
        previewUrl: isFoto ? URL.createObjectURL(arq) : undefined,
        geolocalizacao: "Tangará da Serra - MT · Canteiro Central",
        descricao: `Evidência de campo anexada para a medição ${numeroBoletim}.`,
        arquivo: arq,
      });
    }

    setEvidencias((prev) => [...prev, ...novosItens]);
    onExibirToast(`✓ ${novosItens.length} arquivo(s) de evidência anexado(s) com sucesso à medição!`);
  };

  // ADICIONAR EVIDÊNCIA SIMULADA RÁPIDA (PARA TESTES EM CAMPO)
  const handleAdicionarEvidenciaRapida = () => {
    const tiposExemplo: Array<{ nome: string; cat: ItemEvidenciaMedicao["categoria"]; desc: string }> = [
      {
        nome: `Registro_Fotografico_Armacao_Viga_${Date.now().toString().slice(-4)}.jpg`,
        cat: "foto_canteiro",
        desc: "Conferência do cobrimento de armaduras e espaçadores plásticos antes da concretagem.",
      },
      {
        nome: `Ensaio_Rompimento_Corpos_Prova_fck25_${Date.now().toString().slice(-4)}.pdf`,
        cat: "ensaio_tecnologico",
        desc: "Ensaio de compressão axial de corpos de prova aos 28 dias - fck atingiu 32.4 MPa.",
      },
      {
        nome: `Diario_Obra_RDO_Assinado_${Date.now().toString().slice(-4)}.pdf`,
        cat: "rdo_diario",
        desc: "RDO do canteiro com apontamento de 14 colaboradores e condições meteorológicas favoráveis.",
      },
      {
        nome: `NF_Medicao_Subempreiteiro_${Date.now().toString().slice(-4)}.pdf`,
        cat: "nota_fiscal",
        desc: "Nota fiscal de serviços eletrônica com retenções tributárias discriminadas.",
      },
    ];

    const escolhido = tiposExemplo[evidencias.length % tiposExemplo.length];
    const novaEv: ItemEvidenciaMedicao = {
      id: `ev-rap-${Date.now()}`,
      nome: escolhido.nome,
      categoria: escolhido.cat,
      tamanhoKb: Math.floor(Math.random() * 1500) + 450,
      dataUpload: new Date().toLocaleDateString("pt-BR"),
      geolocalizacao: "Tangará da Serra - MT · Canteiro de Obras",
      descricao: escolhido.desc,
    };

    setEvidencias((prev) => [...prev, novaEv]);
    onExibirToast(`✓ Evidência técnica "${novaEv.nome}" adicionada!`);
  };

  // REMOVER EVIDÊNCIA
  const handleRemoverEvidencia = (id: string) => {
    setEvidencias((prev) => prev.filter((ev) => ev.id !== id));
  };

  // SUBMETER MEDIÇÃO & GERAR TÍTULO NO CONTAS A PAGAR
  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!valorBruto || valorBruto <= 0) {
      alert("Por favor, informe um valor bruto válido para a medição.");
      return;
    }

    const idMed = `med-${Date.now()}`;
    const idCp = `cp-${Date.now()}`;

    // CONVERTER EVIDÊNCIAS PARA O TIPO ANEXOOBRA
    const anexosMedicao: AnexoObra[] = evidencias.map((ev) => ({
      id: ev.id,
      nome: ev.nome,
      tipo: ev.categoria === "foto_canteiro" ? "foto_canteiro" : "boletim_medicao",
      tamanhoKb: ev.tamanhoKb,
      dataUpload: ev.dataUpload,
      categoriaEvidencia: ev.categoria,
      previewUrl: ev.previewUrl,
      geolocalizacao: ev.geolocalizacao,
      descricao: ev.descricao,
    }));

    // DESCRIÇÃO DO SERVIÇO MEDIDO
    const descricaoServicoFinal =
      tipoVinculo === "fase"
        ? `Fase: ${faseMacroNome} (+${avancoPeriodoPct}% entregue)`
        : tipoVinculo === "tarefa"
          ? `Tarefa EAP: ${tarefaNome}`
          : `Centro de Custo: ${centroCustoGeral}`;

    // 1. OBJETO DA MEDIÇÃO TÉCNICA
    const novaMedicao: MedicaoCanteiro = {
      id: idMed,
      obraId: obra.id,
      numeroBoletim,
      servicoId: tipoVinculo === "fase" ? "srv-fase" : "srv-eap",
      servicoDescricao: descricaoServicoFinal,
      dataMedicao: new Date(dataMedicao).toLocaleDateString("pt-BR"),
      engenheiroFiscal,
      creaFiscal,
      quantidadeMedidaPeriodo: Number(avancoPeriodoPct),
      quantidadeAcumulada: novoAvancoFase,
      unidade: "%",
      precoUnitario: valorBruto,
      valorBrutoMedicao: valorBruto,
      percentualAvancoPeriodo: Number(avancoPeriodoPct),
      percentualAvancoAcumulado: novoAvancoFase,
      retencaoInssValor: retInssValor,
      retencaoIssValor: retIssValor,
      retencaoGarantiaValor: retCaucaoValor,
      valorLiquidoLiberado: valorLiquido,
      status: "pendente_pagamento",
      evidencias: anexosMedicao,
      observacoes: parecerTecnico,
      lancamentoContasPagarId: idCp,
      tipoVinculo,
      faseMacroNome: tipoVinculo === "fase" ? faseMacroNome : undefined,
      tarefaNome: tipoVinculo === "tarefa" ? tarefaNome : undefined,
      centroCustoGeral: tipoVinculo === "centro_custo" ? centroCustoGeral : undefined,
      avancoAnteriorPct: avancoAnteriorFase,
      novoAvancoFasePct: novoAvancoFase,
      favorecidoNome,
      favorecidoCnpj,
      chavePixOuBanco: chavePix,
      aliquotaInssPct: aliquotaInss,
      aliquotaIssPct: aliquotaIss,
      aliquotaCaucaoPct: aliquotaCaucao,
    };

    // 2. TÍTULO CORRESPONDENTE NO CONTAS A PAGAR
    const novoTituloPagar: TituloContasPagarObra = {
      id: idCp,
      obraId: obra.id,
      medicaoId: idMed,
      numeroDocumento: `DOC-${numeroBoletim}`,
      favorecido: favorecidoNome,
      documentoFavorecido: favorecidoCnpj,
      descricao: `Medição Técnica ${numeroBoletim} · ${descricaoServicoFinal}`,
      categoria: "Serviços Técnicos de Engenharia",
      valorBruto,
      retencoes: totalRetencoes,
      valorLiquido,
      vencimento: new Date(Date.now() + 10 * 86400000).toLocaleDateString("pt-BR"),
      status: "pendente",
      baixadoEmContasAPagar: false,
      tipoVinculo,
      faseMacroNome: tipoVinculo === "fase" ? faseMacroNome : undefined,
      tarefaNome: tipoVinculo === "tarefa" ? tarefaNome : undefined,
      centroCustoGeral: tipoVinculo === "centro_custo" ? centroCustoGeral : undefined,
      naturezaInsumo: "subempreiteiro",
      comprovanteNome: anexosMedicao[0]?.nome,
      comprovantes: anexosMedicao.map((a) => ({
        id: a.id,
        nome: a.nome,
        tamanhoKb: a.tamanhoKb,
        dataUpload: a.dataUpload,
        categoria: "laudo",
        urlPreview: a.previewUrl,
      })),
    };

    // 3. ATUALIZAÇÃO DA ETAPA MACRO E AVANÇO FÍSICO GLOBAL DA OBRA
    let etapasAtualizadas: EtapaObra[] = [...etapasObra];
    if (tipoVinculo === "fase") {
      etapasAtualizadas = etapasObra.map((et) => {
        if (et.nome === faseMacroNome) {
          const novoRealizado = novoAvancoFase;
          return {
            ...et,
            realizadoPct: novoRealizado,
            status: novoRealizado >= 100 ? ("concluido" as const) : ("em_andamento" as const),
            custoRealizado: (et.custoRealizado || 0) + valorBruto,
          };
        }
        return et;
      });
    }

    // RECALCULAR AVANÇO GLOBAL PONDERADO DA OBRA
    const somaPonderada = etapasAtualizadas.reduce((acc, et) => acc + (et.pesoPct * et.realizadoPct) / 100, 0);
    const novoAvançoObra = Math.min(100, Math.round(somaPonderada * 10) / 10);

    // ADICIONAR EVIDÊNCIAS À GALERIA GERAL DA OBRA
    const anexosObraAtualizados: AnexoObra[] = [...(obra.anexos || []), ...anexosMedicao];

    const obraAtualizada: ObraConstrucao = {
      ...obra,
      percentualConcluido: tipoVinculo === "fase" ? novoAvançoObra : obra.percentualConcluido,
      etapas: etapasAtualizadas,
      anexos: anexosObraAtualizados,
      medicoesCanteiro: [...(obra.medicoesCanteiro || []), novaMedicao],
      titulosContasPagar: [...(obra.titulosContasPagar || []), novoTituloPagar],
      custoRealizado: obra.custoRealizado + valorBruto,
    };

    onSalvarMedicao(novaMedicao, novoTituloPagar, obraAtualizada);
    onFechar();
    onExibirToast(
      `✓ Medição ${numeroBoletim} homologada! Avanço de ${avancoPeriodoPct}% aplicado à fase e gerado título de ${valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} no Contas a Pagar.`,
    );
  };

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        background: "rgba(15, 23, 42, 0.75)",
        backdropFilter: "blur(4px)",
        zIndex: 99999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "16px",
      }}
    >
      <div
        style={{
          background: "#ffffff",
          borderRadius: 14,
          maxWidth: 820,
          width: "100%",
          maxHeight: "92vh",
          display: "flex",
          flexDirection: "column",
          boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.35)",
          overflow: "hidden",
          border: "1px solid #cbd5e1",
        }}
      >
        {/* CABEÇALHO DO MODAL */}
        <div
          style={{
            padding: "18px 24px",
            background: "#0f172a",
            color: "#ffffff",
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div
              style={{
                width: 40,
                height: 40,
                borderRadius: 10,
                background: "rgba(224, 83, 26, 0.18)",
                border: "1px solid rgba(224, 83, 26, 0.4)",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                color: "#ff7a45",
              }}
            >
              <FileCheck size={22} />
            </div>
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800, color: "#ffffff" }}>
                  Lançar Nova Medição Técnica de Canteiro
                </h3>
                <span
                  style={{
                    background: "#e0531a",
                    color: "#ffffff",
                    fontSize: 11,
                    fontWeight: 800,
                    padding: "2px 8px",
                    borderRadius: 12,
                  }}
                >
                  {numeroBoletim}
                </span>
              </div>
              <p style={{ margin: "2px 0 0 0", fontSize: 12, color: "#94a3b8" }}>
                {obra.nome} · Fiscalização, Apuração de % de Entrega e Registro de Evidências Reais
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onFechar}
            style={{
              background: "transparent",
              border: "none",
              color: "#94a3b8",
              cursor: "pointer",
              padding: 4,
              borderRadius: 6,
            }}
          >
            <X size={20} />
          </button>
        </div>

        {/* CORPO DO FORMULÁRIO COM ROLAGEM */}
        <form
          onSubmit={handleSubmit}
          style={{
            flex: 1,
            overflowY: "auto",
            padding: "20px 24px",
            display: "flex",
            flexDirection: "column",
            gap: 18,
          }}
        >
          {/* SEÇÃO 1: AMARRAÇÃO DO VÍNCULO NO PROJETO */}
          <div
            style={{
              background: "#f8fafc",
              border: "1px solid #e2e8f0",
              borderRadius: 10,
              padding: 16,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                <Layers size={16} color="#0284c7" />
                <strong style={{ fontSize: 13, color: "#0f172a" }}>Amarração do Avanço no Projeto</strong>
              </div>
              <span style={{ fontSize: 11, color: "#64748b" }}>
                Onde o avanço físico e a entrega desta medição serão computados?
              </span>
            </div>

            {/* SELETOR 3 MODOS */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8, marginBottom: 14 }}>
              <button
                type="button"
                onClick={() => setTipoVinculo("fase")}
                style={{
                  padding: "10px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 800,
                  border: tipoVinculo === "fase" ? "2px solid #e0531a" : "1px solid #cbd5e1",
                  background: tipoVinculo === "fase" ? "#fff7ed" : "#ffffff",
                  color: tipoVinculo === "fase" ? "#c2410c" : "#475569",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <Building2 size={15} /> Fase Macro (Etapa)
              </button>

              <button
                type="button"
                onClick={() => setTipoVinculo("tarefa")}
                style={{
                  padding: "10px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 800,
                  border: tipoVinculo === "tarefa" ? "2px solid #e0531a" : "1px solid #cbd5e1",
                  background: tipoVinculo === "tarefa" ? "#fff7ed" : "#ffffff",
                  color: tipoVinculo === "tarefa" ? "#c2410c" : "#475569",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <HardHat size={15} /> Tarefa EAP / SINAPI
              </button>

              <button
                type="button"
                onClick={() => setTipoVinculo("centro_custo")}
                style={{
                  padding: "10px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 800,
                  border: tipoVinculo === "centro_custo" ? "2px solid #e0531a" : "1px solid #cbd5e1",
                  background: tipoVinculo === "centro_custo" ? "#fff7ed" : "#ffffff",
                  color: tipoVinculo === "centro_custo" ? "#c2410c" : "#475569",
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  gap: 6,
                }}
              >
                <Layers size={15} /> Outro (Centro Custo)
              </button>
            </div>

            {/* SELEÇÃO CONFORME O VÍNCULO */}
            {tipoVinculo === "fase" && (
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                  Selecione a Fase / Etapa Macro da Obra:
                </label>
                <select
                  value={faseMacroNome}
                  onChange={(e) => setFaseMacroNome(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    background: "#ffffff",
                    fontWeight: 600,
                  }}
                >
                  {etapasObra.map((et) => (
                    <option key={et.nome} value={et.nome}>
                      {et.nome} · Avanço Atual: {et.realizadoPct}% · Peso: {et.pesoPct}%
                    </option>
                  ))}
                </select>
              </div>
            )}

            {tipoVinculo === "tarefa" && (
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                  Selecione a Tarefa / Serviço EAP da Obra:
                </label>
                <select
                  value={tarefaNome}
                  onChange={(e) => setTarefaNome(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    background: "#ffffff",
                    fontWeight: 600,
                  }}
                >
                  {tarefasEap.length > 0 ? (
                    tarefasEap.map((t) => (
                      <option key={t.id} value={t.descricao}>
                        {t.codigoSinapi ? `[${t.codigoSinapi}] ` : ""}
                        {t.descricao} ({t.unidade})
                      </option>
                    ))
                  ) : (
                    <>
                      <option value="Demolição manual de alvenaria e remoção de entulho com caçamba licenciada">
                        1.1 · Demolição manual de alvenaria e remoção de entulho (SINAPI 97901)
                      </option>
                      <option value="Alvenaria de vedação de blocos cerâmicos 9x19x19cm com argamassa mista">
                        2.1 · Alvenaria de vedação com argamassa mista (SINAPI 87520)
                      </option>
                      <option value="Revestimento cerâmico e porcelanato técnico antiderrapante para piso">
                        3.2 · Revestimento cerâmico e porcelanato técnico (SINAPI 87255)
                      </option>
                      <option value="Fachada em painéis de ACM com estrutura auxiliar de alumínio e LED">
                        4.1 · Fachada em painéis de ACM com estrutura e iluminação (SINAPI 98320)
                      </option>
                    </>
                  )}
                </select>
              </div>
            )}

            {tipoVinculo === "centro_custo" && (
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 6 }}>
                  Selecione o Centro de Custo / Frente Geral de Trabalho:
                </label>
                <select
                  value={centroCustoGeral}
                  onChange={(e) => setCentroCustoGeral(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    background: "#ffffff",
                    fontWeight: 600,
                  }}
                >
                  <option value="Canteiro de Obras & Instalações Provisórias">
                    Canteiro de Obras & Instalações Provisórias
                  </option>
                  <option value="Mão de Obra Própria & Folha / Encargos Sociais">
                    Mão de Obra Própria & Folha / Encargos Sociais
                  </option>
                  <option value="Locação de Máquinas, Caçambas & Andaimes Metálicos">
                    Locação de Máquinas, Caçambas & Andaimes Metálicos
                  </option>
                  <option value="Projetos de Engenharia, RT & ARTs CREA/CAU">
                    Projetos de Engenharia, RT & ARTs CREA/CAU
                  </option>
                  <option value="Taxas, Licenças, Alvará & Habite-se Municipal Tangará da Serra">
                    Taxas, Licenças, Alvará & Habite-se Municipal Tangará da Serra
                  </option>
                  <option value="BDI, Administração de Obra & Supervisão Técnica">
                    BDI, Administração de Obra & Supervisão Técnica
                  </option>
                  <option value="Controle Tecnológico & Ensaios de Concreto (fck)">
                    Controle Tecnológico & Ensaios de Concreto (fck)
                  </option>
                </select>
              </div>
            )}

            {/* SIMULADOR VISUAL DO % DE ENTREGA DA FASE */}
            {tipoVinculo === "fase" && (
              <div
                style={{
                  marginTop: 12,
                  padding: 12,
                  background: "#ffffff",
                  borderRadius: 8,
                  border: "1px solid #e2e8f0",
                }}
              >
                <div
                  style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}
                >
                  <span style={{ fontSize: 12, fontWeight: 800, color: "#1e293b" }}>
                    % de Entrega da Fase: <span style={{ color: "#2563eb" }}>{avancoAnteriorFase}%</span> ➜{" "}
                    <span style={{ color: "#16a34a" }}>
                      {novoAvancoFase}% (+{avancoPeriodoPct}%)
                    </span>
                  </span>
                  {novoAvancoFase >= 100 ? (
                    <span
                      style={{
                        background: "#dcfce7",
                        color: "#15803d",
                        fontSize: 11,
                        fontWeight: 800,
                        padding: "2px 8px",
                        borderRadius: 6,
                        border: "1px solid #86efac",
                      }}
                    >
                      ✓ 100% Concluída nesta Medição!
                    </span>
                  ) : (
                    <span style={{ fontSize: 11, color: "#64748b" }}>
                      Restante da fase: {Math.max(0, Math.round((100 - novoAvancoFase) * 10) / 10)}%
                    </span>
                  )}
                </div>

                {/* BARRA DE PROGRESSO DUPLA (ANTERIOR + NOVO AVANÇO) */}
                <div
                  style={{
                    height: 12,
                    background: "#e2e8f0",
                    borderRadius: 6,
                    overflow: "hidden",
                    display: "flex",
                    position: "relative",
                  }}
                >
                  {/* SEGMENTO ANTERIOR */}
                  <div
                    style={{
                      width: `${avancoAnteriorFase}%`,
                      background: "#3b82f6",
                      height: "100%",
                      transition: "width 0.3s ease",
                    }}
                    title={`Avanço anterior: ${avancoAnteriorFase}%`}
                  />
                  {/* SEGMENTO DESTA MEDIÇÃO */}
                  <div
                    style={{
                      width: `${Math.min(100 - avancoAnteriorFase, Number(avancoPeriodoPct || 0))}%`,
                      background: "#10b981",
                      height: "100%",
                      transition: "width 0.3s ease",
                    }}
                    title={`Avanço desta medição: +${avancoPeriodoPct}%`}
                  />
                </div>

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 11,
                    color: "#64748b",
                    marginTop: 6,
                  }}
                >
                  <span>
                    Orçado da Fase:{" "}
                    <strong>{orcadoFase.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</strong>
                  </span>
                  <span>
                    Sugerido pelo % (+{avancoPeriodoPct}%):{" "}
                    <button
                      type="button"
                      onClick={() => setValorBruto(valorProporcionalSugerido)}
                      style={{
                        background: "none",
                        border: "none",
                        color: "#0284c7",
                        fontWeight: 800,
                        cursor: "pointer",
                        textDecoration: "underline",
                        padding: 0,
                      }}
                    >
                      {valorProporcionalSugerido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}{" "}
                      (Aplicar)
                    </button>
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* SEÇÃO 2: DADOS QUANTITATIVOS, AVANÇO E VALOR BRUTO */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                % de Avanço Físico Desta Medição
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type="number"
                  step="0.1"
                  min="0.1"
                  max="100"
                  required
                  value={avancoPeriodoPct}
                  onChange={(e) => setAvancoPeriodoPct(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    paddingRight: 32,
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                    fontWeight: 700,
                    color: "#0f172a",
                  }}
                />
                <Percent
                  size={16}
                  color="#94a3b8"
                  style={{ position: "absolute", right: 10, top: "50%", transform: "translateY(-50%)" }}
                />
              </div>
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Valor Bruto Medido (R$)
              </label>
              <div style={{ position: "relative" }}>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={valorBruto}
                  onChange={(e) => setValorBruto(Number(e.target.value))}
                  style={{
                    width: "100%",
                    padding: "9px 12px",
                    paddingLeft: 32,
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 14,
                    fontWeight: 800,
                    color: "#0f172a",
                  }}
                />
                <DollarSign
                  size={16}
                  color="#16a34a"
                  style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)" }}
                />
              </div>
            </div>
          </div>

          {/* SEÇÃO 3: RETENÇÕES LEGAIS & CÁLCULO LÍQUIDO */}
          <div
            style={{
              background: "#faf5ff",
              border: "1px solid #e9d5ff",
              borderRadius: 10,
              padding: 14,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
              <span
                style={{
                  fontSize: 12,
                  fontWeight: 800,
                  color: "#6b21a8",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <ShieldCheck size={16} /> Retenções Contratuais e Tributárias (Tangará da Serra / Federal)
              </span>
              <span style={{ fontSize: 11, color: "#7e22ce" }}>Calculadas sobre o Valor Bruto</span>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10, marginBottom: 10 }}>
              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#581c87", marginBottom: 3 }}>
                  INSS Retido (%):
                </label>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <input
                    type="number"
                    step="0.1"
                    value={aliquotaInss}
                    onChange={(e) => setAliquotaInss(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 6,
                      border: "1px solid #d8b4fe",
                      fontSize: 12,
                      fontWeight: 700,
                      background: "#ffffff",
                    }}
                  />
                  <span style={{ fontSize: 11, color: "#6b21a8", minWidth: 65, textAlign: "right" }}>
                    R$ {retInssValor.toFixed(2)}
                  </span>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#581c87", marginBottom: 3 }}>
                  ISS Tangará (%):
                </label>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <input
                    type="number"
                    step="0.1"
                    value={aliquotaIss}
                    onChange={(e) => setAliquotaIss(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 6,
                      border: "1px solid #d8b4fe",
                      fontSize: 12,
                      fontWeight: 700,
                      background: "#ffffff",
                    }}
                  />
                  <span style={{ fontSize: 11, color: "#6b21a8", minWidth: 65, textAlign: "right" }}>
                    R$ {retIssValor.toFixed(2)}
                  </span>
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#581c87", marginBottom: 3 }}>
                  Caução Garantia (%):
                </label>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <input
                    type="number"
                    step="0.1"
                    value={aliquotaCaucao}
                    onChange={(e) => setAliquotaCaucao(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 6,
                      border: "1px solid #d8b4fe",
                      fontSize: 12,
                      fontWeight: 700,
                      background: "#ffffff",
                    }}
                  />
                  <span style={{ fontSize: 11, color: "#6b21a8", minWidth: 65, textAlign: "right" }}>
                    R$ {retCaucaoValor.toFixed(2)}
                  </span>
                </div>
              </div>
            </div>

            {/* RESUMO LÍQUIDO A LIBERAR */}
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#ffffff",
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid #d8b4fe",
              }}
            >
              <div style={{ fontSize: 12, color: "#475569" }}>
                Total Retido:{" "}
                <strong style={{ color: "#a21caf" }}>
                  {totalRetencoes.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </strong>
              </div>
              <div style={{ fontSize: 13, fontWeight: 800, color: "#166534" }}>
                Valor Líquido Liberado no Contas a Pagar:{" "}
                <span style={{ fontSize: 16, color: "#15803d", marginLeft: 4 }}>
                  {valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </span>
              </div>
            </div>
          </div>

          {/* SEÇÃO 4: GESTÃO COMPLETA DE EVIDÊNCIAS DENTRO DA MEDIÇÃO (FOCO PRINCIPAL) */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              borderRadius: 10,
              padding: 16,
              boxShadow: "0 1px 3px rgba(0,0,0,0.03)",
            }}
          >
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                marginBottom: 12,
                flexWrap: "wrap",
                gap: 8,
              }}
            >
              <div>
                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                  <Camera size={18} color="#e0531a" />
                  <strong style={{ fontSize: 14, color: "#0f172a" }}>
                    Evidências Fotográficas, Laudos & RDO Anexados à Medição
                  </strong>
                </div>
                <p style={{ margin: "2px 0 0 0", fontSize: 11, color: "#64748b" }}>
                  Anexe registros fotográficos em campo, laudos de rompimento ou boletins de fiscalização (
                  {evidencias.length} item(s) anexado(s))
                </p>
              </div>

              {/* BOTÕES DE UPLOAD REAL E ADIÇÃO RÁPIDA */}
              <div style={{ display: "flex", gap: 8 }}>
                <input
                  id={fileInputId}
                  type="file"
                  multiple
                  accept="image/*,.pdf,.doc,.docx"
                  onChange={handleUploadArquivos}
                  style={{ display: "none" }}
                />
                <label
                  htmlFor={fileInputId}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "7px 12px",
                    background: "#0284c7",
                    color: "#ffffff",
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Upload size={14} /> Carregar Arquivos Reais
                </label>

                <button
                  type="button"
                  onClick={handleAdicionarEvidenciaRapida}
                  style={{
                    display: "inline-flex",
                    alignItems: "center",
                    gap: 6,
                    padding: "7px 12px",
                    background: "#f1f5f9",
                    color: "#334155",
                    border: "1px solid #cbd5e1",
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  <Plus size={14} /> + Adicionar Laudo/Foto
                </button>
              </div>
            </div>

            {/* LISTAGEM DAS EVIDÊNCIAS DA MEDIÇÃO */}
            {evidencias.length === 0 ? (
              <div
                style={{
                  padding: 24,
                  textAlign: "center",
                  background: "#f8fafc",
                  borderRadius: 8,
                  border: "1px dashed #cbd5e1",
                  color: "#64748b",
                  fontSize: 12,
                }}
              >
                Nenhuma evidência anexada ainda. Clique em <strong>"Carregar Arquivos Reais"</strong> ou{" "}
                <strong>"+ Adicionar Laudo/Foto"</strong> para atrelar comprovações à medição técnica.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                {evidencias.map((ev) => (
                  <div
                    key={ev.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      padding: "10px 12px",
                      background: "#f8fafc",
                      borderRadius: 8,
                      border: "1px solid #e2e8f0",
                      gap: 12,
                    }}
                  >
                    {/* MINIATURA OU ÍCONE */}
                    <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0, flex: 1 }}>
                      {ev.previewUrl ? (
                        <img
                          src={ev.previewUrl}
                          alt={ev.nome}
                          style={{
                            width: 44,
                            height: 44,
                            objectFit: "cover",
                            borderRadius: 6,
                            border: "1px solid #cbd5e1",
                          }}
                        />
                      ) : (
                        <div
                          style={{
                            width: 44,
                            height: 44,
                            borderRadius: 6,
                            background: ev.categoria === "foto_canteiro" ? "#e0f2fe" : "#fef3c7",
                            color: ev.categoria === "foto_canteiro" ? "#0369a1" : "#b45309",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "center",
                            flexShrink: 0,
                          }}
                        >
                          {ev.categoria === "foto_canteiro" ? <Camera size={20} /> : <FileText size={20} />}
                        </div>
                      )}

                      <div style={{ minWidth: 0, flex: 1 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                          <strong
                            style={{
                              fontSize: 12,
                              color: "#0f172a",
                              overflow: "hidden",
                              textOverflow: "ellipsis",
                              whiteSpace: "nowrap",
                            }}
                          >
                            {ev.nome}
                          </strong>
                          <span
                            style={{
                              fontSize: 10,
                              fontWeight: 700,
                              padding: "1px 6px",
                              borderRadius: 4,
                              background:
                                ev.categoria === "foto_canteiro"
                                  ? "#e0f2fe"
                                  : ev.categoria === "ensaio_tecnologico"
                                    ? "#fef3c7"
                                    : "#f3e8ff",
                              color:
                                ev.categoria === "foto_canteiro"
                                  ? "#0369a1"
                                  : ev.categoria === "ensaio_tecnologico"
                                    ? "#b45309"
                                    : "#7e22ce",
                            }}
                          >
                            {ev.categoria === "foto_canteiro"
                              ? "📸 Foto Vistoria"
                              : ev.categoria === "ensaio_tecnologico"
                                ? "🔬 Ensaio fck"
                                : ev.categoria === "laudo_pericial"
                                  ? "📑 Laudo Técnico"
                                  : "📋 Documento"}
                          </span>
                          <span style={{ fontSize: 10, color: "#64748b" }}>{ev.tamanhoKb} KB</span>
                        </div>

                        <div style={{ fontSize: 11, color: "#475569", marginTop: 2 }}>
                          {ev.descricao || "Evidência técnica registrada para homologação da medição."}
                        </div>

                        {ev.geolocalizacao && (
                          <div
                            style={{
                              fontSize: 10,
                              color: "#64748b",
                              display: "flex",
                              alignItems: "center",
                              gap: 3,
                              marginTop: 2,
                            }}
                          >
                            <MapPin size={10} color="#0284c7" />
                            <span>{ev.geolocalizacao}</span>
                          </div>
                        )}
                      </div>
                    </div>

                    {/* BOTÃO EXCLUIR EVIDÊNCIA */}
                    <button
                      type="button"
                      onClick={() => handleRemoverEvidencia(ev.id)}
                      title="Remover evidência"
                      style={{
                        background: "none",
                        border: "none",
                        color: "#ef4444",
                        cursor: "pointer",
                        padding: 6,
                        borderRadius: 4,
                      }}
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* SEÇÃO 5: DADOS DO FORNECEDOR / EMPREITEIRO E CHAVE PIX */}
          <div style={{ display: "grid", gridTemplateColumns: "1.2fr 1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Favorecido (Empreiteiro / Fornecedor)
              </label>
              <input
                type="text"
                required
                value={favorecidoNome}
                onChange={(e) => setFavorecidoNome(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                CNPJ / CPF do Favorecido
              </label>
              <input
                type="text"
                required
                value={favorecidoCnpj}
                onChange={(e) => setFavorecidoCnpj(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                Chave PIX / Conta de Quitação
              </label>
              <input
                type="text"
                value={chavePix}
                onChange={(e) => setChavePix(e.target.value)}
                placeholder="Chave PIX ou Banco/Ag/CC"
                style={{
                  width: "100%",
                  padding: "8px 12px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 13,
                }}
              />
            </div>
          </div>

          {/* SEÇÃO 6: FISCALIZAÇÃO TÉCNICA E PARECER */}
          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 3 }}>
                Engenheiro Fiscal Responsável
              </label>
              <input
                type="text"
                required
                value={engenheiroFiscal}
                onChange={(e) => setEngenheiroFiscal(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 3 }}>
                CREA / CAU Fiscal
              </label>
              <input
                type="text"
                required
                value={creaFiscal}
                onChange={(e) => setCreaFiscal(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                }}
              />
            </div>

            <div>
              <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 3 }}>
                Data da Vistoria em Campo
              </label>
              <input
                type="date"
                required
                value={dataMedicao}
                onChange={(e) => setDataMedicao(e.target.value)}
                style={{
                  width: "100%",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  fontSize: 12,
                }}
              />
            </div>
          </div>

          <div>
            <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
              Parecer Técnico da Fiscalização / Justificativa de Liberação
            </label>
            <textarea
              rows={2}
              required
              value={parecerTecnico}
              onChange={(e) => setParecerTecnico(e.target.value)}
              placeholder="Descreva as verificações técnicas, tolerâncias dimensionais e conformidades apuradas em campo..."
              style={{
                width: "100%",
                padding: "8px 12px",
                borderRadius: 6,
                border: "1px solid #cbd5e1",
                fontSize: 12,
                resize: "vertical",
              }}
            />
          </div>

          {/* CARD DE AÇÃO AUTOMÁTICA EXECUTIVA */}
          <div
            style={{
              background: "#ecfdf5",
              border: "1px solid #a7f3d0",
              borderRadius: 8,
              padding: 12,
              fontSize: 12,
              color: "#065f46",
              display: "flex",
              alignItems: "flex-start",
              gap: 8,
            }}
          >
            <CheckCircle2 size={16} color="#059669" style={{ flexShrink: 0, marginTop: 2 }} />
            <div>
              <strong>Ação Automática Integrada de Engenharia:</strong> Ao homologar esta medição:
              <ul style={{ margin: "4px 0 0 16px", padding: 0 }}>
                <li>
                  O avanço físico de <strong>+{avancoPeriodoPct}%</strong> é computado na fase/tarefa e no cronograma
                  global;
                </li>
                <li>
                  As <strong>{evidencias.length} evidências anexadas</strong> são catalogadas no boletim e na galeria de
                  evidências da obra;
                </li>
                <li>
                  É gerado o título no <strong>Contas a Pagar</strong> no valor líquido de{" "}
                  <strong>{valorLiquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}</strong> com
                  retenções retidas prontas para DARF/DAM.
                </li>
              </ul>
            </div>
          </div>

          {/* RODAPÉ DO FORMULÁRIO COM BOTÕES */}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              marginTop: 10,
              paddingTop: 12,
              borderTop: "1px solid #e2e8f0",
            }}
          >
            <button
              type="button"
              onClick={onFechar}
              style={{
                padding: "9px 18px",
                borderRadius: 8,
                border: "1px solid #cbd5e1",
                background: "#ffffff",
                color: "#475569",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
              }}
            >
              Cancelar
            </button>

            <button
              type="submit"
              style={{
                padding: "10px 24px",
                borderRadius: 8,
                border: "none",
                background: "#e0531a",
                color: "#ffffff",
                fontWeight: 800,
                fontSize: 13,
                cursor: "pointer",
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                boxShadow: "0 4px 6px -1px rgba(224, 83, 26, 0.3)",
              }}
            >
              <CheckCircle2 size={16} /> Homologar Medição & Gerar Contas a Pagar
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
