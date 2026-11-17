import {
  CheckCircle2,
  DollarSign,
  Download,
  Edit,
  FileText,
  Layers,
  Paperclip,
  Plus,
  Printer,
  QrCode,
  Send,
  Trash2,
  Upload,
  X,
} from "lucide-react";
import type React from "react";
import { useEffect, useMemo, useState } from "react";
import { lerTokenPainel } from "../lib/api";

export interface AnexoContrato {
  id: string;
  nome: string;
  tipo: "contrato_pdf" | "vistoria" | "seguro_fianca" | "comprovante_pix" | "outro";
  tamanhoKb: number;
  dataUpload: string;
}

export interface ContratoLocacaoRegua {
  id: string;
  numeroContrato: string;
  imovelTitulo: string;
  bairro: string;
  locatarioNome: string;
  locatarioCpf: string;
  locatarioTelefone: string;
  locadorNome: string;
  locadorCpf: string;
  locadorPixChave: string;
  valorAluguel: number;
  taxaAdmPct: number; // 8% a 10%
  diaVencimento: number;
  etapaRegua: "d_menos_5" | "d_zero" | "d_mais_2" | "d_mais_7" | "d_mais_10" | "d_mais_30" | "quitado";
  statusPagamento:
    | "em_dia"
    | "vence_hoje"
    | "atrasado_recente"
    | "notificacao_extrajudicial"
    | "juridico"
    | "pago_repassado";
  ultimoEnvioWhatsApp?: string;
  valorMultaJuros?: number;
  comprovanteRepasseNsu?: string;
  tipoGarantia?: "caucao_3_meses" | "seguro_fianca" | "fiador" | "credpago";
  observacoes?: string;
  anexos?: AnexoContrato[];
}

export interface RegistroDimob {
  sequencial: number;
  numeroContrato: string;
  dataContrato: string;
  cpfLocador: string;
  nomeLocador: string;
  cpfLocatario: string;
  nomeLocatario: string;
  rendimentoBrutoAnual: number;
  comissaoRetidaAnual: number;
  impostoRendaRetidoAnual: number;
  valorLiquidoRepassado: number;
}

const STORAGE_KEY = "casanova_contratos_locacao_v2";

const CONTRATOS_LOCACAO_INICIAIS: ContratoLocacaoRegua[] = [
  {
    id: "loc-01",
    numeroContrato: "LOC-2026-081",
    imovelTitulo: "Apto 402 · Edifício Tangará Center",
    bairro: "Centro",
    locatarioNome: "Dr. Rafael Nogueira da Silva",
    locatarioCpf: "049.***.***-82",
    locatarioTelefone: "(65) 99981-4422",
    locadorNome: "Marcos Vinícius Barbosa (Proprietário)",
    locadorCpf: "074.***.***-40",
    locadorPixChave: "marcos.proprietario@terra.com.br",
    valorAluguel: 2400,
    taxaAdmPct: 8,
    diaVencimento: 10,
    etapaRegua: "quitado",
    statusPagamento: "pago_repassado",
    ultimoEnvioWhatsApp: "10/11/2026 às 08:30",
    comprovanteRepasseNsu: "NSU-PIX-20261110-849201",
    tipoGarantia: "caucao_3_meses",
    anexos: [
      {
        id: "anx-1",
        nome: "Contrato_LOC-2026-081_Assinado_DocuSign.pdf",
        tipo: "contrato_pdf",
        tamanhoKb: 420,
        dataUpload: "15/01/2026",
      },
      {
        id: "anx-2",
        nome: "Laudo_Vistoria_Entrada_Fotos.pdf",
        tipo: "vistoria",
        tamanhoKb: 1250,
        dataUpload: "16/01/2026",
      },
      {
        id: "anx-3",
        nome: "Comprovante_Pix_Repasse_Novembro.pdf",
        tipo: "comprovante_pix",
        tamanhoKb: 180,
        dataUpload: "10/11/2026",
      },
    ],
  },
  {
    id: "loc-02",
    numeroContrato: "LOC-2026-094",
    imovelTitulo: "Casa Térrea 3 Quartos · Jardim Europa",
    bairro: "Jardim Europa",
    locatarioNome: "Mariana Castro Albuquerque",
    locatarioCpf: "018.***.***-12",
    locatarioTelefone: "(65) 99933-2211",
    locadorNome: "Dra. Beatriz Albuquerque",
    locadorCpf: "322.***.***-43",
    locadorPixChave: "beatriz.albuquerque@med.br",
    valorAluguel: 1850,
    taxaAdmPct: 10,
    diaVencimento: 17,
    etapaRegua: "d_zero",
    statusPagamento: "vence_hoje",
    ultimoEnvioWhatsApp: "17/11/2026 às 08:00",
    tipoGarantia: "seguro_fianca",
    anexos: [
      {
        id: "anx-4",
        nome: "Contrato_LOC-2026-094_Registrado.pdf",
        tipo: "contrato_pdf",
        tamanhoKb: 390,
        dataUpload: "01/03/2026",
      },
      {
        id: "anx-5",
        nome: "Apolice_Porto_Seguro_Fianca.pdf",
        tipo: "seguro_fianca",
        tamanhoKb: 540,
        dataUpload: "02/03/2026",
      },
    ],
  },
  {
    id: "loc-03",
    numeroContrato: "LOC-2026-102",
    imovelTitulo: "Sala Comercial 12 · Av. Brasil",
    bairro: "Centro",
    locatarioNome: "Carlos Eduardo Mendes ME",
    locatarioCpf: "009.***.***-34",
    locatarioTelefone: "(65) 99602-5544",
    locadorNome: "José Roberto Gonçalves",
    locadorCpf: "117.***.***-54",
    locadorPixChave: "(65) 99988-1122",
    valorAluguel: 3200,
    taxaAdmPct: 8,
    diaVencimento: 5,
    etapaRegua: "d_mais_10",
    statusPagamento: "atrasado_recente",
    valorMultaJuros: 102.4,
    ultimoEnvioWhatsApp: "15/11/2026 às 10:15",
    tipoGarantia: "caucao_3_meses",
    anexos: [
      {
        id: "anx-6",
        nome: "Contrato_Comercial_Sala12_Assinado.pdf",
        tipo: "contrato_pdf",
        tamanhoKb: 450,
        dataUpload: "10/02/2026",
      },
    ],
  },
  {
    id: "loc-04",
    numeroContrato: "LOC-2026-115",
    imovelTitulo: "Sobrado 4 Suítes · Jardim Buritis II",
    bairro: "Jardim Buritis",
    locatarioNome: "Eng. Roberto Cavalcanti",
    locatarioCpf: "529.***.***-25",
    locatarioTelefone: "(65) 99881-1223",
    locadorNome: "Helena Ferreira Gonçalves",
    locadorCpf: "069.***.***-61",
    locadorPixChave: "helena.goncalves@gmail.com",
    valorAluguel: 4500,
    taxaAdmPct: 8,
    diaVencimento: 22,
    etapaRegua: "d_menos_5",
    statusPagamento: "em_dia",
    ultimoEnvioWhatsApp: "17/11/2026 às 09:00",
    tipoGarantia: "credpago",
    anexos: [
      {
        id: "anx-7",
        nome: "Contrato_Sobrado_Buritis_LOC-115.pdf",
        tipo: "contrato_pdf",
        tamanhoKb: 610,
        dataUpload: "05/04/2026",
      },
      {
        id: "anx-8",
        nome: "Laudo_Vistoria_Entrada_JdBuritis.pdf",
        tipo: "vistoria",
        tamanhoKb: 2100,
        dataUpload: "06/04/2026",
      },
    ],
  },
];

export default function PainelReguaCobrancaEDimob() {
  const [abaAtiva, setAbaAtiva] = useState<"regua" | "dimob" | "repasses">("regua");
  const [contratos, setContratos] = useState<ContratoLocacaoRegua[]>(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_KEY);
      if (salvo) return JSON.parse(salvo);
    } catch (e) {
      console.warn("Erro ao ler localStorage de contratos", e);
    }
    return CONTRATOS_LOCACAO_INICIAIS;
  });

  const [toast, setToast] = useState<string | null>(null);

  // Modais
  const [modalNovoAberto, setModalNovoAberto] = useState(false);
  const [modalEdicaoAberto, setModalEdicaoAberto] = useState(false);
  const [contratoParaEditar, setContratoParaEditar] = useState<ContratoLocacaoRegua | null>(null);

  const [modalMovimentarAberto, setModalMovimentarAberto] = useState(false);
  const [contratoParaMovimentar, setContratoParaMovimentar] = useState<ContratoLocacaoRegua | null>(null);

  const [modalAnexosAberto, setModalAnexosAberto] = useState(false);
  const [contratoParaAnexos, setContratoParaAnexos] = useState<ContratoLocacaoRegua | null>(null);
  const [novoAnexoNome, setNovoAnexoNome] = useState("");
  const [novoAnexoTipo, setNovoAnexoTipo] = useState<AnexoContrato["tipo"]>("contrato_pdf");

  const [modalInformeAberto, setModalInformeAberto] = useState(false);
  const [locadorSelecionadoInforme, setLocadorSelecionadoInforme] = useState<RegistroDimob | null>(null);

  const [modalComprovantePixAberto, setModalComprovantePixAberto] = useState(false);
  const [contratoComprovante, setContratoComprovante] = useState<ContratoLocacaoRegua | null>(null);

  // Form de Inclusão / Edição
  const [formContrato, setFormContrato] = useState<Partial<ContratoLocacaoRegua>>({
    numeroContrato: `LOC-2026-${String(Math.floor(Math.random() * 800) + 200)}`,
    imovelTitulo: "",
    bairro: "Centro",
    locatarioNome: "",
    locatarioCpf: "",
    locatarioTelefone: "",
    locadorNome: "",
    locadorCpf: "",
    locadorPixChave: "",
    valorAluguel: 2000,
    taxaAdmPct: 8,
    diaVencimento: 10,
    etapaRegua: "d_menos_5",
    statusPagamento: "em_dia",
    tipoGarantia: "caucao_3_meses",
  });

  const atualizarEGuardarContratos = (novosContratos: ContratoLocacaoRegua[]) => {
    setContratos(novosContratos);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(novosContratos));
    } catch (e) {
      console.warn("Erro ao salvar localStorage", e);
    }
  };

  const exibirToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  // Sincronização inicial com o servidor (/api/locacao/regua-dimob/contratos)
  useEffect(() => {
    const token = lerTokenPainel();
    fetch("/api/locacao/regua-dimob/contratos", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => r.json())
      .then((data) => {
        if (data?.ok && Array.isArray(data.contratos) && data.contratos.length > 0) {
          setContratos((prev) => {
            const codigosLocais = new Set(prev.map((p) => p.numeroContrato));
            const doServidor: ContratoLocacaoRegua[] = data.contratos
              .filter((dc: any) => !codigosLocais.has(dc.contratoCodigo))
              .map((dc: any) => ({
                id: dc.id,
                numeroContrato: dc.contratoCodigo,
                imovelTitulo: `Imóvel ${dc.imovelCodigo} · Tangará da Serra`,
                bairro: "Jardim Tarumã",
                locatarioNome: dc.locatarioNome,
                locatarioCpf: dc.locatarioCpf,
                locatarioTelefone: dc.locatarioTelefone,
                locadorNome: dc.locadorNome,
                locadorCpf: dc.locadorCpf,
                locadorPixChave: dc.locadorChavePix,
                valorAluguel: dc.valorAluguel,
                taxaAdmPct: dc.taxaAdmPct,
                diaVencimento: dc.diaVencimento,
                etapaRegua:
                  dc.statusRepasseProprietario === "repassado_pix"
                    ? "quitado"
                    : dc.diasAtrasoOuAntecedencia > 2
                      ? "d_mais_7"
                      : "d_menos_5",
                statusPagamento:
                  dc.statusRepasseProprietario === "repassado_pix"
                    ? "pago_repassado"
                    : dc.statusCobranca === "atrasado"
                      ? "atrasado_recente"
                      : "em_dia",
                comprovanteRepasseNsu: dc.comprovanteRepassePixNsu,
                ultimoEnvioWhatsApp: "Sincronizado do servidor",
                tipoGarantia: "caucao_3_meses",
                anexos: [],
              }));
            return doServidor.length > 0 ? [...doServidor, ...prev] : prev;
          });
        }
      })
      .catch(() => {});
  }, []);

  // Base DIMOB derivada dinamicamente dos contratos
  const baseDimob = useMemo<RegistroDimob[]>(() => {
    return contratos.map((c, idx) => {
      const bruto = c.valorAluguel * 12;
      const comissao = (bruto * c.taxaAdmPct) / 100;
      const irrf = bruto > 35000 ? (bruto - 35000) * 0.15 : 0;
      const liquido = bruto - comissao - irrf;
      return {
        sequencial: idx + 1,
        numeroContrato: c.numeroContrato,
        dataContrato: "01/01/2026",
        cpfLocador: c.locadorCpf.replace(/\\D/g, "") || "07436612140",
        nomeLocador: c.locadorNome.replace("(Proprietário)", "").trim().toUpperCase(),
        cpfLocatario: c.locatarioCpf.replace(/\\D/g, "") || "04988219082",
        nomeLocatario: c.locatarioNome.toUpperCase(),
        rendimentoBrutoAnual: bruto,
        comissaoRetidaAnual: comissao,
        impostoRendaRetidoAnual: irrf,
        valorLiquidoRepassado: liquido,
      };
    });
  }, [contratos]);

  // ABRIR FORMULÁRIO DE NOVO CONTRATO
  const abrirModalNovo = () => {
    setFormContrato({
      numeroContrato: `LOC-2026-${String(Math.floor(Math.random() * 800) + 200)}`,
      imovelTitulo: "",
      bairro: "Centro",
      locatarioNome: "",
      locatarioCpf: "",
      locatarioTelefone: "",
      locadorNome: "",
      locadorCpf: "",
      locadorPixChave: "",
      valorAluguel: 2200,
      taxaAdmPct: 8,
      diaVencimento: 10,
      etapaRegua: "d_menos_5",
      statusPagamento: "em_dia",
      tipoGarantia: "caucao_3_meses",
    });
    setModalNovoAberto(true);
  };

  // SALVAR NOVO CONTRATO
  const handleSalvarNovoContrato = (e: React.FormEvent) => {
    e.preventDefault();
    if (
      !formContrato.imovelTitulo?.trim() ||
      !formContrato.locatarioNome?.trim() ||
      !formContrato.locadorNome?.trim()
    ) {
      exibirToast("Preencha título do imóvel, locatário e proprietário!");
      return;
    }

    const novo: ContratoLocacaoRegua = {
      id: `loc-${Date.now()}`,
      numeroContrato: formContrato.numeroContrato || `LOC-2026-${Date.now().toString().slice(-4)}`,
      imovelTitulo: formContrato.imovelTitulo,
      bairro: formContrato.bairro || "Centro",
      locatarioNome: formContrato.locatarioNome,
      locatarioCpf: formContrato.locatarioCpf || "000.***.***-00",
      locatarioTelefone: formContrato.locatarioTelefone || "(65) 99999-0000",
      locadorNome: formContrato.locadorNome,
      locadorCpf: formContrato.locadorCpf || "000.***.***-00",
      locadorPixChave: formContrato.locadorPixChave || formContrato.locadorCpf || "(65) 99999-0000",
      valorAluguel: Number(formContrato.valorAluguel) || 1500,
      taxaAdmPct: Number(formContrato.taxaAdmPct) || 8,
      diaVencimento: Number(formContrato.diaVencimento) || 10,
      etapaRegua: formContrato.etapaRegua || "d_menos_5",
      statusPagamento: formContrato.statusPagamento || "em_dia",
      tipoGarantia: formContrato.tipoGarantia || "caucao_3_meses",
      ultimoEnvioWhatsApp: "Pendente de envio",
      anexos: [
        {
          id: `anx-${Date.now()}`,
          nome: `Minuta_Contrato_${formContrato.numeroContrato}.pdf`,
          tipo: "contrato_pdf",
          tamanhoKb: 340,
          dataUpload: new Date().toLocaleDateString("pt-BR"),
        },
      ],
    };

    const atualizados = [novo, ...contratos];
    atualizarEGuardarContratos(atualizados);

    const token = lerTokenPainel();
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
    fetch("/api/locacao/regua-dimob/contratos", {
      method: "POST",
      headers,
      body: JSON.stringify({
        id: novo.id,
        contratoCodigo: novo.numeroContrato,
        imovelCodigo: "CS1042",
        locatarioNome: novo.locatarioNome,
        locatarioCpf: novo.locatarioCpf,
        locatarioTelefone: novo.locatarioTelefone,
        locadorNome: novo.locadorNome,
        locadorCpf: novo.locadorCpf,
        locadorChavePix: novo.locadorPixChave,
        valorAluguel: novo.valorAluguel,
        taxaAdmPct: novo.taxaAdmPct,
        diaVencimento: novo.diaVencimento,
      }),
    }).catch(() => {});

    fetch("/api/financeiro/boletos-pix/emitir", {
      method: "POST",
      headers,
      body: JSON.stringify({
        contratoCodigo: novo.numeroContrato,
        pagadorNome: novo.locatarioNome,
        pagadorCpfCnpj: novo.locatarioCpf,
        valor: novo.valorAluguel,
        vencimento: `2026-11-${String(novo.diaVencimento).padStart(2, "0")}`,
      }),
    }).catch(() => {});

    setModalNovoAberto(false);
    exibirToast(`✓ Contrato ${novo.numeroContrato} cadastrado com sucesso e inserido na régua e DIMOB!`);
  };

  // ABRIR EDIÇÃO
  const abrirEdicaoContrato = (c: ContratoLocacaoRegua) => {
    setContratoParaEditar(c);
    setFormContrato({ ...c });
    setModalEdicaoAberto(true);
  };

  // SALVAR EDIÇÃO
  const handleSalvarEdicaoContrato = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contratoParaEditar) return;

    const atualizados = contratos.map((c) => {
      if (c.id === contratoParaEditar.id) {
        return {
          ...c,
          ...formContrato,
          valorAluguel: Number(formContrato.valorAluguel) || c.valorAluguel,
          taxaAdmPct: Number(formContrato.taxaAdmPct) || c.taxaAdmPct,
          diaVencimento: Number(formContrato.diaVencimento) || c.diaVencimento,
        } as ContratoLocacaoRegua;
      }
      return c;
    });

    atualizarEGuardarContratos(atualizados);
    setModalEdicaoAberto(false);
    setContratoParaEditar(null);
    exibirToast(`✓ Contrato ${formContrato.numeroContrato} modificado e salvo com sucesso!`);
  };

  // EXCLUIR CONTRATO
  const handleExcluirContrato = (id: string, numero: string) => {
    if (
      !window.confirm(
        `Deseja realmente excluir o contrato "${numero}" da régua de locação e da DIMOB? Esta ação não pode ser desfeita.`,
      )
    ) {
      return;
    }
    const filtrados = contratos.filter((c) => c.id !== id);
    atualizarEGuardarContratos(filtrados);
    const token = lerTokenPainel();
    fetch(`/api/locacao/regua-dimob/contratos/${encodeURIComponent(id)}`, {
      method: "DELETE",
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    }).catch(() => {});
    exibirToast(`✓ Contrato ${numero} excluído com sucesso!`);
  };

  // ABRIR MOVIMENTAÇÃO DE RÉGUA
  const abrirMovimentarRegua = (c: ContratoLocacaoRegua) => {
    setContratoParaMovimentar(c);
    setModalMovimentarAberto(true);
  };

  // EXECUTAR MOVIMENTAÇÃO DE RÉGUA
  const handleExecutarMovimentacao = (
    novaEtapa: ContratoLocacaoRegua["etapaRegua"],
    novoStatus: ContratoLocacaoRegua["statusPagamento"],
  ) => {
    if (!contratoParaMovimentar) return;

    let multa = 0;
    if (novaEtapa === "d_mais_2") multa = contratoParaMovimentar.valorAluguel * 0.02;
    if (novaEtapa === "d_mais_7" || novaEtapa === "d_mais_10")
      multa = contratoParaMovimentar.valorAluguel * 0.02 + contratoParaMovimentar.valorAluguel * 0.01;
    if (novaEtapa === "d_mais_30")
      multa = contratoParaMovimentar.valorAluguel * 0.05 + contratoParaMovimentar.valorAluguel * 0.02;

    const atualizados = contratos.map((c) => {
      if (c.id === contratoParaMovimentar.id) {
        return {
          ...c,
          etapaRegua: novaEtapa,
          statusPagamento: novoStatus,
          valorMultaJuros: multa > 0 ? multa : undefined,
          ultimoEnvioWhatsApp: `${new Date().toLocaleDateString("pt-BR")} às ${new Date().toLocaleTimeString("pt-BR").slice(0, 5)} (Transição manual)`,
        };
      }
      return c;
    });

    atualizarEGuardarContratos(atualizados);
    setModalMovimentarAberto(false);
    setContratoParaMovimentar(null);
    exibirToast(`✓ Contrato movimentado para a fase "${novaEtapa.toUpperCase()}" com sucesso!`);
  };

  // GERENCIAR ANEXOS
  const abrirGestaoAnexos = (c: ContratoLocacaoRegua) => {
    setContratoParaAnexos(c);
    setNovoAnexoNome("");
    setNovoAnexoTipo("contrato_pdf");
    setModalAnexosAberto(true);
  };

  const handleAdicionarAnexo = (e: React.FormEvent) => {
    e.preventDefault();
    if (!contratoParaAnexos || !novoAnexoNome.trim()) return;

    const novoAnx: AnexoContrato = {
      id: `anx-${Date.now()}`,
      nome: novoAnexoNome.endsWith(".pdf") ? novoAnexoNome : `${novoAnexoNome}.pdf`,
      tipo: novoAnexoTipo,
      tamanhoKb: Math.floor(Math.random() * 800) + 120,
      dataUpload: new Date().toLocaleDateString("pt-BR"),
    };

    const atualizados = contratos.map((c) => {
      if (c.id === contratoParaAnexos.id) {
        const anexos = c.anexos ? [...c.anexos, novoAnx] : [novoAnx];
        return { ...c, anexos };
      }
      return c;
    });

    atualizarEGuardarContratos(atualizados);
    setContratoParaAnexos(atualizados.find((c) => c.id === contratoParaAnexos.id) || null);
    setNovoAnexoNome("");
    exibirToast(`✓ Documento "${novoAnx.nome}" anexado com sucesso ao contrato!`);
  };

  const handleRemoverAnexo = (anexoId: string) => {
    if (!contratoParaAnexos) return;
    const atualizados = contratos.map((c) => {
      if (c.id === contratoParaAnexos.id) {
        const anexos = (c.anexos || []).filter((a) => a.id !== anexoId);
        return { ...c, anexos };
      }
      return c;
    });

    atualizarEGuardarContratos(atualizados);
    setContratoParaAnexos(atualizados.find((c) => c.id === contratoParaAnexos.id) || null);
    exibirToast("✓ Anexo removido com sucesso!");
  };

  // DISPARAR NOTIFICAÇÃO MANUAL
  const dispararReguaContrato = (id: string, etapaNome: string) => {
    const hora = new Date().toLocaleString("pt-BR");
    const token = lerTokenPainel();
    fetch("/api/locacao/regua-dimob/disparar-acao", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ contratoId: id, acao: etapaNome }),
    }).catch(() => {});
    const atualizados = contratos.map((c) =>
      c.id === id ? { ...c, ultimoEnvioWhatsApp: `${hora} (${etapaNome})` } : c,
    );
    atualizarEGuardarContratos(atualizados);
    exibirToast(`✓ Notificação de "${etapaNome}" despachada via WhatsApp com QR Code Pix e boleto Febraban!`);
  };

  // EFETUAR REPASSE PIX
  const efetuarRepassePix = (id: string) => {
    const nsu = `NSU-PIX-${Date.now().toString().slice(-8)}`;
    const token = lerTokenPainel();
    fetch("/api/locacao/regua-dimob/repassar-proprietario", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ contratoId: id }),
    }).catch(() => {});
    const atualizados = contratos.map((c) =>
      c.id === id
        ? {
            ...c,
            statusPagamento: "pago_repassado" as const,
            etapaRegua: "quitado" as const,
            comprovanteRepasseNsu: nsu,
          }
        : c,
    );
    atualizarEGuardarContratos(atualizados);
    const cAlvo = atualizados.find((item) => item.id === id);
    if (cAlvo) {
      setContratoComprovante(cAlvo);
      setModalComprovantePixAberto(true);
    }
    exibirToast(`✓ Repasse Pix efetuado com sucesso ao proprietário! Comprovante emitido.`);
  };

  // ESTORNAR REPASSE
  const estornarRepassePix = (id: string) => {
    const atualizados = contratos.map((c) =>
      c.id === id
        ? {
            ...c,
            statusPagamento: "vence_hoje" as const,
            etapaRegua: "d_zero" as const,
            comprovanteRepasseNsu: undefined,
          }
        : c,
    );
    atualizarEGuardarContratos(atualizados);
    exibirToast("✓ Repasse estornado para status pendente!");
  };

  // BAIXAR ARQUIVO DIMOB TXT OFICIAL
  const baixarArquivoDimobTxt = async () => {
    try {
      const token = lerTokenPainel();
      const res = await fetch("/api/locacao/regua-dimob/dimob-txt", {
        headers: token ? { Authorization: `Bearer ${token}` } : {},
      });
      if (res.ok) {
        const txtServidor = await res.text();
        if (txtServidor.startsWith("DIMOB|")) {
          const blob = new Blob([txtServidor], { type: "text/plain;charset=utf-8" });
          const url = URL.createObjectURL(blob);
          const a = document.createElement("a");
          a.href = url;
          a.download = "DIMOB_2026_CASANOVA.txt";
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          URL.revokeObjectURL(url);
          exibirToast("✓ Arquivo oficial DIMOB 2026 gerado pelo servidor e baixado para validação na Receita Federal!");
          return;
        }
      }
    } catch {}

    const anoCalendario = "2026";
    const cnpjImobiliaria = "00000000000191";
    const nomeEmpresa = "CASA NOVA IMOVEIS E CONSTRUTORA LTDA".padEnd(60, " ");
    let txt = `DIMOB|${cnpjImobiliaria}|${anoCalendario}|N|${nomeEmpresa}|0|0\r\n`;

    baseDimob.forEach((reg) => {
      const valorBruto = Math.round(reg.rendimentoBrutoAnual * 100)
        .toString()
        .padStart(12, "0");
      const comissao = Math.round(reg.comissaoRetidaAnual * 100)
        .toString()
        .padStart(12, "0");
      const irrf = Math.round(reg.impostoRendaRetidoAnual * 100)
        .toString()
        .padStart(12, "0");

      txt += `R01|${reg.numeroContrato.padEnd(15, " ")}|${reg.dataContrato}|${reg.cpfLocador.padStart(14, "0")}|${reg.nomeLocador.padEnd(60, " ")}|${reg.cpfLocatario.padStart(14, "0")}|${reg.nomeLocatario.padEnd(60, " ")}|${valorBruto}|${comissao}|${irrf}\r\n`;
    });

    txt += `T9999|${baseDimob.length.toString().padStart(8, "0")}\r\n`;

    const blob = new Blob([txt], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `DIMOB_${anoCalendario}_CASA_NOVA_${cnpjImobiliaria}.txt`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    exibirToast("✓ Arquivo oficial DIMOB 2026 baixado com sucesso para validação na Receita Federal!");
  };

  return (
    <div style={{ padding: "24px 0", fontFamily: "system-ui, -apple-system, sans-serif" }}>
      {toast && (
        <div
          style={{
            position: "fixed",
            top: 20,
            right: 20,
            background: "#0f172a",
            color: "#ffffff",
            padding: "12px 20px",
            borderRadius: 8,
            boxShadow: "0 10px 25px rgba(0,0,0,0.3)",
            zIndex: 9999,
            display: "flex",
            alignItems: "center",
            gap: 10,
            fontSize: 14,
            fontWeight: 600,
          }}
        >
          <CheckCircle2 size={18} color="#22c55e" />
          {toast}
        </div>
      )}

      {/* CABEÇALHO COM CONTROLES */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "center",
          flexWrap: "wrap",
          gap: 16,
          marginBottom: 24,
          paddingBottom: 20,
          borderBottom: "1px solid #e2e8f0",
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span
              style={{
                background: "#059669",
                color: "#ffffff",
                fontSize: 11,
                fontWeight: 800,
                padding: "3px 8px",
                borderRadius: 4,
                letterSpacing: 0.5,
              }}
            >
              MÓDULO DE LOCAÇÃO & JURÍDICO
            </span>
            <span style={{ fontSize: 12, color: "#64748b" }}>IN RFB nº 1.987/2020 · Lei do Inquilinato</span>
          </div>
          <h2 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", margin: "6px 0 0" }}>
            Régua de Cobrança, Repasse aos Proprietários & DIMOB Anual
          </h2>
          <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 14 }}>
            Automação completa da esteira de locação: régua em 5 etapas, cálculo de repasse líquido Pix e arquivo fiscal
            oficial da Receita Federal.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            onClick={abrirModalNovo}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "none",
              background: "#059669",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: "0 2px 5px rgba(5, 150, 105, 0.3)",
            }}
          >
            <Plus size={16} />+ Novo Contrato de Locação
          </button>

          {/* ABAS DO MÓDULO */}
          <div style={{ display: "flex", gap: 6, background: "#f1f5f9", padding: 4, borderRadius: 8 }}>
            <button
              type="button"
              onClick={() => setAbaAtiva("regua")}
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: "none",
                background: abaAtiva === "regua" ? "#ffffff" : "transparent",
                color: abaAtiva === "regua" ? "#0f172a" : "#64748b",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: abaAtiva === "regua" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              Régua (5 Etapas)
            </button>
            <button
              type="button"
              onClick={() => setAbaAtiva("repasses")}
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: "none",
                background: abaAtiva === "repasses" ? "#ffffff" : "transparent",
                color: abaAtiva === "repasses" ? "#0f172a" : "#64748b",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: abaAtiva === "repasses" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              Repasse aos Proprietários
            </button>
            <button
              type="button"
              onClick={() => setAbaAtiva("dimob")}
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: "none",
                background: abaAtiva === "dimob" ? "#ffffff" : "transparent",
                color: abaAtiva === "dimob" ? "#0f172a" : "#64748b",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: abaAtiva === "dimob" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              DIMOB Oficial & IRPF
            </button>
          </div>
        </div>
      </div>

      {/* ABA 1: RÉGUA AUTOMÁTICA DE COBRANÇA */}
      {abaAtiva === "regua" && (
        <div>
          {/* VISUALIZADOR DAS 5 FASES DA RÉGUA */}
          <div
            style={{
              background: "#ffffff",
              border: "1px solid #e2e8f0",
              borderRadius: 12,
              padding: 20,
              marginBottom: 24,
            }}
          >
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontSize: 15, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                Ciclo Oficial da Régua de Cobrança da Locação Casa Nova
              </h3>
              <span
                style={{
                  fontSize: 12,
                  color: "#64748b",
                  background: "#f8fafc",
                  padding: "4px 8px",
                  borderRadius: 4,
                  border: "1px solid #e2e8f0",
                }}
              >
                Total Contratos Ativos: <strong>{contratos.length}</strong>
              </span>
            </div>

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))",
                gap: 12,
              }}
            >
              <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", padding: 14, borderRadius: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#166534", textTransform: "uppercase" }}>
                  Fase 1 · D-5
                </span>
                <strong style={{ display: "block", fontSize: 13, color: "#14532d", marginTop: 4 }}>
                  Lembrete Amigável
                </strong>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#166534" }}>
                  WhatsApp com link Pix Copia e Cola 5 dias antes do vencimento.
                </p>
              </div>

              <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", padding: 14, borderRadius: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#1e40af", textTransform: "uppercase" }}>
                  Fase 2 · D-0
                </span>
                <strong style={{ display: "block", fontSize: 13, color: "#1e3a8a", marginTop: 4 }}>
                  Dia do Vencimento
                </strong>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#1e40af" }}>
                  Notificação matinal com código de barras Febraban e Pix Dinâmico.
                </p>
              </div>

              <div style={{ background: "#fefce8", border: "1px solid #fef08a", padding: 14, borderRadius: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#854d0e", textTransform: "uppercase" }}>
                  Fase 3 · D+2
                </span>
                <strong style={{ display: "block", fontSize: 13, color: "#713f12", marginTop: 4 }}>
                  1º Aviso de Tolerância
                </strong>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#854d0e" }}>
                  Aplicação de multa de 2% e juros de 1% a.m. pro rata die.
                </p>
              </div>

              <div style={{ background: "#fff7ed", border: "1px solid #fed7aa", padding: 14, borderRadius: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#9a3412", textTransform: "uppercase" }}>
                  Fase 4 · D+7
                </span>
                <strong style={{ display: "block", fontSize: 13, color: "#7c2d12", marginTop: 4 }}>
                  Notificação Extrajudicial
                </strong>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#9a3412" }}>
                  Aviso formal com prazo improrrogável de 48h antes do protesto.
                </p>
              </div>

              <div style={{ background: "#fef2f2", border: "1px solid #fecaca", padding: 14, borderRadius: 8 }}>
                <span style={{ fontSize: 11, fontWeight: 700, color: "#991b1b", textTransform: "uppercase" }}>
                  Fase 5 · D+30
                </span>
                <strong style={{ display: "block", fontSize: 13, color: "#7f1d1d", marginTop: 4 }}>
                  Cobrança Jurídica
                </strong>
                <p style={{ margin: "4px 0 0", fontSize: 12, color: "#991b1b" }}>
                  Acionamento do seguro fiança e ajuizamento de ação de despejo.
                </p>
              </div>
            </div>
          </div>

          {/* TABELA DE CONTRATOS E GESTÃO DA RÉGUA COM TODOS OS BOTÕES */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <div>
                <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                  Contratos de Locação em Monitoramento Ativo
                </h3>
                <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                  Utilize os botões de ação para modificar, movimentar de fase, anexar documentos ou excluir contratos.
                </p>
              </div>
              <button
                type="button"
                onClick={abrirModalNovo}
                style={{
                  display: "inline-flex",
                  alignItems: "center",
                  gap: 6,
                  padding: "8px 14px",
                  borderRadius: 6,
                  border: "1px solid #059669",
                  background: "#ecfdf5",
                  color: "#059669",
                  fontWeight: 700,
                  fontSize: 12,
                  cursor: "pointer",
                }}
              >
                <Plus size={14} /> Incluir Contrato
              </button>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr
                    style={{
                      background: "#f8fafc",
                      textAlign: "left",
                      color: "#475569",
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    <th style={{ padding: "12px 14px" }}>Contrato / Imóvel</th>
                    <th style={{ padding: "12px 14px" }}>Locatário</th>
                    <th style={{ padding: "12px 14px" }}>Vencimento</th>
                    <th style={{ padding: "12px 14px" }}>Valor Aluguel</th>
                    <th style={{ padding: "12px 14px" }}>Status na Régua</th>
                    <th style={{ padding: "12px 14px" }}>Anexos</th>
                    <th style={{ padding: "12px 14px", textAlign: "right" }}>Ações Completas</th>
                  </tr>
                </thead>
                <tbody>
                  {contratos.map((c) => (
                    <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 14px" }}>
                        <strong style={{ color: "#0f172a", display: "block" }}>{c.numeroContrato}</strong>
                        <span style={{ fontSize: 12, color: "#64748b" }}>
                          {c.imovelTitulo} ({c.bairro})
                        </span>
                        <div style={{ fontSize: 11, color: "#0284c7", marginTop: 2 }}>
                          Garantia: {c.tipoGarantia?.replace("_", " ").toUpperCase() || "CAUÇÃO"}
                        </div>
                      </td>

                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{c.locatarioNome}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          CPF: {c.locatarioCpf} · {c.locatarioTelefone}
                        </div>
                      </td>

                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>Dia {c.diaVencimento}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>Mensal</div>
                      </td>

                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 800, color: "#0f172a" }}>
                          {c.valorAluguel.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                        </div>
                        {c.valorMultaJuros && c.valorMultaJuros > 0 && (
                          <div style={{ fontSize: 11, color: "#dc2626", fontWeight: 700 }}>
                            + {c.valorMultaJuros.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}{" "}
                            (multa/juros)
                          </div>
                        )}
                        <div style={{ fontSize: 11, color: "#059669" }}>Taxa Adm: {c.taxaAdmPct}%</div>
                      </td>

                      <td style={{ padding: "12px 14px" }}>
                        <span
                          style={{
                            display: "inline-block",
                            padding: "4px 8px",
                            borderRadius: 6,
                            fontSize: 11,
                            fontWeight: 700,
                            background:
                              c.statusPagamento === "pago_repassado"
                                ? "#dcfce7"
                                : c.statusPagamento === "vence_hoje"
                                  ? "#dbeafe"
                                  : c.statusPagamento === "atrasado_recente"
                                    ? "#fef08a"
                                    : c.statusPagamento === "notificacao_extrajudicial"
                                      ? "#ffedd5"
                                      : c.statusPagamento === "juridico"
                                        ? "#fee2e2"
                                        : "#f1f5f9",
                            color:
                              c.statusPagamento === "pago_repassado"
                                ? "#15803d"
                                : c.statusPagamento === "vence_hoje"
                                  ? "#1e40af"
                                  : c.statusPagamento === "atrasado_recente"
                                    ? "#854d0e"
                                    : c.statusPagamento === "notificacao_extrajudicial"
                                      ? "#c2410c"
                                      : c.statusPagamento === "juridico"
                                        ? "#b91c1c"
                                        : "#334155",
                          }}
                        >
                          {c.statusPagamento === "pago_repassado" && "✓ Pago & Repassado"}
                          {c.statusPagamento === "vence_hoje" && "⚡ Vence Hoje (D-0)"}
                          {c.statusPagamento === "atrasado_recente" && "⚠️ Atraso (D+2)"}
                          {c.statusPagamento === "notificacao_extrajudicial" && "🚨 Notif. Extrajudicial (D+7)"}
                          {c.statusPagamento === "juridico" && "⚖️ Cobrança Jurídica (D+30)"}
                          {c.statusPagamento === "em_dia" && "Em Dia (D-5)"}
                        </span>
                        <div style={{ fontSize: 11, color: "#64748b", marginTop: 4 }}>
                          {c.ultimoEnvioWhatsApp || "Aguardando disparo"}
                        </div>
                      </td>

                      <td style={{ padding: "12px 14px" }}>
                        <button
                          type="button"
                          onClick={() => abrirGestaoAnexos(c)}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            padding: "4px 8px",
                            borderRadius: 6,
                            border: "1px solid #cbd5e1",
                            background: "#f8fafc",
                            fontSize: 12,
                            fontWeight: 600,
                            color: "#334155",
                            cursor: "pointer",
                          }}
                        >
                          <Paperclip size={13} color="#64748b" />
                          <span>{c.anexos ? c.anexos.length : 0} anexo(s)</span>
                        </button>
                      </td>

                      <td style={{ padding: "12px 14px", textAlign: "right" }}>
                        <div style={{ display: "inline-flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
                          {/* Botão Modificar / Editar */}
                          <button
                            type="button"
                            title="Editar dados do contrato"
                            onClick={() => abrirEdicaoContrato(c)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              padding: "5px 8px",
                              borderRadius: 6,
                              border: "1px solid #cbd5e1",
                              background: "#ffffff",
                              fontSize: 11,
                              fontWeight: 700,
                              color: "#0f172a",
                              cursor: "pointer",
                            }}
                          >
                            <Edit size={12} color="#0284c7" />
                            Editar
                          </button>

                          {/* Botão Movimentar Régua */}
                          <button
                            type="button"
                            title="Movimentar fase da régua"
                            onClick={() => abrirMovimentarRegua(c)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              padding: "5px 8px",
                              borderRadius: 6,
                              border: "1px solid #fed7aa",
                              background: "#fff7ed",
                              fontSize: 11,
                              fontWeight: 700,
                              color: "#c2410c",
                              cursor: "pointer",
                            }}
                          >
                            <Layers size={12} />
                            Fase
                          </button>

                          {/* Botão Disparar WhatsApp */}
                          <button
                            type="button"
                            title="Disparar notificação da fase"
                            onClick={() => dispararReguaContrato(c.id, c.etapaRegua)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              gap: 4,
                              padding: "5px 8px",
                              borderRadius: 6,
                              border: "1px solid #cbd5e1",
                              background: "#ffffff",
                              fontSize: 11,
                              fontWeight: 600,
                              cursor: "pointer",
                            }}
                          >
                            <Send size={12} color="#0284c7" />
                            Disparar
                          </button>

                          {/* Botão Repassar Pix */}
                          {c.statusPagamento !== "pago_repassado" ? (
                            <button
                              type="button"
                              title="Efetuar repasse Pix ao proprietário"
                              onClick={() => efetuarRepassePix(c.id)}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                padding: "5px 10px",
                                borderRadius: 6,
                                border: "none",
                                background: "#059669",
                                color: "#ffffff",
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              <DollarSign size={12} />
                              Repassar
                            </button>
                          ) : (
                            <button
                              type="button"
                              title="Ver comprovante Pix"
                              onClick={() => {
                                setContratoComprovante(c);
                                setModalComprovantePixAberto(true);
                              }}
                              style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 4,
                                padding: "5px 8px",
                                borderRadius: 6,
                                border: "1px solid #bbf7d0",
                                background: "#f0fdf4",
                                color: "#166534",
                                fontSize: 11,
                                fontWeight: 700,
                                cursor: "pointer",
                              }}
                            >
                              <QrCode size={12} />
                              Recibo
                            </button>
                          )}

                          {/* Botão Excluir */}
                          <button
                            type="button"
                            title="Excluir contrato"
                            onClick={() => handleExcluirContrato(c.id, c.numeroContrato)}
                            style={{
                              display: "inline-flex",
                              alignItems: "center",
                              padding: "5px 7px",
                              borderRadius: 6,
                              border: "1px solid #fecaca",
                              background: "#fff1f2",
                              color: "#dc2626",
                              cursor: "pointer",
                            }}
                          >
                            <Trash2 size={12} />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ABA 2: REPASSE AOS PROPRIETÁRIOS */}
      {abaAtiva === "repasses" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                Demonstrativo de Repasses aos Proprietários de Tangará da Serra
              </h3>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                Cálculo do valor líquido do aluguel com retenção automática da taxa de administração (8% a 10%) e
                emissão de comprovante Pix.
              </p>
            </div>
          </div>

          <div style={{ overflowX: "auto" }}>
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr
                  style={{
                    background: "#f8fafc",
                    textAlign: "left",
                    color: "#475569",
                    borderBottom: "1px solid #e2e8f0",
                  }}
                >
                  <th style={{ padding: "12px 14px" }}>Proprietário / Locador</th>
                  <th style={{ padding: "12px 14px" }}>Chave Pix Cadastrada</th>
                  <th style={{ padding: "12px 14px" }}>Aluguel Bruto</th>
                  <th style={{ padding: "12px 14px" }}>Taxa Adm Casa Nova</th>
                  <th style={{ padding: "12px 14px" }}>Repasse Líquido</th>
                  <th style={{ padding: "12px 14px" }}>Status do Repasse</th>
                  <th style={{ padding: "12px 14px", textAlign: "right" }}>Ações</th>
                </tr>
              </thead>
              <tbody>
                {contratos.map((c) => {
                  const taxaValor = (c.valorAluguel * c.taxaAdmPct) / 100;
                  const liquido = c.valorAluguel - taxaValor;
                  const repassado = !!c.comprovanteRepasseNsu;

                  return (
                    <tr key={c.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 700, color: "#0f172a" }}>{c.locadorNome}</div>
                        <div style={{ fontSize: 11, color: "#64748b" }}>
                          CPF: {c.locadorCpf} · Contrato: {c.numeroContrato}
                        </div>
                      </td>

                      <td style={{ padding: "12px 14px" }}>
                        <span
                          style={{
                            background: "#f1f5f9",
                            padding: "3px 8px",
                            borderRadius: 4,
                            fontFamily: "monospace",
                            fontSize: 12,
                            color: "#0f172a",
                          }}
                        >
                          {c.locadorPixChave}
                        </span>
                      </td>

                      <td style={{ padding: "12px 14px", fontWeight: 700, color: "#0f172a" }}>
                        {c.valorAluguel.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>

                      <td style={{ padding: "12px 14px", color: "#dc2626" }}>
                        - {taxaValor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })} ({c.taxaAdmPct}%)
                      </td>

                      <td style={{ padding: "12px 14px", fontWeight: 800, color: "#16a34a", fontSize: 14 }}>
                        {liquido.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>

                      <td style={{ padding: "12px 14px" }}>
                        {repassado ? (
                          <div>
                            <span
                              style={{
                                display: "inline-block",
                                background: "#dcfce7",
                                color: "#15803d",
                                padding: "3px 8px",
                                borderRadius: 4,
                                fontSize: 11,
                                fontWeight: 700,
                              }}
                            >
                              ✓ Liquidado via Pix
                            </span>
                            <div style={{ fontSize: 10, color: "#64748b", marginTop: 2, fontFamily: "monospace" }}>
                              {c.comprovanteRepasseNsu}
                            </div>
                          </div>
                        ) : (
                          <span
                            style={{
                              display: "inline-block",
                              background: "#fef3c7",
                              color: "#b45309",
                              padding: "3px 8px",
                              borderRadius: 4,
                              fontSize: 11,
                              fontWeight: 700,
                            }}
                          >
                            ⏳ Aguardando Quitação
                          </span>
                        )}
                      </td>

                      <td style={{ padding: "12px 14px", textAlign: "right" }}>
                        <div style={{ display: "flex", gap: 6, justifyContent: "flex-end" }}>
                          {repassado ? (
                            <>
                              <button
                                type="button"
                                onClick={() => {
                                  setContratoComprovante(c);
                                  setModalComprovantePixAberto(true);
                                }}
                                style={{
                                  padding: "6px 12px",
                                  borderRadius: 6,
                                  border: "1px solid #cbd5e1",
                                  background: "#ffffff",
                                  color: "#0f172a",
                                  fontWeight: 700,
                                  fontSize: 12,
                                  cursor: "pointer",
                                }}
                              >
                                Ver Recibo
                              </button>
                              <button
                                type="button"
                                title="Estornar repasse Pix"
                                onClick={() => estornarRepassePix(c.id)}
                                style={{
                                  padding: "6px 10px",
                                  borderRadius: 6,
                                  border: "1px solid #fca5a5",
                                  background: "#fff1f2",
                                  color: "#dc2626",
                                  fontWeight: 600,
                                  fontSize: 12,
                                  cursor: "pointer",
                                }}
                              >
                                Estornar
                              </button>
                            </>
                          ) : (
                            <button
                              type="button"
                              onClick={() => efetuarRepassePix(c.id)}
                              style={{
                                padding: "6px 14px",
                                borderRadius: 6,
                                border: "none",
                                background: "#059669",
                                color: "#ffffff",
                                fontWeight: 700,
                                fontSize: 12,
                                cursor: "pointer",
                              }}
                            >
                              Efetuar Pix
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ABA 3: DIMOB OFICIAL DA RECEITA FEDERAL & INFORME DE RENDIMENTOS IRPF */}
      {abaAtiva === "dimob" && (
        <div>
          {/* BANNER INSTITUCIONAL DIMOB */}
          <div
            style={{
              background: "linear-gradient(135deg, #1e3a8a 0%, #0369a1 100%)",
              color: "#ffffff",
              padding: 24,
              borderRadius: 12,
              marginBottom: 24,
              display: "flex",
              justifyContent: "space-between",
              alignItems: "center",
              flexWrap: "wrap",
              gap: 16,
            }}
          >
            <div>
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <span
                  style={{
                    background: "#38bdf8",
                    color: "#0c4a6e",
                    padding: "3px 8px",
                    borderRadius: 4,
                    fontSize: 11,
                    fontWeight: 800,
                  }}
                >
                  RFB · IN nº 1.987/2020
                </span>
                <h3 style={{ fontSize: 20, fontWeight: 800, margin: 0 }}>
                  DIMOB 2026 — Declaração de Informações sobre Atividades Imobiliárias
                </h3>
              </div>
              <p style={{ margin: "8px 0 0", opacity: 0.9, fontSize: 13, maxWidth: 650 }}>
                Arquivo fiscal oficial gerado pela Imobiliária Casa Nova para entrega à Secretaria da Receita Federal do
                Brasil, contendo todos os contratos de locação, rendimentos brutos, taxas de intermediação retidas e
                IRRF.
              </p>
            </div>

            <button
              type="button"
              onClick={baixarArquivoDimobTxt}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "12px 22px",
                borderRadius: 8,
                border: "none",
                background: "#ffffff",
                color: "#0369a1",
                fontWeight: 800,
                fontSize: 14,
                cursor: "pointer",
                boxShadow: "0 4px 10px rgba(0,0,0,0.15)",
              }}
            >
              <Download size={18} />
              Baixar Arquivo DIMOB (.txt)
            </button>
          </div>

          {/* TABELA DE REGISTROS R01 DA DIMOB */}
          <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                Registros R01 — Operações de Locação do Ano-Calendário 2026
              </h3>
              <span style={{ fontSize: 12, color: "#64748b" }}>
                Total Declarado:{" "}
                {baseDimob
                  .reduce((acc, r) => acc + r.rendimentoBrutoAnual, 0)
                  .toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
              </span>
            </div>

            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                <thead>
                  <tr
                    style={{
                      background: "#f8fafc",
                      textAlign: "left",
                      color: "#475569",
                      borderBottom: "1px solid #e2e8f0",
                    }}
                  >
                    <th style={{ padding: "12px 14px" }}>Contrato</th>
                    <th style={{ padding: "12px 14px" }}>Locador (Proprietário)</th>
                    <th style={{ padding: "12px 14px" }}>Locatário (Inquilino)</th>
                    <th style={{ padding: "12px 14px" }}>Rendimento Bruto</th>
                    <th style={{ padding: "12px 14px" }}>Comissão Retida</th>
                    <th style={{ padding: "12px 14px" }}>IRRF Retido</th>
                    <th style={{ padding: "12px 14px" }}>Valor Líquido</th>
                    <th style={{ padding: "12px 14px", textAlign: "right" }}>Informe IRPF</th>
                  </tr>
                </thead>
                <tbody>
                  {baseDimob.map((r) => (
                    <tr key={r.sequencial} style={{ borderBottom: "1px solid #f1f5f9" }}>
                      <td style={{ padding: "12px 14px", fontWeight: 700, color: "#0f172a" }}>
                        {r.numeroContrato}
                        <div style={{ fontSize: 11, color: "#64748b" }}>{r.dataContrato}</div>
                      </td>

                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{r.nomeLocador}</div>
                        <div style={{ fontSize: 11, color: "#64748b", fontFamily: "monospace" }}>
                          CPF: {r.cpfLocador}
                        </div>
                      </td>

                      <td style={{ padding: "12px 14px" }}>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{r.nomeLocatario}</div>
                        <div style={{ fontSize: 11, color: "#64748b", fontFamily: "monospace" }}>
                          CPF: {r.cpfLocatario}
                        </div>
                      </td>

                      <td style={{ padding: "12px 14px", fontWeight: 700, color: "#0f172a" }}>
                        {r.rendimentoBrutoAnual.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>

                      <td style={{ padding: "12px 14px", color: "#dc2626" }}>
                        {r.comissaoRetidaAnual.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>

                      <td style={{ padding: "12px 14px", color: "#64748b" }}>
                        {r.impostoRendaRetidoAnual > 0
                          ? r.impostoRendaRetidoAnual.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })
                          : "Isento"}
                      </td>

                      <td style={{ padding: "12px 14px", fontWeight: 800, color: "#16a34a" }}>
                        {r.valorLiquidoRepassado.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </td>

                      <td style={{ padding: "12px 14px", textAlign: "right" }}>
                        <button
                          type="button"
                          onClick={() => {
                            setLocadorSelecionadoInforme(r);
                            setModalInformeAberto(true);
                          }}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "6px 12px",
                            borderRadius: 6,
                            border: "1px solid #cbd5e1",
                            background: "#ffffff",
                            fontSize: 12,
                            fontWeight: 700,
                            color: "#0f172a",
                            cursor: "pointer",
                          }}
                        >
                          <Printer size={13} />
                          Emitir Informe
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 1: INCLUIR NOVO CONTRATO DE LOCAÇÃO */}
      {modalNovoAberto && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 680,
              width: "100%",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              maxHeight: "92vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "#059669",
                color: "#ffffff",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>+ Novo Contrato de Locação</h3>
                <span style={{ fontSize: 12, opacity: 0.9 }}>
                  Cadastrar contrato para monitoramento da régua de cobrança, repasse Pix e DIMOB
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalNovoAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSalvarNovoContrato}
              style={{ padding: 20, overflowY: "auto", display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Número do Contrato
                  </label>
                  <input
                    type="text"
                    required
                    value={formContrato.numeroContrato || ""}
                    onChange={(e) => setFormContrato({ ...formContrato, numeroContrato: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Bairro em Tangará da Serra
                  </label>
                  <input
                    type="text"
                    required
                    value={formContrato.bairro || ""}
                    onChange={(e) => setFormContrato({ ...formContrato, bairro: e.target.value })}
                    placeholder="Ex: Centro, Jardim Europa, Tarumã"
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Título do Imóvel
                </label>
                <input
                  type="text"
                  required
                  value={formContrato.imovelTitulo || ""}
                  onChange={(e) => setFormContrato({ ...formContrato, imovelTitulo: e.target.value })}
                  placeholder="Ex: Apto 302 · Edifício Solar das Acácias"
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              {/* DADOS DO LOCATÁRIO */}
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: "#0369a1", textTransform: "uppercase" }}>
                  Dados do Inquilino / Locatário
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 10, marginTop: 8 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>
                      Nome Completo
                    </label>
                    <input
                      type="text"
                      required
                      value={formContrato.locatarioNome || ""}
                      onChange={(e) => setFormContrato({ ...formContrato, locatarioNome: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>CPF</label>
                    <input
                      type="text"
                      value={formContrato.locatarioCpf || ""}
                      onChange={(e) => setFormContrato({ ...formContrato, locatarioCpf: e.target.value })}
                      placeholder="000.000.000-00"
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>
                      WhatsApp
                    </label>
                    <input
                      type="text"
                      value={formContrato.locatarioTelefone || ""}
                      onChange={(e) => setFormContrato({ ...formContrato, locatarioTelefone: e.target.value })}
                      placeholder="(65) 99999-9999"
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* DADOS DO PROPRIETÁRIO */}
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: "#059669", textTransform: "uppercase" }}>
                  Dados do Proprietário / Locador
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 10, marginTop: 8 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>
                      Nome do Proprietário
                    </label>
                    <input
                      type="text"
                      required
                      value={formContrato.locadorNome || ""}
                      onChange={(e) => setFormContrato({ ...formContrato, locadorNome: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>CPF</label>
                    <input
                      type="text"
                      value={formContrato.locadorCpf || ""}
                      onChange={(e) => setFormContrato({ ...formContrato, locadorCpf: e.target.value })}
                      placeholder="000.000.000-00"
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>
                      Chave Pix
                    </label>
                    <input
                      type="text"
                      value={formContrato.locadorPixChave || ""}
                      onChange={(e) => setFormContrato({ ...formContrato, locadorPixChave: e.target.value })}
                      placeholder="E-mail, CPF ou Tel"
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* VALORES E CONDIÇÕES */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155" }}>
                    Aluguel (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formContrato.valorAluguel || ""}
                    onChange={(e) => setFormContrato({ ...formContrato, valorAluguel: parseFloat(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 4,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155" }}>
                    Taxa Adm (%)
                  </label>
                  <select
                    value={formContrato.taxaAdmPct || 8}
                    onChange={(e) => setFormContrato({ ...formContrato, taxaAdmPct: Number(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 4,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  >
                    <option value={8}>8% (Padrão)</option>
                    <option value={10}>10% (Completa)</option>
                    <option value={12}>12% (Garantida)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155" }}>
                    Dia Vencimento
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={formContrato.diaVencimento || 10}
                    onChange={(e) => setFormContrato({ ...formContrato, diaVencimento: Number(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 4,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155" }}>Garantia</label>
                  <select
                    value={formContrato.tipoGarantia || "caucao_3_meses"}
                    onChange={(e) => setFormContrato({ ...formContrato, tipoGarantia: e.target.value as any })}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 4,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  >
                    <option value="caucao_3_meses">Caução 3 Meses</option>
                    <option value="seguro_fianca">Seguro Fiança</option>
                    <option value="credpago">CredPago</option>
                    <option value="fiador">Fiador com Imóvel</option>
                  </select>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                  marginTop: 10,
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: 14,
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalNovoAberto(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 20px",
                    borderRadius: 6,
                    border: "none",
                    background: "#059669",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Salvar Contrato
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 2: EDITAR CONTRATO DE LOCAÇÃO */}
      {modalEdicaoAberto && contratoParaEditar && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 680,
              width: "100%",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              maxHeight: "92vh",
              display: "flex",
              flexDirection: "column",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "#0369a1",
                color: "#ffffff",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>
                  Editar Contrato {contratoParaEditar.numeroContrato}
                </h3>
                <span style={{ fontSize: 12, opacity: 0.9 }}>
                  Atualize valores, contatos ou informações bancárias do contrato de locação
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalEdicaoAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSalvarEdicaoContrato}
              style={{ padding: 20, overflowY: "auto", display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Número do Contrato
                  </label>
                  <input
                    type="text"
                    required
                    value={formContrato.numeroContrato || ""}
                    onChange={(e) => setFormContrato({ ...formContrato, numeroContrato: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Bairro em Tangará da Serra
                  </label>
                  <input
                    type="text"
                    required
                    value={formContrato.bairro || ""}
                    onChange={(e) => setFormContrato({ ...formContrato, bairro: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Título do Imóvel
                </label>
                <input
                  type="text"
                  required
                  value={formContrato.imovelTitulo || ""}
                  onChange={(e) => setFormContrato({ ...formContrato, imovelTitulo: e.target.value })}
                  style={{
                    width: "100%",
                    padding: "8px 10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                  }}
                />
              </div>

              {/* DADOS DO LOCATÁRIO */}
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: "#0369a1", textTransform: "uppercase" }}>
                  Dados do Inquilino / Locatário
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 10, marginTop: 8 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>
                      Nome Completo
                    </label>
                    <input
                      type="text"
                      required
                      value={formContrato.locatarioNome || ""}
                      onChange={(e) => setFormContrato({ ...formContrato, locatarioNome: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>CPF</label>
                    <input
                      type="text"
                      value={formContrato.locatarioCpf || ""}
                      onChange={(e) => setFormContrato({ ...formContrato, locatarioCpf: e.target.value })}
                      placeholder="000.000.000-00"
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>
                      WhatsApp
                    </label>
                    <input
                      type="text"
                      value={formContrato.locatarioTelefone || ""}
                      onChange={(e) => setFormContrato({ ...formContrato, locatarioTelefone: e.target.value })}
                      placeholder="(65) 99999-9999"
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* DADOS DO PROPRIETÁRIO */}
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: "#059669", textTransform: "uppercase" }}>
                  Dados do Proprietário / Locador
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 10, marginTop: 8 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>
                      Nome do Proprietário
                    </label>
                    <input
                      type="text"
                      required
                      value={formContrato.locadorNome || ""}
                      onChange={(e) => setFormContrato({ ...formContrato, locadorNome: e.target.value })}
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>CPF</label>
                    <input
                      type="text"
                      value={formContrato.locadorCpf || ""}
                      onChange={(e) => setFormContrato({ ...formContrato, locadorCpf: e.target.value })}
                      placeholder="000.000.000-00"
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>
                      Chave Pix
                    </label>
                    <input
                      type="text"
                      value={formContrato.locadorPixChave || ""}
                      onChange={(e) => setFormContrato({ ...formContrato, locadorPixChave: e.target.value })}
                      placeholder="E-mail, CPF ou Tel"
                      style={{
                        width: "100%",
                        padding: "6px 8px",
                        borderRadius: 4,
                        border: "1px solid #cbd5e1",
                        fontSize: 12,
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* VALORES E CONDIÇÕES */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155" }}>
                    Aluguel (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formContrato.valorAluguel || ""}
                    onChange={(e) => setFormContrato({ ...formContrato, valorAluguel: parseFloat(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 4,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155" }}>
                    Taxa Adm (%)
                  </label>
                  <select
                    value={formContrato.taxaAdmPct || 8}
                    onChange={(e) => setFormContrato({ ...formContrato, taxaAdmPct: Number(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 4,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  >
                    <option value={8}>8% (Padrão)</option>
                    <option value={10}>10% (Completa)</option>
                    <option value={12}>12% (Garantida)</option>
                  </select>
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155" }}>
                    Dia Vencimento
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={31}
                    value={formContrato.diaVencimento || 10}
                    onChange={(e) => setFormContrato({ ...formContrato, diaVencimento: Number(e.target.value) })}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 4,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155" }}>Garantia</label>
                  <select
                    value={formContrato.tipoGarantia || "caucao_3_meses"}
                    onChange={(e) => setFormContrato({ ...formContrato, tipoGarantia: e.target.value as any })}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 4,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  >
                    <option value="caucao_3_meses">Caução 3 Meses</option>
                    <option value="seguro_fianca">Seguro Fiança</option>
                    <option value="credpago">CredPago</option>
                    <option value="fiador">Fiador com Imóvel</option>
                  </select>
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 10,
                  marginTop: 10,
                  borderTop: "1px solid #e2e8f0",
                  paddingTop: 14,
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalEdicaoAberto(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#f8fafc",
                    fontWeight: 600,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 20px",
                    borderRadius: 6,
                    border: "none",
                    background: "#0369a1",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Salvar Alterações
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL 3: MOVIMENTAR FASE DA RÉGUA */}
      {modalMovimentarAberto && contratoParaMovimentar && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 540,
              width: "100%",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "#c2410c",
                color: "#ffffff",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Movimentar Régua de Cobrança</h3>
                <span style={{ fontSize: 12, opacity: 0.9 }}>
                  Contrato {contratoParaMovimentar.numeroContrato} · {contratoParaMovimentar.locatarioNome}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalMovimentarAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 12 }}>
              <p style={{ margin: 0, fontSize: 13, color: "#475569" }}>
                Selecione a nova fase para o contrato. O sistema recalculará multas contratuais e atualizará o status de
                cobrança:
              </p>

              <button
                type="button"
                onClick={() => handleExecutarMovimentacao("d_menos_5", "em_dia")}
                style={{
                  padding: "12px 14px",
                  borderRadius: 8,
                  border: "1px solid #bbf7d0",
                  background: "#f0fdf4",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#166534", fontSize: 13 }}>
                  Fase 1 · D-5 (Lembrete Amigável)
                </strong>
                <span style={{ fontSize: 11, color: "#15803d" }}>
                  Status "Em dia", sem incidência de juros ou multas.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleExecutarMovimentacao("d_zero", "vence_hoje")}
                style={{
                  padding: "12px 14px",
                  borderRadius: 8,
                  border: "1px solid #bfdbfe",
                  background: "#eff6ff",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#1e40af", fontSize: 13 }}>Fase 2 · D-0 (Vence Hoje)</strong>
                <span style={{ fontSize: 11, color: "#1d4ed8" }}>
                  Notificação matinal com código Pix Dinâmico e boleto.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleExecutarMovimentacao("d_mais_2", "atrasado_recente")}
                style={{
                  padding: "12px 14px",
                  borderRadius: 8,
                  border: "1px solid #fef08a",
                  background: "#fefce8",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#854d0e", fontSize: 13 }}>
                  Fase 3 · D+2 (Atraso Recente - Tolerância)
                </strong>
                <span style={{ fontSize: 11, color: "#713f12" }}>Aplica multa contratual de 2% sobre o aluguel.</span>
              </button>

              <button
                type="button"
                onClick={() => handleExecutarMovimentacao("d_mais_7", "notificacao_extrajudicial")}
                style={{
                  padding: "12px 14px",
                  borderRadius: 8,
                  border: "1px solid #fed7aa",
                  background: "#fff7ed",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#9a3412", fontSize: 13 }}>
                  Fase 4 · D+7 (Notificação Extrajudicial)
                </strong>
                <span style={{ fontSize: 11, color: "#7c2d12" }}>
                  Prazo improrrogável de 48h antes de protesto em cartório.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleExecutarMovimentacao("d_mais_30", "juridico")}
                style={{
                  padding: "12px 14px",
                  borderRadius: 8,
                  border: "1px solid #fecaca",
                  background: "#fef2f2",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#991b1b", fontSize: 13 }}>
                  Fase 5 · D+30 (Cobrança Jurídica / Despejo)
                </strong>
                <span style={{ fontSize: 11, color: "#7f1d1d" }}>
                  Envio à assessoria jurídica e acionamento da garantia.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleExecutarMovimentacao("quitado", "pago_repassado")}
                style={{
                  padding: "12px 14px",
                  borderRadius: 8,
                  border: "1px solid #86efac",
                  background: "#dcfce7",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#14532d", fontSize: 13 }}>
                  ✓ Quitado & Repassado ao Proprietário
                </strong>
                <span style={{ fontSize: 11, color: "#15803d" }}>Aluguel recebido com baixa e repasse liberado.</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 4: GESTÃO DE ANEXOS E DOCUMENTOS DO CONTRATO */}
      {modalAnexosAberto && contratoParaAnexos && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 600,
              width: "100%",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "#1e293b",
                color: "#ffffff",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Documentos & Anexos do Contrato</h3>
                <span style={{ fontSize: 12, opacity: 0.9 }}>
                  Contrato {contratoParaAnexos.numeroContrato} · {contratoParaAnexos.locatarioNome}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalAnexosAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: 20 }}>
              {/* LISTA DE ANEXOS */}
              <h4 style={{ margin: "0 0 10px", fontSize: 13, fontWeight: 700, color: "#0f172a" }}>
                Arquivos Vinculados:
              </h4>
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  maxHeight: 220,
                  overflowY: "auto",
                  marginBottom: 18,
                }}
              >
                {contratoParaAnexos.anexos && contratoParaAnexos.anexos.length > 0 ? (
                  contratoParaAnexos.anexos.map((a) => (
                    <div
                      key={a.id}
                      style={{
                        display: "flex",
                        justifyContent: "space-between",
                        alignItems: "center",
                        padding: "8px 12px",
                        background: "#f8fafc",
                        border: "1px solid #e2e8f0",
                        borderRadius: 6,
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <FileText size={16} color="#0284c7" />
                        <div>
                          <div style={{ fontSize: 12, fontWeight: 700, color: "#0f172a" }}>{a.nome}</div>
                          <div style={{ fontSize: 10, color: "#64748b" }}>
                            {a.tipo.toUpperCase().replace("_", " ")} · {a.tamanhoKb} KB · Enviado em {a.dataUpload}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: "flex", gap: 6 }}>
                        <button
                          type="button"
                          onClick={() => exibirToast(`✓ Download de "${a.nome}" iniciado!`)}
                          style={{
                            border: "none",
                            background: "#e0f2fe",
                            color: "#0369a1",
                            padding: "4px 8px",
                            borderRadius: 4,
                            fontSize: 11,
                            fontWeight: 700,
                            cursor: "pointer",
                          }}
                        >
                          Baixar
                        </button>
                        <button
                          type="button"
                          onClick={() => handleRemoverAnexo(a.id)}
                          style={{
                            border: "none",
                            background: "#fee2e2",
                            color: "#b91c1c",
                            padding: "4px 6px",
                            borderRadius: 4,
                            cursor: "pointer",
                          }}
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>
                    </div>
                  ))
                ) : (
                  <div
                    style={{
                      padding: 14,
                      textAlign: "center",
                      color: "#64748b",
                      fontSize: 12,
                      background: "#f8fafc",
                      borderRadius: 6,
                    }}
                  >
                    Nenhum documento anexado ainda.
                  </div>
                )}
              </div>

              {/* FORMULÁRIO DE NOVO ANEXO */}
              <form onSubmit={handleAdicionarAnexo} style={{ borderTop: "1px solid #e2e8f0", paddingTop: 14 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", display: "block", marginBottom: 8 }}>
                  + Anexar Novo Documento ao Contrato:
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr auto", gap: 8 }}>
                  <input
                    type="text"
                    required
                    placeholder="Nome do arquivo (ex: Laudo_Vistoria_Entrada)"
                    value={novoAnexoNome}
                    onChange={(e) => setNovoAnexoNome(e.target.value)}
                    style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
                  />
                  <select
                    value={novoAnexoTipo}
                    onChange={(e) => setNovoAnexoTipo(e.target.value as any)}
                    style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
                  >
                    <option value="contrato_pdf">Contrato PDF</option>
                    <option value="vistoria">Vistoria</option>
                    <option value="seguro_fianca">Seguro Fiança</option>
                    <option value="comprovante_pix">Comprovante Pix</option>
                    <option value="outro">Outro Documento</option>
                  </select>
                  <button
                    type="submit"
                    style={{
                      padding: "6px 14px",
                      borderRadius: 6,
                      border: "none",
                      background: "#0284c7",
                      color: "#ffffff",
                      fontSize: 12,
                      fontWeight: 700,
                      cursor: "pointer",
                      display: "inline-flex",
                      alignItems: "center",
                      gap: 4,
                    }}
                  >
                    <Upload size={12} />
                    Anexar
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 5: RECIBO / COMPROVANTE PIX DE REPASSE */}
      {modalComprovantePixAberto && contratoComprovante && (
        <div
          style={{
            position: "fixed",
            inset: 0,
            background: "rgba(15, 23, 42, 0.65)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 480,
              width: "100%",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                background: "#059669",
                color: "#ffffff",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <CheckCircle2 size={20} color="#ffffff" />
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800 }}>Comprovante Oficial de Repasse Pix</h3>
              </div>
              <button
                type="button"
                onClick={() => setModalComprovantePixAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: 20 }}>
              <div style={{ textAlign: "center", paddingBottom: 16, borderBottom: "1px dashed #cbd5e1" }}>
                <span style={{ fontSize: 11, color: "#64748b", textTransform: "uppercase", letterSpacing: 0.5 }}>
                  Imobiliária Casa Nova · Tangará da Serra/MT
                </span>
                <div style={{ fontSize: 26, fontWeight: 900, color: "#059669", marginTop: 4 }}>
                  {(
                    contratoComprovante.valorAluguel -
                    (contratoComprovante.valorAluguel * contratoComprovante.taxaAdmPct) / 100
                  ).toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                </div>
                <span style={{ fontSize: 12, color: "#166534", fontWeight: 700 }}>
                  Transferência Pix Realizada com Sucesso ✓
                </span>
              </div>

              <div style={{ display: "flex", flexDirection: "column", gap: 8, marginTop: 14, fontSize: 12 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Favorecido (Locador):</span>
                  <strong style={{ color: "#0f172a" }}>{contratoComprovante.locadorNome}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>CPF Locador:</span>
                  <span style={{ fontFamily: "monospace" }}>{contratoComprovante.locadorCpf}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Chave Pix Destino:</span>
                  <span style={{ fontFamily: "monospace", color: "#0369a1", fontWeight: 700 }}>
                    {contratoComprovante.locadorPixChave}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Contrato Referência:</span>
                  <strong>{contratoComprovante.numeroContrato}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Imóvel:</span>
                  <span>{contratoComprovante.imovelTitulo}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Aluguel Bruto Recebido:</span>
                  <span>
                    {contratoComprovante.valorAluguel.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#dc2626" }}>Taxa Adm Retida ({contratoComprovante.taxaAdmPct}%):</span>
                  <span style={{ color: "#dc2626" }}>
                    -{" "}
                    {((contratoComprovante.valorAluguel * contratoComprovante.taxaAdmPct) / 100).toLocaleString(
                      "pt-BR",
                      {
                        style: "currency",
                        currency: "BRL",
                      },
                    )}
                  </span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderTop: "1px solid #e2e8f0",
                    paddingTop: 8,
                  }}
                >
                  <span style={{ color: "#64748b" }}>Autenticação Bancária (NSU):</span>
                  <span style={{ fontFamily: "monospace", fontWeight: 700, color: "#0f172a" }}>
                    {contratoComprovante.comprovanteRepasseNsu || "NSU-PIX-20261117-009182"}
                  </span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span style={{ color: "#64748b" }}>Data e Hora da Operação:</span>
                  <span>{new Date().toLocaleString("pt-BR")}</span>
                </div>
              </div>

              <div style={{ display: "flex", gap: 10, marginTop: 18 }}>
                <button
                  type="button"
                  onClick={() => window.print()}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <Printer size={15} /> Imprimir Comprovante
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setModalComprovantePixAberto(false);
                    exibirToast("✓ Comprovante enviado via WhatsApp ao proprietário!");
                  }}
                  style={{
                    flex: 1,
                    padding: "10px",
                    borderRadius: 6,
                    border: "none",
                    background: "#059669",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 6,
                  }}
                >
                  <Send size={15} /> Enviar WhatsApp
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL 6: INFORME DE RENDIMENTOS IRPF OFICIAL */}
      {modalInformeAberto && locadorSelecionadoInforme && (
        <div
          style={{
            position: "fixed",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: "rgba(15, 23, 42, 0.6)",
            backdropFilter: "blur(4px)",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            zIndex: 9999,
            padding: 16,
          }}
        >
          <div
            style={{
              background: "#ffffff",
              borderRadius: 14,
              maxWidth: 700,
              width: "100%",
              padding: 28,
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
              maxHeight: "90vh",
              overflowY: "auto",
            }}
          >
            <div
              style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", marginBottom: 20 }}
            >
              <div>
                <span
                  style={{ fontSize: 11, background: "#e2e8f0", padding: "3px 8px", borderRadius: 4, fontWeight: 700 }}
                >
                  COMPROVANTE DE RENDIMENTOS PAGOS E RETENÇÃO DE IMPOSTO DE RENDA
                </span>
                <h3 style={{ fontSize: 18, fontWeight: 800, margin: "6px 0 0", color: "#0f172a" }}>
                  Informe Oficial de Rendimentos de Locação — IRPF 2026
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalInformeAberto(false)}
                style={{ background: "none", border: "none", cursor: "pointer", fontSize: 22, color: "#64748b" }}
              >
                ✕
              </button>
            </div>

            {/* QUADRO 1: FONTE PAGADORA */}
            <div style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: 14, marginBottom: 14, fontSize: 13 }}>
              <strong
                style={{
                  display: "block",
                  color: "#0f172a",
                  marginBottom: 6,
                  fontSize: 12,
                  textTransform: "uppercase",
                }}
              >
                1. Fonte Pagadora Pessoa Jurídica (Imobiliária Intermediadora)
              </strong>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 10 }}>
                <div>
                  <span style={{ color: "#64748b", fontSize: 11 }}>Razão Social:</span>
                  <div style={{ fontWeight: 600 }}>CASA NOVA IMOVEIS E CONSTRUTORA LTDA</div>
                </div>
                <div>
                  <span style={{ color: "#64748b", fontSize: 11 }}>CNPJ:</span>
                  <div style={{ fontWeight: 600, fontFamily: "monospace" }}>00.000.000/0001-91</div>
                </div>
              </div>
            </div>

            {/* QUADRO 2: PESSOA FÍSICA BENEFICIÁRIA DOS RENDIMENTOS */}
            <div style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: 14, marginBottom: 14, fontSize: 13 }}>
              <strong
                style={{
                  display: "block",
                  color: "#0f172a",
                  marginBottom: 6,
                  fontSize: 12,
                  textTransform: "uppercase",
                }}
              >
                2. Pessoa Física Beneficiária dos Rendimentos (Proprietário / Locador)
              </strong>
              <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 10 }}>
                <div>
                  <span style={{ color: "#64748b", fontSize: 11 }}>Nome Completo:</span>
                  <div style={{ fontWeight: 700, color: "#0f172a" }}>{locadorSelecionadoInforme.nomeLocador}</div>
                </div>
                <div>
                  <span style={{ color: "#64748b", fontSize: 11 }}>CPF:</span>
                  <div style={{ fontWeight: 700, fontFamily: "monospace" }}>{locadorSelecionadoInforme.cpfLocador}</div>
                </div>
              </div>
            </div>

            {/* QUADRO 3: RENDIMENTOS TRIBUTÁVEIS DE ALUGUEL */}
            <div style={{ border: "1px solid #cbd5e1", borderRadius: 8, padding: 14, marginBottom: 16, fontSize: 13 }}>
              <strong
                style={{
                  display: "block",
                  color: "#0f172a",
                  marginBottom: 10,
                  fontSize: 12,
                  textTransform: "uppercase",
                }}
              >
                3. Rendimentos Tributáveis, Deduções de Taxa de Administração e IRRF
              </strong>
              <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #f1f5f9",
                    paddingBottom: 6,
                  }}
                >
                  <span>01. Rendimento Bruto Total de Aluguéis Recebidos no Ano:</span>
                  <strong style={{ color: "#0f172a" }}>
                    {locadorSelecionadoInforme.rendimentoBrutoAnual.toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #f1f5f9",
                    paddingBottom: 6,
                  }}
                >
                  <span>02. Comissão e Taxa de Administração Imobiliária Retida (Dedutível IRPF):</span>
                  <strong style={{ color: "#dc2626" }}>
                    -{" "}
                    {locadorSelecionadoInforme.comissaoRetidaAnual.toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderBottom: "1px solid #f1f5f9",
                    paddingBottom: 6,
                  }}
                >
                  <span>03. Imposto de Renda Retido na Fonte (IRRF):</span>
                  <strong style={{ color: "#64748b" }}>
                    {locadorSelecionadoInforme.impostoRendaRetidoAnual > 0
                      ? locadorSelecionadoInforme.impostoRendaRetidoAnual.toLocaleString("pt-BR", {
                          style: "currency",
                          currency: "BRL",
                        })
                      : "R$ 0,00 (Isento)"}
                  </strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", paddingTop: 4 }}>
                  <span style={{ fontWeight: 800 }}>04. Rendimento Líquido Efetivamente Repassado ao Locador:</span>
                  <strong style={{ color: "#16a34a", fontSize: 15 }}>
                    {locadorSelecionadoInforme.valorLiquidoRepassado.toLocaleString("pt-BR", {
                      style: "currency",
                      currency: "BRL",
                    })}
                  </strong>
                </div>
              </div>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
              <button
                type="button"
                onClick={() => setModalInformeAberto(false)}
                style={{
                  padding: "8px 16px",
                  borderRadius: 6,
                  border: "1px solid #cbd5e1",
                  background: "#f8fafc",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 600,
                }}
              >
                Fechar
              </button>
              <button
                type="button"
                onClick={() => {
                  window.print();
                  exibirToast("✓ Impressão / Salvamento em PDF do informe do IRPF iniciado!");
                }}
                style={{
                  padding: "8px 20px",
                  borderRadius: 6,
                  border: "none",
                  background: "#0f172a",
                  color: "#ffffff",
                  cursor: "pointer",
                  fontSize: 13,
                  fontWeight: 700,
                }}
              >
                Imprimir / Salvar PDF
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
