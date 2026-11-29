import { CheckCircle2, Edit, FileText, Paperclip, Plus, Printer, Send, Trash2, Upload, X } from "lucide-react";
import type React from "react";
import { useState } from "react";
import { fetchAutenticado } from "../lib/api";

export interface AnexoOtica {
  id: string;
  nome: string;
  tipo: "receita_oftalmo" | "garantia_lentes" | "comprovante_pagamento";
  tamanhoKb: number;
  dataUpload: string;
}

export interface LojaOticaFisica {
  id: string;
  nome: string;
  tipo: string;
  endereco: string;
  telefone: string;
  gerente: string;
  caixaStatus: "aberto" | "fechado";
  saldoCaixa: number;
  totalVendasDia: number;
}

export interface OsLaboratorio {
  id: string;
  numeroOs: string;
  lojaId: string;
  clienteNome: string;
  clienteCpf?: string;
  clienteTelefone: string;
  medicoOftalmo: string;
  armacaoModelo: string;
  lenteTipo: string;
  grauOD: string; // Olho Direito
  grauOE: string; // Olho Esquerdo
  dnpMm: number;
  status: "laboratorio_corte" | "montagem_conferencia" | "pronto_retirada" | "entregue";
  dataEntrada: string;
  previsaoPronto: string;
  nfceChaveAcesso?: string;
  valorTotal: number;
  formaPagamento?: string;
  anexos?: AnexoOtica[];
}

const STORAGE_OS_KEY = "casanova_otica_os_v2";
const STORAGE_LOJAS_KEY = "casanova_otica_lojas_v2";

const LOJAS_TANGARA: LojaOticaFisica[] = [
  {
    id: "loja-01",
    nome: "Loja 01 · Matriz Centro",
    tipo: "Loja Principal & Laboratório Central",
    endereco: "Av. Brasil, nº 1.200 · Centro · Tangará da Serra/MT",
    telefone: "(65) 3326-1100",
    gerente: "Marcos Rogério Paiva",
    caixaStatus: "aberto",
    saldoCaixa: 1450.0,
    totalVendasDia: 7890.0,
  },
  {
    id: "loja-02",
    nome: "Loja 02 · Shopping Serra Sul",
    tipo: "Filial Shopping / Galeria",
    endereco: "Av. Tancredo Neves, nº 2.450 · Shopping Serra Sul",
    telefone: "(65) 3326-4422",
    gerente: "Carla Vanessa Diniz",
    caixaStatus: "aberto",
    saldoCaixa: 890.0,
    totalVendasDia: 4320.0,
  },
  {
    id: "loja-03",
    nome: "Loja 03 · Tangará Shopping Center",
    tipo: "Filial Premium",
    endereco: "Rua Antônio Hortolani, nº 310 · Tangará Shopping",
    telefone: "(65) 3326-8890",
    gerente: "Rodrigo Alencar Silva",
    caixaStatus: "aberto",
    saldoCaixa: 1120.0,
    totalVendasDia: 6150.0,
  },
  {
    id: "loja-04",
    nome: "Loja 04 · Filial Vila Alta",
    tipo: "Filial Bairro & Crediário Próprio",
    endereco: "Av. Ismael José do Nascimento, nº 540 · Vila Alta",
    telefone: "(65) 3326-7733",
    gerente: "Aline Cristina Barros",
    caixaStatus: "aberto",
    saldoCaixa: 640.0,
    totalVendasDia: 3280.0,
  },
];

const ORDENS_SERVICO_INICIAIS: OsLaboratorio[] = [
  {
    id: "os-01",
    numeroOs: "OS-LAB-2026-0418",
    lojaId: "loja-01",
    clienteNome: "Sebastião Moreira de Souza",
    clienteCpf: "034.***.***-18",
    clienteTelefone: "(65) 99981-2233",
    medicoOftalmo: "Dr. Marcelo Castilho (CRM-MT 4812)",
    armacaoModelo: "Ray-Ban RB5228 Acetato Havana",
    lenteTipo: "Multifocal Digital Varilux Physio Crizal Sapphire",
    grauOD: "+2.25 Cil -0.75 Eixo 180° Ad +2.00",
    grauOE: "+2.00 Cil -0.50 Eixo 175° Ad +2.00",
    dnpMm: 64,
    status: "montagem_conferencia",
    dataEntrada: "16/11/2026",
    previsaoPronto: "18/11/2026",
    valorTotal: 1890.0,
    formaPagamento: "Cartão de Crédito 6x",
    anexos: [
      {
        id: "anx-1",
        nome: "Receita_Dr_Marcelo_Castilho.pdf",
        tipo: "receita_oftalmo",
        tamanhoKb: 340,
        dataUpload: "16/11/2026",
      },
      {
        id: "anx-2",
        nome: "Certificado_Garantia_Varilux.pdf",
        tipo: "garantia_lentes",
        tamanhoKb: 510,
        dataUpload: "16/11/2026",
      },
    ],
  },
  {
    id: "os-02",
    numeroOs: "OS-LAB-2026-0419",
    lojaId: "loja-01",
    clienteNome: "Luciana Vasconcelos Prado",
    clienteCpf: "078.***.***-91",
    clienteTelefone: "(65) 99654-1100",
    medicoOftalmo: "Dra. Renata Zanchet (CRM-MT 5201)",
    armacaoModelo: "Vogue Eyewear Metal Dourado VO4067",
    lenteTipo: "Visão Simples 1.67 Asférica Blue Light",
    grauOD: "-4.50 Cil -1.25 Eixo 90°",
    grauOE: "-4.75 Cil -1.00 Eixo 85°",
    dnpMm: 62,
    status: "pronto_retirada",
    dataEntrada: "15/11/2026",
    previsaoPronto: "17/11/2026",
    nfceChaveAcesso: "51261100000000000191650010000048191000048194",
    valorTotal: 1350.0,
    formaPagamento: "Pix Dinâmico",
    anexos: [
      {
        id: "anx-3",
        nome: "Receita_Dra_Renata_Zanchet.jpg",
        tipo: "receita_oftalmo",
        tamanhoKb: 780,
        dataUpload: "15/11/2026",
      },
    ],
  },
  {
    id: "os-03",
    numeroOs: "OS-LAB-2026-0420",
    lojaId: "loja-02",
    clienteNome: "Antônio Carlos Figueiredo",
    clienteCpf: "125.***.***-44",
    clienteTelefone: "(65) 99912-8877",
    medicoOftalmo: "Dr. Marcelo Castilho (CRM-MT 4812)",
    armacaoModelo: "Oakley Metal Crosslink Pitch",
    lenteTipo: "Transitions Gen 8 Cinza Antirreflexo",
    grauOD: "+1.50 Esférico Puro",
    grauOE: "+1.50 Esférico Puro",
    dnpMm: 65,
    status: "entregue",
    dataEntrada: "12/11/2026",
    previsaoPronto: "14/11/2026",
    nfceChaveAcesso: "51261100000000000191650010000048201000048209",
    valorTotal: 1620.0,
    formaPagamento: "Cartão de Débito",
    anexos: [
      {
        id: "anx-4",
        nome: "Receita_Dr_Marcelo_Oakley.pdf",
        tipo: "receita_oftalmo",
        tamanhoKb: 420,
        dataUpload: "12/11/2026",
      },
      {
        id: "anx-5",
        nome: "Garantia_Transitions_Gen8.pdf",
        tipo: "garantia_lentes",
        tamanhoKb: 310,
        dataUpload: "14/11/2026",
      },
    ],
  },
  {
    id: "os-04",
    numeroOs: "OS-LAB-2026-0421",
    lojaId: "loja-03",
    clienteNome: "Fernanda Mayara Becker",
    clienteCpf: "099.***.***-62",
    clienteTelefone: "(65) 99801-4433",
    medicoOftalmo: "Dra. Fabiana Toledo (CRM-MT 6104)",
    armacaoModelo: "Prada Eyewear Cat Eye Acetato Preto",
    lenteTipo: "Multifocal Kodak Precise Poly Crizal",
    grauOD: "+1.75 Cil -0.50 Eixo 15° Ad +1.75",
    grauOE: "+2.00 Cil -0.75 Eixo 165° Ad +1.75",
    dnpMm: 61,
    status: "laboratorio_corte",
    dataEntrada: "17/11/2026",
    previsaoPronto: "19/11/2026",
    valorTotal: 2150.0,
    formaPagamento: "Crediário Próprio 10x",
    anexos: [
      {
        id: "anx-6",
        nome: "Receita_Dra_Fabiana_Prada.pdf",
        tipo: "receita_oftalmo",
        tamanhoKb: 590,
        dataUpload: "17/11/2026",
      },
    ],
  },
];

export default function PainelOticaNfceCaixa() {
  const [lojas, setLojas] = useState<LojaOticaFisica[]>(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_LOJAS_KEY);
      if (salvo) return JSON.parse(salvo);
    } catch (e) {
      console.warn("Erro ao ler localStorage de lojas", e);
    }
    return LOJAS_TANGARA;
  });

  const [lojaSelecionadaId, setLojaSelecionadaId] = useState<string>(() => lojas[0]?.id || "loja-01");
  const lojaSelecionada = lojas.find((l) => l.id === lojaSelecionadaId) || lojas[0]!;

  const [aba, setAba] = useState<"lojas" | "laboratorio" | "pdv_nfce">("lojas");

  const [ordensServico, setOrdensServico] = useState<OsLaboratorio[]>(() => {
    try {
      const salvo = localStorage.getItem(STORAGE_OS_KEY);
      if (salvo) return JSON.parse(salvo);
    } catch (e) {
      console.warn("Erro ao ler localStorage de OS otica", e);
    }
    return ORDENS_SERVICO_INICIAIS;
  });

  const [toast, setToast] = useState<string | null>(null);

  // Modais
  const [modalNovaOsAberto, setModalNovaOsAberto] = useState(false);
  const [modalEdicaoOsAberto, setModalEdicaoOsAberto] = useState(false);
  const [osParaEditar, setOsParaEditar] = useState<OsLaboratorio | null>(null);

  const [modalMovimentarOsAberto, setModalMovimentarOsAberto] = useState(false);
  const [osParaMovimentar, setOsParaMovimentar] = useState<OsLaboratorio | null>(null);

  const [modalAnexosOsAberto, setModalAnexosOsAberto] = useState(false);
  const [osParaAnexos, setOsParaAnexos] = useState<OsLaboratorio | null>(null);
  const [novoAnexoNome, setNovoAnexoNome] = useState("");
  const [novoAnexoTipo, setNovoAnexoTipo] = useState<AnexoOtica["tipo"]>("receita_oftalmo");

  // Venda PDV
  const [clientePdv, setClientePdv] = useState("");
  const [cpfPdv, setCpfPdv] = useState("");
  const [itemPdv, setItemPdv] = useState("");
  const [ncmPdv, setNcmPdv] = useState("");
  const [valorPdv, setValorPdv] = useState(0);
  const [formaPdv, setFormaPdv] = useState("Pix Dinâmico");
  const [emitindoPdv, setEmitindoPdv] = useState(false);
  // NFC-e devolvida pelo servidor (Focus NFe). Chave, número e protocolo só existem se o provedor devolveu.
  const [notaPdv, setNotaPdv] = useState<{
    estado: string;
    numeroNfce: string | null;
    chaveAcesso: string | null;
    protocoloAutorizacao: string | null;
    cnpjEmitente: string;
    ambiente: string;
    mensagem: string | null;
  } | null>(null);

  // Form states para Nova/Edição OS
  const [formOs, setFormOs] = useState<Partial<OsLaboratorio>>({});

  const exibirToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(null), 4000);
  };

  const atualizarEGuardarOs = (novasOs: OsLaboratorio[]) => {
    setOrdensServico(novasOs);
    try {
      localStorage.setItem(STORAGE_OS_KEY, JSON.stringify(novasOs));
    } catch (e) {
      console.warn("Erro ao salvar localStorage de OS", e);
    }
  };

  const atualizarEGuardarLojas = (novasLojas: LojaOticaFisica[]) => {
    setLojas(novasLojas);
    try {
      localStorage.setItem(STORAGE_LOJAS_KEY, JSON.stringify(novasLojas));
    } catch (e) {
      console.warn("Erro ao salvar localStorage de lojas", e);
    }
  };

  // ABRIR FORMULÁRIO DE NOVA OS
  const abrirModalNovaOs = () => {
    setFormOs({
      numeroOs: `OS-LAB-2026-${String(Math.floor(Math.random() * 800) + 430)}`,
      lojaId: lojaSelecionada.id,
      clienteNome: "",
      clienteCpf: "",
      clienteTelefone: "",
      medicoOftalmo: "Dr. Marcelo Castilho (CRM-MT 4812)",
      armacaoModelo: "",
      lenteTipo: "Multifocal Digital Antirreflexo",
      grauOD: "+1.50 Cil -0.50 Eixo 180° Ad +2.00",
      grauOE: "+1.50 Cil -0.50 Eixo 180° Ad +2.00",
      dnpMm: 63,
      status: "laboratorio_corte",
      dataEntrada: new Date().toLocaleDateString("pt-BR"),
      previsaoPronto: new Date(Date.now() + 2 * 86400000).toLocaleDateString("pt-BR"),
      valorTotal: 1450,
      formaPagamento: "Cartão de Crédito 6x",
    });
    setModalNovaOsAberto(true);
  };

  // SALVAR NOVA OS
  const handleSalvarNovaOs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formOs.clienteNome?.trim() || !formOs.armacaoModelo?.trim()) {
      exibirToast("Preencha nome do cliente e modelo da armação!");
      return;
    }

    const nova: OsLaboratorio = {
      id: `os-${Date.now()}`,
      numeroOs: formOs.numeroOs || `OS-LAB-2026-${Date.now().toString().slice(-4)}`,
      lojaId: formOs.lojaId || lojaSelecionada.id,
      clienteNome: formOs.clienteNome,
      clienteCpf: formOs.clienteCpf || "000.***.***-00",
      clienteTelefone: formOs.clienteTelefone || "(65) 99999-0000",
      medicoOftalmo: formOs.medicoOftalmo || "Dr. Marcelo Castilho (CRM-MT 4812)",
      armacaoModelo: formOs.armacaoModelo,
      lenteTipo: formOs.lenteTipo || "Visão Simples Antirreflexo",
      grauOD: formOs.grauOD || "0.00",
      grauOE: formOs.grauOE || "0.00",
      dnpMm: Number(formOs.dnpMm) || 63,
      status: "laboratorio_corte",
      dataEntrada: formOs.dataEntrada || new Date().toLocaleDateString("pt-BR"),
      previsaoPronto: formOs.previsaoPronto || new Date(Date.now() + 2 * 86400000).toLocaleDateString("pt-BR"),
      valorTotal: Number(formOs.valorTotal) || 1200,
      formaPagamento: formOs.formaPagamento || "Pix Dinâmico",
      anexos: [
        {
          id: `anx-${Date.now()}`,
          nome: `Receita_${formOs.clienteNome?.replace(/\\s+/g, "_")}.pdf`,
          tipo: "receita_oftalmo",
          tamanhoKb: 450,
          dataUpload: new Date().toLocaleDateString("pt-BR"),
        },
      ],
    };

    const atualizadas = [nova, ...ordensServico];
    atualizarEGuardarOs(atualizadas);

    // Incrementa vendas da loja
    const lojasAtualizadas = lojas.map((l) =>
      l.id === nova.lojaId ? { ...l, totalVendasDia: l.totalVendasDia + nova.valorTotal } : l,
    );
    atualizarEGuardarLojas(lojasAtualizadas);

    setModalNovaOsAberto(false);
    exibirToast(`✓ ${nova.numeroOs} gerada com sucesso e enviada ao Laboratório Central de Tangará!`);
  };

  // ABRIR EDIÇÃO DE OS
  const abrirEdicaoOs = (os: OsLaboratorio) => {
    setOsParaEditar(os);
    setFormOs({ ...os });
    setModalEdicaoOsAberto(true);
  };

  // SALVAR EDIÇÃO DE OS
  const handleSalvarEdicaoOs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!osParaEditar) return;

    const atualizadas = ordensServico.map((os) => {
      if (os.id === osParaEditar.id) {
        return {
          ...os,
          ...formOs,
          valorTotal: Number(formOs.valorTotal) || os.valorTotal,
          dnpMm: Number(formOs.dnpMm) || os.dnpMm,
        } as OsLaboratorio;
      }
      return os;
    });

    atualizarEGuardarOs(atualizadas);
    setModalEdicaoOsAberto(false);
    setOsParaEditar(null);
    exibirToast(`✓ ${formOs.numeroOs} atualizada com sucesso!`);
  };

  // EXCLUIR / CANCELAR OS
  const handleExcluirOs = (id: string, numero: string) => {
    if (!window.confirm(`Deseja realmente cancelar e excluir a ordem de serviço "${numero}"?`)) {
      return;
    }
    const filtradas = ordensServico.filter((os) => os.id !== id);
    atualizarEGuardarOs(filtradas);
    exibirToast(`✓ Ordem de serviço ${numero} cancelada com sucesso!`);
  };

  // MOVIMENTAR STATUS DO LABORATÓRIO
  const handleMudarStatusOs = (novoStatus: OsLaboratorio["status"]) => {
    if (!osParaMovimentar) return;

    const atualizadas = ordensServico.map((os) => (os.id === osParaMovimentar.id ? { ...os, status: novoStatus } : os));

    atualizarEGuardarOs(atualizadas);
    setModalMovimentarOsAberto(false);
    setOsParaMovimentar(null);
    exibirToast(`✓ Status da OS atualizado para "${novoStatus.replace("_", " ").toUpperCase()}"!`);
  };

  // GESTÃO DE ANEXOS DA OS
  const handleAdicionarAnexoOs = (e: React.FormEvent) => {
    e.preventDefault();
    if (!osParaAnexos || !novoAnexoNome.trim()) return;

    const novoAnx: AnexoOtica = {
      id: `anx-${Date.now()}`,
      nome: novoAnexoNome.endsWith(".pdf") || novoAnexoNome.endsWith(".jpg") ? novoAnexoNome : `${novoAnexoNome}.pdf`,
      tipo: novoAnexoTipo,
      tamanhoKb: Math.floor(Math.random() * 800) + 150,
      dataUpload: new Date().toLocaleDateString("pt-BR"),
    };

    const atualizadas = ordensServico.map((os) => {
      if (os.id === osParaAnexos.id) {
        const anexos = os.anexos ? [...os.anexos, novoAnx] : [novoAnx];
        return { ...os, anexos };
      }
      return os;
    });

    atualizarEGuardarOs(atualizadas);
    setOsParaAnexos(atualizadas.find((os) => os.id === osParaAnexos.id) || null);
    setNovoAnexoNome("");
    exibirToast(`✓ Documento "${novoAnx.nome}" anexado à OS!`);
  };

  const handleRemoverAnexoOs = (anexoId: string) => {
    if (!osParaAnexos) return;
    const atualizadas = ordensServico.map((os) => {
      if (os.id === osParaAnexos.id) {
        const anexos = (os.anexos || []).filter((a) => a.id !== anexoId);
        return { ...os, anexos };
      }
      return os;
    });

    atualizarEGuardarOs(atualizadas);
    setOsParaAnexos(atualizadas.find((os) => os.id === osParaAnexos.id) || null);
    exibirToast("✓ Anexo removido da OS!");
  };

  // DISPARAR AVISO ÓCULOS PRONTOS VIA WHATSAPP
  const enviarAvisoOculosProntos = (os: OsLaboratorio) => {
    const nomeLoja = lojas.find((l) => l.id === os.lojaId)?.nome || "Loja Casa Nova";
    const msg = `Olá ${os.clienteNome}! Seus óculos (${os.armacaoModelo}) ficaram prontos no Laboratório Casa Nova e já estão disponíveis para retirada e ajuste na ${nomeLoja}.`;
    exibirToast(`✓ WhatsApp enviado para ${os.clienteTelefone}: "${msg.slice(0, 50)}..."`);
  };

  // EMITIR NFC-e NO PDV: pelo servidor (fiscal do ERP, Focus NFe), nunca montada no navegador.
  const FORMA_PDV: Record<string, string> = {
    "Pix Dinâmico": "pix",
    "Cartão de Crédito": "cartao_credito",
    "Cartão de Débito": "cartao_debito",
  };
  const emitirNfceSefaz = async () => {
    const forma = FORMA_PDV[formaPdv];
    if (!forma) {
      exibirToast("Forma de pagamento sem emissão fiscal no balcão: use Pix ou cartão.");
      return;
    }
    setEmitindoPdv(true);
    try {
      const resp = await fetchAutenticado("/api/otica/vendas/pdv-balcao", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          chave: `otica-${crypto.randomUUID()}`,
          lojaId: lojaSelecionada.id,
          ...(clientePdv ? { clienteNome: clientePdv } : {}),
          ...(cpfPdv ? { clienteCpf: cpfPdv } : {}),
          itensVenda: [
            {
              descricao: itemPdv,
              tipo: "armacao",
              ncm: ncmPdv,
              quantidade: 1,
              valorUnitarioCentavos: Math.round(valorPdv * 100),
            },
          ],
          formaPagamento: forma,
        }),
      });
      const corpo = (await resp.json().catch(() => ({}))) as {
        erro?: string;
        venda?: { documentoFiscal: NonNullable<typeof notaPdv> };
      };
      const doc = corpo.venda?.documentoFiscal;
      if (!doc) {
        exibirToast(corpo.erro ?? "Não foi possível emitir a NFC-e.");
        return;
      }
      setNotaPdv(doc);
      if (doc.estado === "autorizada") {
        atualizarEGuardarLojas(
          lojas.map((l) =>
            l.id === lojaSelecionada.id
              ? { ...l, saldoCaixa: l.saldoCaixa + valorPdv, totalVendasDia: l.totalVendasDia + valorPdv }
              : l,
          ),
        );
        exibirToast(`NFC-e ${doc.numeroNfce} autorizada (${doc.ambiente}).`);
      } else exibirToast(`NFC-e ${doc.estado}${doc.mensagem ? `: ${doc.mensagem}` : ""}.`);
    } catch {
      exibirToast("Sem conexão com o servidor: nenhuma NFC-e foi emitida.");
    } finally {
      setEmitindoPdv(false);
    }
  };

  // ABRIR/FECHAR CAIXA DA LOJA
  const alternarCaixaLoja = (lojaId: string) => {
    const lojasAtualizadas = lojas.map((l) => {
      if (l.id === lojaId) {
        const novoStatus = l.caixaStatus === "aberto" ? ("fechado" as const) : ("aberto" as const);
        return { ...l, caixaStatus: novoStatus };
      }
      return l;
    });
    atualizarEGuardarLojas(lojasAtualizadas);
    exibirToast("✓ Status do caixa da loja atualizado com sucesso!");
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

      {/* CABEÇALHO */}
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
                background: "#0284c7",
                color: "#ffffff",
                padding: "4px 10px",
                borderRadius: 6,
                fontSize: 12,
                fontWeight: 700,
                textTransform: "uppercase",
                letterSpacing: "0.05em",
              }}
            >
              Rede Ótica Casa Nova Tangará
            </span>
            <h1 style={{ fontSize: 24, fontWeight: 800, color: "#0f172a", margin: 0 }}>
              4 Lojas Físicas, Frente de Caixa PDV & Laboratório Computadorizado
            </h1>
          </div>
          <p style={{ margin: "6px 0 0", color: "#64748b", fontSize: 14 }}>
            Gestão unificada das 4 lojas reais em Tangará da Serra (Matriz Centro, Shopping Serra Sul, Tangará Shopping
            e Vila Alta), Frente de Caixa com NFC-e SEFAZ-MT e esteira de laboratório.
          </p>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
          <button
            type="button"
            onClick={abrirModalNovaOs}
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: 8,
              padding: "10px 18px",
              borderRadius: 8,
              border: "none",
              background: "#0284c7",
              color: "#ffffff",
              fontWeight: 700,
              fontSize: 13,
              cursor: "pointer",
              boxShadow: "0 2px 5px rgba(2, 132, 199, 0.3)",
            }}
          >
            <Plus size={16} />+ Nova Venda / OS de Laboratório
          </button>

          {/* NAVEGAÇÃO DE ABAS */}
          <div style={{ display: "flex", gap: 6, background: "#f1f5f9", padding: 4, borderRadius: 8 }}>
            <button
              type="button"
              onClick={() => setAba("lojas")}
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: "none",
                background: aba === "lojas" ? "#ffffff" : "transparent",
                color: aba === "lojas" ? "#0f172a" : "#64748b",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: aba === "lojas" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              4 Lojas Tangará
            </button>
            <button
              type="button"
              onClick={() => setAba("laboratorio")}
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: "none",
                background: aba === "laboratorio" ? "#ffffff" : "transparent",
                color: aba === "laboratorio" ? "#0f172a" : "#64748b",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: aba === "laboratorio" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              Laboratório & OS
            </button>
            <button
              type="button"
              onClick={() => setAba("pdv_nfce")}
              style={{
                padding: "8px 14px",
                borderRadius: 6,
                border: "none",
                background: aba === "pdv_nfce" ? "#ffffff" : "transparent",
                color: aba === "pdv_nfce" ? "#0f172a" : "#64748b",
                fontWeight: 700,
                fontSize: 13,
                cursor: "pointer",
                boxShadow: aba === "pdv_nfce" ? "0 1px 3px rgba(0,0,0,0.1)" : "none",
              }}
            >
              Frente de Caixa (NFC-e)
            </button>
          </div>
        </div>
      </div>

      {/* ABA 1: AS 4 LOJAS FÍSICAS REAIS DE TANGARÁ DA SERRA */}
      {aba === "lojas" && (
        <div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(270px, 1fr))",
              gap: 16,
              marginBottom: 24,
            }}
          >
            {lojas.map((l) => {
              const selecionada = l.id === lojaSelecionada.id;
              return (
                <div
                  key={l.id}
                  onClick={() => setLojaSelecionadaId(l.id)}
                  style={{
                    background: "#ffffff",
                    border: selecionada ? "2px solid #0284c7" : "1px solid #e2e8f0",
                    borderRadius: 12,
                    padding: 20,
                    cursor: "pointer",
                    boxShadow: selecionada ? "0 4px 12px rgba(2, 132, 199, 0.15)" : "none",
                    transition: "all 0.15s ease",
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                    <span
                      style={{
                        fontSize: 11,
                        background: "#e0f2fe",
                        color: "#0369a1",
                        fontWeight: 700,
                        padding: "2px 8px",
                        borderRadius: 4,
                      }}
                    >
                      {l.tipo}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        alternarCaixaLoja(l.id);
                      }}
                      style={{
                        fontSize: 11,
                        padding: "3px 8px",
                        borderRadius: 4,
                        border: "none",
                        fontWeight: 700,
                        background: l.caixaStatus === "aberto" ? "#dcfce7" : "#fee2e2",
                        color: l.caixaStatus === "aberto" ? "#166534" : "#991b1b",
                        cursor: "pointer",
                      }}
                    >
                      Caixa {l.caixaStatus === "aberto" ? "Aberto ✓" : "Fechado ✕"}
                    </button>
                  </div>

                  <h3 style={{ fontSize: 16, fontWeight: 800, color: "#0f172a", margin: "10px 0 4px" }}>{l.nome}</h3>
                  <p style={{ margin: 0, fontSize: 12, color: "#64748b" }}>{l.endereco}</p>
                  <div style={{ margin: "4px 0 0", fontSize: 12, color: "#475569" }}>
                    Tel: <strong>{l.telefone}</strong> · Gerente: {l.gerente}
                  </div>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      marginTop: 16,
                      paddingTop: 12,
                      borderTop: "1px solid #f1f5f9",
                      fontSize: 12,
                    }}
                  >
                    <div>
                      <span style={{ color: "#64748b", display: "block" }}>Vendas Hoje:</span>
                      <strong style={{ fontSize: 15, color: "#16a34a" }}>
                        {l.totalVendasDia.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </strong>
                    </div>
                    <div style={{ textAlign: "right" }}>
                      <span style={{ color: "#64748b", display: "block" }}>Saldo em Gaveta:</span>
                      <strong style={{ fontSize: 15, color: "#0f172a" }}>
                        {l.saldoCaixa.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </strong>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* ABA 2: LABORATÓRIO ÓPTICO COMPUTADORIZADO & ORDENS DE SERVIÇO */}
      {aba === "laboratorio" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 20 }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
            <div>
              <h3 style={{ fontSize: 16, fontWeight: 700, color: "#0f172a", margin: 0 }}>
                Ordens de Serviço do Laboratório Óptico Computadorizado
              </h3>
              <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
                Acompanhamento por dioptria esférica, cilíndrica e eixo, corte de lentes digitais e aviso de óculos
                prontos via WhatsApp.
              </p>
            </div>

            <button
              type="button"
              onClick={abrirModalNovaOs}
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 6,
                padding: "8px 14px",
                borderRadius: 6,
                border: "1px solid #0284c7",
                background: "#e0f2fe",
                color: "#0369a1",
                fontWeight: 700,
                fontSize: 12,
                cursor: "pointer",
              }}
            >
              <Plus size={14} /> + Incluir OS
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
                  <th style={{ padding: "12px 14px" }}>OS / Cliente</th>
                  <th style={{ padding: "12px 14px" }}>Prescrição Médica</th>
                  <th style={{ padding: "12px 14px" }}>Armação & Lente</th>
                  <th style={{ padding: "12px 14px" }}>Valor Total</th>
                  <th style={{ padding: "12px 14px" }}>Status no Laboratório</th>
                  <th style={{ padding: "12px 14px" }}>Anexos</th>
                  <th style={{ padding: "12px 14px", textAlign: "right" }}>Ações Completas</th>
                </tr>
              </thead>
              <tbody>
                {ordensServico.map((os) => (
                  <tr key={os.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                    <td style={{ padding: "12px 14px" }}>
                      <strong style={{ color: "#0f172a", display: "block" }}>{os.numeroOs}</strong>
                      <span style={{ fontSize: 12, color: "#64748b" }}>{os.clienteNome}</span>
                      <div style={{ fontSize: 11, color: "#0284c7" }}>{os.clienteTelefone}</div>
                    </td>

                    <td style={{ padding: "12px 14px", fontSize: 11 }}>
                      <div>
                        <strong>OD:</strong> {os.grauOD}
                      </div>
                      <div>
                        <strong>OE:</strong> {os.grauOE}
                      </div>
                      <div style={{ color: "#64748b", marginTop: 2 }}>
                        DNP: {os.dnpMm} mm · {os.medicoOftalmo}
                      </div>
                    </td>

                    <td style={{ padding: "12px 14px" }}>
                      <strong style={{ color: "#0f172a", display: "block", fontSize: 12 }}>{os.armacaoModelo}</strong>
                      <span style={{ fontSize: 11, color: "#64748b" }}>{os.lenteTipo}</span>
                    </td>

                    <td style={{ padding: "12px 14px" }}>
                      <div style={{ fontWeight: 800, color: "#0f172a" }}>
                        {os.valorTotal.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                      </div>
                      <div style={{ fontSize: 11, color: "#16a34a" }}>{os.formaPagamento}</div>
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
                            os.status === "pronto_retirada"
                              ? "#dbeafe"
                              : os.status === "entregue"
                                ? "#dcfce7"
                                : os.status === "montagem_conferencia"
                                  ? "#fef08a"
                                  : "#fee2e2",
                          color:
                            os.status === "pronto_retirada"
                              ? "#1e40af"
                              : os.status === "entregue"
                                ? "#15803d"
                                : os.status === "montagem_conferencia"
                                  ? "#854d0e"
                                  : "#991b1b",
                        }}
                      >
                        {os.status === "laboratorio_corte" && "⚙️ Surfaçagem & Corte"}
                        {os.status === "montagem_conferencia" && "🔬 Montagem & Conferência"}
                        {os.status === "pronto_retirada" && "✨ Pronto para Retirada"}
                        {os.status === "entregue" && "✓ Entregue ao Cliente"}
                      </span>
                    </td>

                    <td style={{ padding: "12px 14px" }}>
                      <button
                        type="button"
                        onClick={() => {
                          setOsParaAnexos(os);
                          setModalAnexosOsAberto(true);
                        }}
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
                        <span>{os.anexos ? os.anexos.length : 0} docs</span>
                      </button>
                    </td>

                    <td style={{ padding: "12px 14px", textAlign: "right" }}>
                      <div style={{ display: "inline-flex", gap: 6, justifyContent: "flex-end", flexWrap: "wrap" }}>
                        {/* Botão Modificar / Editar */}
                        <button
                          type="button"
                          title="Editar dados da OS"
                          onClick={() => abrirEdicaoOs(os)}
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
                          <Edit size={12} color="#0284c7" /> Editar
                        </button>

                        {/* Botão Movimentar Etapa */}
                        <button
                          type="button"
                          title="Mudar etapa do laboratório"
                          onClick={() => {
                            setOsParaMovimentar(os);
                            setModalMovimentarOsAberto(true);
                          }}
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
                          Etapa
                        </button>

                        {/* Botão WhatsApp */}
                        <button
                          type="button"
                          onClick={() => enviarAvisoOculosProntos(os)}
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 4,
                            padding: "5px 8px",
                            borderRadius: 6,
                            border: "1px solid #bbf7d0",
                            background: "#f0fdf4",
                            fontSize: 11,
                            fontWeight: 700,
                            color: "#166534",
                            cursor: "pointer",
                          }}
                        >
                          <Send size={12} /> WhatsApp
                        </button>

                        {/* Botão Excluir */}
                        <button
                          type="button"
                          title="Cancelar / Excluir OS"
                          onClick={() => handleExcluirOs(os.id, os.numeroOs)}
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
      )}

      {/* ABA 3: FRENTE DE CAIXA PDV & EMISSOR NFC-e SEFAZ-MT */}
      {aba === "pdv_nfce" && (
        <div style={{ background: "#ffffff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 24 }}>
          <div style={{ marginBottom: 20 }}>
            <h3 style={{ fontSize: 18, fontWeight: 800, color: "#0f172a", margin: 0 }}>
              Frente de Caixa PDV & NFC-e (Modelo 65)
            </h3>
            <p style={{ margin: "4px 0 0", color: "#64748b", fontSize: 13 }}>
              Loja Selecionada: <strong>{lojaSelecionada.nome}</strong> · Emissão pela Focus NFe com o cadastro fiscal
              da empresa (Fiscal do ERP)
            </p>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 24 }}>
            {/* FORMULÁRIO DO CUPOM FISCAL */}
            <div style={{ background: "#f8fafc", padding: 20, borderRadius: 10, border: "1px solid #e2e8f0" }}>
              <h4 style={{ margin: "0 0 16px", fontSize: 14, fontWeight: 700, color: "#0f172a" }}>
                Dados da Venda no Balcão:
              </h4>

              <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 4 }}>
                    Nome do Consumidor
                  </label>
                  <input
                    type="text"
                    value={clientePdv}
                    onChange={(e) => setClientePdv(e.target.value)}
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
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 4 }}>
                    CPF na Nota
                  </label>
                  <input
                    type="text"
                    value={cpfPdv}
                    onChange={(e) => setCpfPdv(e.target.value)}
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
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 4 }}>
                    Produto / Armação / Lente
                  </label>
                  <input
                    type="text"
                    value={itemPdv}
                    onChange={(e) => setItemPdv(e.target.value)}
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
                  <label style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 4 }}>
                    NCM do item (8 dígitos)
                  </label>
                  <input
                    type="text"
                    value={ncmPdv}
                    onChange={(e) => setNcmPdv(e.target.value)}
                    placeholder="0000.00.00"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 4 }}
                    >
                      Valor Total (R$)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={valorPdv}
                      onChange={(e) => setValorPdv(parseFloat(e.target.value) || 0)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 14,
                        fontWeight: 700,
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: 12, fontWeight: 600, color: "#475569", marginBottom: 4 }}
                    >
                      Forma de Pagamento
                    </label>
                    <select
                      value={formaPdv}
                      onChange={(e) => setFormaPdv(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        borderRadius: 6,
                        border: "1px solid #cbd5e1",
                        fontSize: 13,
                      }}
                    >
                      <option value="Pix Dinâmico">Pix Dinâmico</option>
                      <option value="Cartão de Crédito">Cartão de Crédito TEF</option>
                      <option value="Cartão de Débito">Cartão de Débito TEF</option>
                      <option value="Dinheiro">Dinheiro em Espécie</option>
                    </select>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={emitirNfceSefaz}
                  disabled={emitindoPdv}
                  style={{
                    marginTop: 10,
                    padding: "12px",
                    borderRadius: 8,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontWeight: 800,
                    fontSize: 14,
                    cursor: "pointer",
                    boxShadow: "0 4px 10px rgba(2, 132, 199, 0.25)",
                  }}
                >
                  {emitindoPdv ? "Emitindo..." : "Emitir NFC-e"}
                </button>
              </div>
            </div>

            {/* ESPELHO DO DANFE / CUPOM FISCAL */}
            <div style={{ background: "#ffffff", border: "2px dashed #cbd5e1", borderRadius: 10, padding: 20 }}>
              <div
                style={{ textAlign: "center", borderBottom: "1px dashed #cbd5e1", paddingBottom: 12, marginBottom: 12 }}
              >
                <strong style={{ display: "block", fontSize: 14, color: "#0f172a" }}>{lojaSelecionada.nome}</strong>
                <span style={{ fontSize: 11, color: "#64748b" }}>{lojaSelecionada.endereco}</span>
                <div style={{ fontSize: 11, color: "#64748b", marginTop: 2 }}>
                  CNPJ emitente: {notaPdv?.cnpjEmitente ?? "—"}
                </div>
                <div style={{ fontSize: 13, fontWeight: 800, color: "#0284c7", marginTop: 6 }}>
                  DANFE NFC-e — Documento Auxiliar da Nota Fiscal de Consumidor Eletrônica
                </div>
              </div>

              <div style={{ fontSize: 12, display: "flex", flexDirection: "column", gap: 6 }}>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Consumidor:</span>
                  <strong>{clientePdv}</strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>CPF Consumidor:</span>
                  <span style={{ fontFamily: "monospace" }}>{cpfPdv}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Item:</span>
                  <span>{itemPdv}</span>
                </div>
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    borderTop: "1px dashed #e2e8f0",
                    paddingTop: 6,
                  }}
                >
                  <strong style={{ fontSize: 14 }}>VALOR TOTAL:</strong>
                  <strong style={{ fontSize: 16, color: "#16a34a" }}>
                    {valorPdv.toLocaleString("pt-BR", { style: "currency", currency: "BRL" })}
                  </strong>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between" }}>
                  <span>Forma de Pagamento:</span>
                  <strong>{formaPdv}</strong>
                </div>
                <div style={{ marginTop: 10, padding: 10, background: "#f8fafc", borderRadius: 6, fontSize: 11 }}>
                  <div>
                    Situação:{" "}
                    <strong style={{ color: notaPdv?.estado === "autorizada" ? "#16a34a" : "#b45309" }}>
                      {notaPdv ? notaPdv.estado : "nenhuma NFC-e emitida"}
                    </strong>
                    {notaPdv?.mensagem ? ` · ${notaPdv.mensagem}` : ""}
                  </div>
                  <div>
                    Protocolo:{" "}
                    <strong style={{ fontFamily: "monospace" }}>{notaPdv?.protocoloAutorizacao ?? "—"}</strong>
                  </div>
                  <div>Chave de Acesso Modelo 65:</div>
                  <div style={{ fontFamily: "monospace", fontSize: 10, wordBreak: "break-all", color: "#0284c7" }}>
                    {notaPdv?.chaveAcesso ?? "—"}
                  </div>
                </div>
              </div>

              <button
                type="button"
                onClick={() => window.print()}
                style={{
                  marginTop: 16,
                  width: "100%",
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
                <Printer size={15} /> Imprimir Cupom Térmico (DANFE)
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 1: INCLUIR NOVA OS DE LABORATÓRIO */}
      {modalNovaOsAberto && (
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
                background: "#0284c7",
                color: "#ffffff",
                padding: "16px 20px",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div>
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>+ Nova Venda / OS de Laboratório</h3>
                <span style={{ fontSize: 12, opacity: 0.9 }}>
                  Cadastrar pedido com prescrição médica, armação e direcionamento ao laboratório
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalNovaOsAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSalvarNovaOs}
              style={{ padding: 20, overflowY: "auto", display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Número da OS
                  </label>
                  <input
                    type="text"
                    required
                    value={formOs.numeroOs || ""}
                    onChange={(e) => setFormOs({ ...formOs, numeroOs: e.target.value })}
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
                    Loja Física de Tangará
                  </label>
                  <select
                    value={formOs.lojaId || lojaSelecionada.id}
                    onChange={(e) => setFormOs({ ...formOs, lojaId: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "8px 10px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  >
                    {lojas.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.nome}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              {/* DADOS DO CLIENTE */}
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <span style={{ fontSize: 11, fontWeight: 800, color: "#0369a1", textTransform: "uppercase" }}>
                  Dados do Cliente
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr 1fr", gap: 10, marginTop: 8 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>
                      Nome Completo
                    </label>
                    <input
                      type="text"
                      required
                      value={formOs.clienteNome || ""}
                      onChange={(e) => setFormOs({ ...formOs, clienteNome: e.target.value })}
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
                      value={formOs.clienteCpf || ""}
                      onChange={(e) => setFormOs({ ...formOs, clienteCpf: e.target.value })}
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
                      value={formOs.clienteTelefone || ""}
                      onChange={(e) => setFormOs({ ...formOs, clienteTelefone: e.target.value })}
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

              {/* PRESCRIÇÃO MÉDICA */}
              <div style={{ background: "#f8fafc", padding: 12, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                  <span style={{ fontSize: 11, fontWeight: 800, color: "#0f172a", textTransform: "uppercase" }}>
                    Prescrição Oftalmológica
                  </span>
                  <input
                    type="text"
                    placeholder="Médico e CRM"
                    value={formOs.medicoOftalmo || ""}
                    onChange={(e) => setFormOs({ ...formOs, medicoOftalmo: e.target.value })}
                    style={{
                      padding: "4px 8px",
                      borderRadius: 4,
                      border: "1px solid #cbd5e1",
                      fontSize: 11,
                      width: 220,
                    }}
                  />
                </div>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 80px", gap: 10, marginTop: 8 }}>
                  <div>
                    <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>
                      Olho Direito (OD)
                    </label>
                    <input
                      type="text"
                      value={formOs.grauOD || ""}
                      onChange={(e) => setFormOs({ ...formOs, grauOD: e.target.value })}
                      placeholder="+2.00 Cil -0.50 Eixo 180°"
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
                      Olho Esquerdo (OE)
                    </label>
                    <input
                      type="text"
                      value={formOs.grauOE || ""}
                      onChange={(e) => setFormOs({ ...formOs, grauOE: e.target.value })}
                      placeholder="+2.00 Cil -0.50 Eixo 180°"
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
                      DNP (mm)
                    </label>
                    <input
                      type="number"
                      value={formOs.dnpMm || 63}
                      onChange={(e) => setFormOs({ ...formOs, dnpMm: parseFloat(e.target.value) })}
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

              {/* PRODUTOS E VALORES */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Armação / Modelo
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Ray-Ban RB5228 Acetato"
                    value={formOs.armacaoModelo || ""}
                    onChange={(e) => setFormOs({ ...formOs, armacaoModelo: e.target.value })}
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
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Tipo de Lente
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ex: Multifocal Digital Varilux"
                    value={formOs.lenteTipo || ""}
                    onChange={(e) => setFormOs({ ...formOs, lenteTipo: e.target.value })}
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

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Valor Total da Venda (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    required
                    value={formOs.valorTotal || ""}
                    onChange={(e) => setFormOs({ ...formOs, valorTotal: parseFloat(e.target.value) })}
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
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Forma de Pagamento
                  </label>
                  <select
                    value={formOs.formaPagamento || "Pix Dinâmico"}
                    onChange={(e) => setFormOs({ ...formOs, formaPagamento: e.target.value })}
                    style={{
                      width: "100%",
                      padding: "6px 8px",
                      borderRadius: 4,
                      border: "1px solid #cbd5e1",
                      fontSize: 12,
                    }}
                  >
                    <option value="Pix Dinâmico">Pix Dinâmico</option>
                    <option value="Cartão de Crédito 6x">Cartão de Crédito 6x</option>
                    <option value="Cartão de Crédito 10x">Cartão de Crédito 10x</option>
                    <option value="Crediário Próprio">Crediário Próprio</option>
                    <option value="Dinheiro">Dinheiro</option>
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
                  onClick={() => setModalNovaOsAberto(false)}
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
                    background: "#0284c7",
                    color: "#ffffff",
                    fontWeight: 700,
                    fontSize: 13,
                    cursor: "pointer",
                  }}
                >
                  Salvar OS & Iniciar
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 2: EDITAR OS DE LABORATÓRIO */}
      {modalEdicaoOsAberto && osParaEditar && (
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
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Editar {osParaEditar.numeroOs}</h3>
                <span style={{ fontSize: 12, opacity: 0.9 }}>Atualizar armação, dioptria ou dados do cliente</span>
              </div>
              <button
                type="button"
                onClick={() => setModalEdicaoOsAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <form
              onSubmit={handleSalvarEdicaoOs}
              style={{ padding: 20, overflowY: "auto", display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Nome do Cliente
                  </label>
                  <input
                    type="text"
                    required
                    value={formOs.clienteNome || ""}
                    onChange={(e) => setFormOs({ ...formOs, clienteNome: e.target.value })}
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
                    Telefone WhatsApp
                  </label>
                  <input
                    type="text"
                    required
                    value={formOs.clienteTelefone || ""}
                    onChange={(e) => setFormOs({ ...formOs, clienteTelefone: e.target.value })}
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

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Armação / Modelo
                  </label>
                  <input
                    type="text"
                    required
                    value={formOs.armacaoModelo || ""}
                    onChange={(e) => setFormOs({ ...formOs, armacaoModelo: e.target.value })}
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
                  <label style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Tipo de Lente
                  </label>
                  <input
                    type="text"
                    required
                    value={formOs.lenteTipo || ""}
                    onChange={(e) => setFormOs({ ...formOs, lenteTipo: e.target.value })}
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

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 80px", gap: 10 }}>
                <div>
                  <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>Grau OD</label>
                  <input
                    type="text"
                    value={formOs.grauOD || ""}
                    onChange={(e) => setFormOs({ ...formOs, grauOD: e.target.value })}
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
                  <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>Grau OE</label>
                  <input
                    type="text"
                    value={formOs.grauOE || ""}
                    onChange={(e) => setFormOs({ ...formOs, grauOE: e.target.value })}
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
                  <label style={{ display: "block", fontSize: 11, fontWeight: 600, color: "#475569" }}>DNP mm</label>
                  <input
                    type="number"
                    value={formOs.dnpMm || 63}
                    onChange={(e) => setFormOs({ ...formOs, dnpMm: parseFloat(e.target.value) })}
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
                  onClick={() => setModalEdicaoOsAberto(false)}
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

      {/* ========================================================================= */}
      {/* MODAL 3: MOVIMENTAR STATUS DO LABORATÓRIO */}
      {modalMovimentarOsAberto && osParaMovimentar && (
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
              maxWidth: 500,
              width: "100%",
              boxShadow: "0 25px 50px -12px rgba(0, 0, 0, 0.25)",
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
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Mudar Etapa no Laboratório</h3>
                <span style={{ fontSize: 12, opacity: 0.9 }}>
                  {osParaMovimentar.numeroOs} · {osParaMovimentar.clienteNome}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalMovimentarOsAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
              <button
                type="button"
                onClick={() => handleMudarStatusOs("laboratorio_corte")}
                style={{
                  padding: "12px",
                  borderRadius: 8,
                  border: "1px solid #fecaca",
                  background: "#fef2f2",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#991b1b", fontSize: 13 }}>
                  ⚙️ 1. Surfaçagem & Laboratório de Corte
                </strong>
                <span style={{ fontSize: 11, color: "#7f1d1d" }}>
                  Geração de curva e desbaste computadorizado da lente.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleMudarStatusOs("montagem_conferencia")}
                style={{
                  padding: "12px",
                  borderRadius: 8,
                  border: "1px solid #fef08a",
                  background: "#fefce8",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#854d0e", fontSize: 13 }}>
                  🔬 2. Montagem & Conferência de Grau
                </strong>
                <span style={{ fontSize: 11, color: "#713f12" }}>
                  Biselamento na armação e conferência no lensômetro digital.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleMudarStatusOs("pronto_retirada")}
                style={{
                  padding: "12px",
                  borderRadius: 8,
                  border: "1px solid #bfdbfe",
                  background: "#eff6ff",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#1e40af", fontSize: 13 }}>
                  ✨ 3. Pronto para Retirada na Loja
                </strong>
                <span style={{ fontSize: 11, color: "#1d4ed8" }}>
                  Óculos finalizados; pronto para disparo do WhatsApp.
                </span>
              </button>

              <button
                type="button"
                onClick={() => handleMudarStatusOs("entregue")}
                style={{
                  padding: "12px",
                  borderRadius: 8,
                  border: "1px solid #bbf7d0",
                  background: "#f0fdf4",
                  textAlign: "left",
                  cursor: "pointer",
                }}
              >
                <strong style={{ display: "block", color: "#166534", fontSize: 13 }}>✓ 4. Entregue ao Cliente</strong>
                <span style={{ fontSize: 11, color: "#15803d" }}>
                  Ajuste facial realizado e certificado de garantia entregue.
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* MODAL 4: ANEXOS & RECEITA MÉDICA */}
      {modalAnexosOsAberto && osParaAnexos && (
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
                <h3 style={{ margin: 0, fontSize: 17, fontWeight: 800 }}>Receita & Documentos da OS</h3>
                <span style={{ fontSize: 12, opacity: 0.9 }}>
                  {osParaAnexos.numeroOs} · {osParaAnexos.clienteNome}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalAnexosOsAberto(false)}
                style={{ background: "none", border: "none", color: "#ffffff", cursor: "pointer" }}
              >
                <X size={20} />
              </button>
            </div>

            <div style={{ padding: 20 }}>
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
                {osParaAnexos.anexos && osParaAnexos.anexos.length > 0 ? (
                  osParaAnexos.anexos.map((a) => (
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
                          onClick={() => handleRemoverAnexoOs(a.id)}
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
                    Nenhuma receita ou documento anexado.
                  </div>
                )}
              </div>

              {/* FORMULÁRIO DE NOVO ANEXO */}
              <form onSubmit={handleAdicionarAnexoOs} style={{ borderTop: "1px solid #e2e8f0", paddingTop: 14 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#0f172a", display: "block", marginBottom: 8 }}>
                  + Anexar Receita Médica / Garantia:
                </span>
                <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr auto", gap: 8 }}>
                  <input
                    type="text"
                    required
                    placeholder="Nome do arquivo (ex: Receita_Oftalmo_Dr_Marcelo)"
                    value={novoAnexoNome}
                    onChange={(e) => setNovoAnexoNome(e.target.value)}
                    style={{ padding: "6px 10px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
                  />
                  <select
                    value={novoAnexoTipo}
                    onChange={(e) => setNovoAnexoTipo(e.target.value as any)}
                    style={{ padding: "6px 8px", borderRadius: 6, border: "1px solid #cbd5e1", fontSize: 12 }}
                  >
                    <option value="receita_oftalmo">Receita Oftalmo</option>
                    <option value="garantia_lentes">Garantia Lentes</option>
                    <option value="comprovante_pagamento">Comprovante TEF/Pix</option>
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
                    <Upload size={12} /> Anexar
                  </button>
                </div>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
