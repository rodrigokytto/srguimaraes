import {
  AlertTriangle,
  Boxes,
  DollarSign,
  Download,
  Edit,
  FileCheck,
  Percent,
  Plus,
  RotateCw,
  Save,
  Search,
  Trash2,
  Truck,
  Wrench,
  X,
} from "lucide-react";
import type React from "react";
import { useMemo, useState } from "react";
import { reais } from "../lib/formato";

export interface MaterialReparo {
  id: string;
  codigoBarras: string;
  nome: string;
  categoria:
    | "Elétrica"
    | "Hidráulica"
    | "Climatização"
    | "Alvenaria"
    | "Pintura"
    | "Ferragens"
    | "EPI"
    | "Ferramentas"
    | "Geral";
  marca: string;
  ncm: string;
  aliquotaIcmsMt: number;
  aliquotaPis: number;
  aliquotaCofins: number;
  aliquotaIssqnInsumo: number;
  unidade: string;
  precoCusto: number;
  margem: number;
  precoVenda: number;
  estoqueCentral: number;
  estoqueViaturas: number;
  estoqueMinimo: number;
  fornecedor: string;
  localizacaoPrateleira: string;
  status: "DISPONÍVEL" | "ALERTA_ESTOQUE" | "ESGOTADO";
  atualizadoEm: string;
}

const MATERIAIS_PADRAO: MaterialReparo[] = [
  {
    id: "MAT-001",
    codigoBarras: "7891234560012",
    nome: "Disjuntor Bipolar DIN 40A Curva C",
    categoria: "Elétrica",
    marca: "Schneider Electric",
    ncm: "8536.20.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 28.0,
    margem: 71.4,
    precoVenda: 48.0,
    estoqueCentral: 48,
    estoqueViaturas: 12,
    estoqueMinimo: 15,
    fornecedor: "Eletro Tangará Distribuidora",
    localizacaoPrateleira: "Corredor B - Prateleira 04",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 14:30",
  },
  {
    id: "MAT-002",
    codigoBarras: "7891234560029",
    nome: "Chuveiro Elétrico Turbo Blindado 7500W 220V",
    categoria: "Elétrica",
    marca: "Lorenzetti",
    ncm: "8516.10.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 115.0,
    margem: 64.3,
    precoVenda: 189.0,
    estoqueCentral: 18,
    estoqueViaturas: 6,
    estoqueMinimo: 8,
    fornecedor: "Eletro Tangará Distribuidora",
    localizacaoPrateleira: "Corredor B - Prateleira 08",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 11:15",
  },
  {
    id: "MAT-003",
    codigoBarras: "7891234560036",
    nome: "Cabo Flexível 2,5mm² 750V Anti-chama (Rolo 100m)",
    categoria: "Elétrica",
    marca: "Corfio MT",
    ncm: "8544.49.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "rolo",
    precoCusto: 145.0,
    margem: 44.8,
    precoVenda: 210.0,
    estoqueCentral: 14,
    estoqueViaturas: 4,
    estoqueMinimo: 5,
    fornecedor: "Eletro Tangará Distribuidora",
    localizacaoPrateleira: "Corredor B - Prateleira 01",
    status: "DISPONÍVEL",
    atualizadoEm: "Ontem, 16:40",
  },
  {
    id: "MAT-004",
    codigoBarras: "7891234560043",
    nome: "Kit Reparo Completo Válvula Hydra Max 1.1/4 e 1.1/2",
    categoria: "Hidráulica",
    marca: "Deca Original",
    ncm: "8481.90.10",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 38.0,
    margem: 71.0,
    precoVenda: 65.0,
    estoqueCentral: 32,
    estoqueViaturas: 8,
    estoqueMinimo: 10,
    fornecedor: "Tigre MT Suprimentos",
    localizacaoPrateleira: "Corredor C - Prateleira 02",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 09:20",
  },
  {
    id: "MAT-005",
    codigoBarras: "7891234560050",
    nome: "Tubo Soldável PVC Marrom 25mm 3m Água Fria",
    categoria: "Hidráulica",
    marca: "Tigre",
    ncm: "3917.23.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "barra",
    precoCusto: 16.5,
    margem: 69.7,
    precoVenda: 28.0,
    estoqueCentral: 50,
    estoqueViaturas: 10,
    estoqueMinimo: 15,
    fornecedor: "Tigre MT Suprimentos",
    localizacaoPrateleira: "Corredor C - Prateleira 06",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 10:05",
  },
  {
    id: "MAT-006",
    codigoBarras: "7891234560067",
    nome: "Torneira Esfera Metálica Jardim / Tanque 1/2 e 3/4",
    categoria: "Hidráulica",
    marca: "Docol",
    ncm: "8481.80.19",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 24.0,
    margem: 66.7,
    precoVenda: 40.0,
    estoqueCentral: 25,
    estoqueViaturas: 6,
    estoqueMinimo: 8,
    fornecedor: "Tigre MT Suprimentos",
    localizacaoPrateleira: "Corredor C - Prateleira 03",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 15:10",
  },
  {
    id: "MAT-007",
    codigoBarras: "7891234560074",
    nome: "Gás Refrigerante Ecológico R410A (Botija 11,3kg)",
    categoria: "Climatização",
    marca: "Dupont / Chemours",
    ncm: "3824.78.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "botija",
    precoCusto: 310.0,
    margem: 45.2,
    precoVenda: 450.0,
    estoqueCentral: 3,
    estoqueViaturas: 2,
    estoqueMinimo: 4,
    fornecedor: "Clima Norte Tangará",
    localizacaoPrateleira: "Depósito Inflamáveis / Gás",
    status: "ALERTA_ESTOQUE",
    atualizadoEm: "Hoje, 08:00",
  },
  {
    id: "MAT-008",
    codigoBarras: "7891234560081",
    nome: "Tubo de Cobre Flexível Panqueca 1/4 (Rolo 15m)",
    categoria: "Climatização",
    marca: "Eluma",
    ncm: "7411.10.10",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "rolo",
    precoCusto: 120.0,
    margem: 50.0,
    precoVenda: 180.0,
    estoqueCentral: 4,
    estoqueViaturas: 2,
    estoqueMinimo: 5,
    fornecedor: "Clima Norte Tangará",
    localizacaoPrateleira: "Corredor D - Prateleira 01",
    status: "ALERTA_ESTOQUE",
    atualizadoEm: "Hoje, 08:30",
  },
  {
    id: "MAT-009",
    codigoBarras: "7891234560098",
    nome: "Massa Corrida PVA Premium Galão 5,7kg",
    categoria: "Pintura",
    marca: "Suvinil",
    ncm: "3214.10.20",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "lata",
    precoCusto: 28.0,
    margem: 60.7,
    precoVenda: 45.0,
    estoqueCentral: 30,
    estoqueViaturas: 4,
    estoqueMinimo: 10,
    fornecedor: "Tintas Tangará Express",
    localizacaoPrateleira: "Corredor A - Prateleira 02",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 13:45",
  },
  {
    id: "MAT-010",
    codigoBarras: "7891234560104",
    nome: "Selante Silicone Neutro Transparente Cartucho 280g",
    categoria: "Alvenaria",
    marca: "Tekbond",
    ncm: "3214.10.10",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 18.0,
    margem: 66.7,
    precoVenda: 30.0,
    estoqueCentral: 45,
    estoqueViaturas: 12,
    estoqueMinimo: 12,
    fornecedor: "Casa do Construtor TGA",
    localizacaoPrateleira: "Corredor A - Prateleira 05",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 14:10",
  },
  {
    id: "MAT-011",
    codigoBarras: "7891234560111",
    nome: "Fechadura de Embutir Stam 803/01 Externa Inox",
    categoria: "Ferragens",
    marca: "Stam",
    ncm: "8301.40.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 52.0,
    margem: 63.5,
    precoVenda: 85.0,
    estoqueCentral: 16,
    estoqueViaturas: 4,
    estoqueMinimo: 6,
    fornecedor: "Casa do Construtor TGA",
    localizacaoPrateleira: "Corredor F - Prateleira 02",
    status: "DISPONÍVEL",
    atualizadoEm: "Ontem, 17:00",
  },
  {
    id: "MAT-012",
    codigoBarras: "7891234560128",
    nome: "Fita Isolante Imperial Alta Fusão 20m",
    categoria: "Elétrica",
    marca: "3M",
    ncm: "3919.10.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 4.5,
    margem: 100.0,
    precoVenda: 9.0,
    estoqueCentral: 80,
    estoqueViaturas: 20,
    estoqueMinimo: 25,
    fornecedor: "Eletro Tangará Distribuidora",
    localizacaoPrateleira: "Corredor B - Prateleira 02",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 16:00",
  },
  // INSUMOS HOMOLOGADOS TANGARÁ DA SERRA - MT
  {
    id: "MAT-013",
    codigoBarras: "7891234560135",
    nome: "Cabo Chato Submerso 3x2,5mm² 1kV para Bomba Palito (Metro)",
    categoria: "Geral",
    marca: "Prysmian MT",
    ncm: "8544.49.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "m",
    precoCusto: 7.2,
    margem: 66.7,
    precoVenda: 12.0,
    estoqueCentral: 250,
    estoqueViaturas: 50,
    estoqueMinimo: 60,
    fornecedor: "Poços Tangará Equipamentos",
    localizacaoPrateleira: "Corredor E - Carretel 01",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 10:20",
  },
  {
    id: "MAT-014",
    codigoBarras: "7891234560142",
    nome: "Capacitor Permanente 35uF 450VAC para Motor Bomba / Split",
    categoria: "Climatização",
    marca: "Epcos / TDK",
    ncm: "8532.25.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 18.5,
    margem: 89.2,
    precoVenda: 35.0,
    estoqueCentral: 28,
    estoqueViaturas: 10,
    estoqueMinimo: 8,
    fornecedor: "Clima Norte Tangará",
    localizacaoPrateleira: "Corredor D - Gaveta 03",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 11:00",
  },
  {
    id: "MAT-015",
    codigoBarras: "7891234560159",
    nome: "Fita de Autofusão Scotch 23 19mm x 2m (Emenda Submersa)",
    categoria: "Geral",
    marca: "3M",
    ncm: "3919.10.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "rolo",
    precoCusto: 22.0,
    margem: 72.7,
    precoVenda: 38.0,
    estoqueCentral: 40,
    estoqueViaturas: 15,
    estoqueMinimo: 12,
    fornecedor: "Poços Tangará Equipamentos",
    localizacaoPrateleira: "Corredor E - Prateleira 02",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 09:40",
  },
  {
    id: "MAT-016",
    codigoBarras: "7891234560166",
    nome: "Válvula de Retenção Vertical Docol 1 Polegada Latão",
    categoria: "Hidráulica",
    marca: "Docol Metais",
    ncm: "8481.80.95",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 48.0,
    margem: 66.7,
    precoVenda: 80.0,
    estoqueCentral: 20,
    estoqueViaturas: 6,
    estoqueMinimo: 6,
    fornecedor: "Tigre MT Suprimentos",
    localizacaoPrateleira: "Corredor C - Prateleira 04",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 13:10",
  },
  {
    id: "MAT-017",
    codigoBarras: "7891234560173",
    nome: "Pressostato Automático de Linha 20-40 PSI Margirius",
    categoria: "Hidráulica",
    marca: "Margirius",
    ncm: "9032.20.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 45.0,
    margem: 66.7,
    precoVenda: 75.0,
    estoqueCentral: 15,
    estoqueViaturas: 4,
    estoqueMinimo: 5,
    fornecedor: "Tigre MT Suprimentos",
    localizacaoPrateleira: "Corredor C - Prateleira 05",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 14:00",
  },
  {
    id: "MAT-018",
    codigoBarras: "7891234560180",
    nome: "Suporte Condensadora Split 500mm Galvanizado Epóxi Anti-Sol",
    categoria: "Climatização",
    marca: "Metalfrio MT",
    ncm: "7326.90.90",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "par",
    precoCusto: 38.0,
    margem: 71.0,
    precoVenda: 65.0,
    estoqueCentral: 35,
    estoqueViaturas: 8,
    estoqueMinimo: 10,
    fornecedor: "Clima Norte Tangará",
    localizacaoPrateleira: "Corredor D - Prateleira 03",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 15:30",
  },
  {
    id: "MAT-019",
    codigoBarras: "7891234560197",
    nome: "Isolamento Blindado Tubex UV 1/4 e 3/8 para Calor Extremo 42°C",
    categoria: "Climatização",
    marca: "Tubex Armacell",
    ncm: "3917.39.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "barra 2m",
    precoCusto: 6.5,
    margem: 84.6,
    precoVenda: 12.0,
    estoqueCentral: 60,
    estoqueViaturas: 16,
    estoqueMinimo: 20,
    fornecedor: "Clima Norte Tangará",
    localizacaoPrateleira: "Corredor D - Prateleira 02",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 12:45",
  },
  {
    id: "MAT-020",
    codigoBarras: "7891234560203",
    nome: "Fita Asfáltica Aluminizada Vedatudo 20cm x 10m Anti-Temporal",
    categoria: "Alvenaria",
    marca: "Dryko Impermeabilizantes",
    ncm: "6807.10.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "rolo",
    precoCusto: 62.0,
    margem: 61.3,
    precoVenda: 100.0,
    estoqueCentral: 25,
    estoqueViaturas: 6,
    estoqueMinimo: 8,
    fornecedor: "Casa do Construtor TGA",
    localizacaoPrateleira: "Corredor A - Prateleira 06",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 16:15",
  },
  {
    id: "MAT-021",
    codigoBarras: "7891234560210",
    nome: "Selante PU 40 Flexível Calhas e Rufos Cinza 400g",
    categoria: "Alvenaria",
    marca: "Quartzolit",
    ncm: "3214.10.10",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 24.0,
    margem: 66.7,
    precoVenda: 40.0,
    estoqueCentral: 55,
    estoqueViaturas: 14,
    estoqueMinimo: 15,
    fornecedor: "Casa do Construtor TGA",
    localizacaoPrateleira: "Corredor A - Prateleira 04",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 17:00",
  },
  {
    id: "MAT-022",
    codigoBarras: "7891234560227",
    nome: "Dispositivo Protetor contra Surtos DPS 275V 45kA Clamper Energisa",
    categoria: "Elétrica",
    marca: "Clamper",
    ncm: "8536.30.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 42.0,
    margem: 66.7,
    precoVenda: 70.0,
    estoqueCentral: 32,
    estoqueViaturas: 8,
    estoqueMinimo: 10,
    fornecedor: "Eletro Tangará Distribuidora",
    localizacaoPrateleira: "Corredor B - Prateleira 05",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 14:40",
  },
  {
    id: "MAT-023",
    codigoBarras: "7891234560234",
    nome: "Fechadura Digital Biométrica sobrepor Senha/Cartão FR 101 Intelbras",
    categoria: "Ferragens",
    marca: "Intelbras",
    ncm: "8301.40.00",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "un",
    precoCusto: 290.0,
    margem: 55.2,
    precoVenda: 450.0,
    estoqueCentral: 12,
    estoqueViaturas: 3,
    estoqueMinimo: 4,
    fornecedor: "Segurança Tangará Tech",
    localizacaoPrateleira: "Corredor F - Prateleira 01",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 11:30",
  },
  {
    id: "MAT-024",
    codigoBarras: "7891234560241",
    nome: "Bioativador Enzimático p/ Fossa Séptica e Gordura 500g Enzilimp",
    categoria: "Geral",
    marca: "Enzilimp",
    ncm: "3824.99.89",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "pote 500g",
    precoCusto: 38.0,
    margem: 71.0,
    precoVenda: 65.0,
    estoqueCentral: 40,
    estoqueViaturas: 12,
    estoqueMinimo: 10,
    fornecedor: "Tigre MT Suprimentos",
    localizacaoPrateleira: "Corredor C - Prateleira 08",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 13:00",
  },
  {
    id: "MAT-025",
    codigoBarras: "7891234560258",
    nome: "Fundo Preparador Base Água Coral 3,6L Anti-Poeira Vermelha",
    categoria: "Pintura",
    marca: "Coral / AkzoNobel",
    ncm: "3209.10.10",
    aliquotaIcmsMt: 17,
    aliquotaPis: 0.65,
    aliquotaCofins: 3.0,
    aliquotaIssqnInsumo: 2.0,
    unidade: "galão 3,6L",
    precoCusto: 48.0,
    margem: 56.3,
    precoVenda: 75.0,
    estoqueCentral: 22,
    estoqueViaturas: 4,
    estoqueMinimo: 6,
    fornecedor: "Tintas Tangará Express",
    localizacaoPrateleira: "Corredor A - Prateleira 01",
    status: "DISPONÍVEL",
    atualizadoEm: "Hoje, 15:45",
  },
];

const CHAVE_STORAGE = "guimaraes_erp_materiais_reparo_v1";

interface PainelMateriaisReparoProps {
  onNotificar?: (msg: string) => void;
  onNavegarParaServicos?: () => void;
}

export default function PainelMateriaisReparoErpKytto({
  onNotificar,
  onNavegarParaServicos,
}: PainelMateriaisReparoProps) {
  const [materiais, setMateriais] = useState<MaterialReparo[]>(() => {
    try {
      const salvo = localStorage.getItem(CHAVE_STORAGE);
      if (salvo) return JSON.parse(salvo);
    } catch (_e) {
      // fallback
    }
    return MATERIAIS_PADRAO;
  });

  const [busca, setBusca] = useState("");
  const [categoriaAtiva, setCategoriaAtiva] = useState("TODAS");
  const [somenteEstoqueBaixo, setSomenteEstoqueBaixo] = useState(false);
  const [abaInternaMateriais, setAbaInternaMateriais] = useState<"almoxarifado" | "viaturas">("almoxarifado");

  // Estados dos modais
  const [modalAberto, setModalAberto] = useState(false);
  const [materialEmEdicao, setMaterialEmEdicao] = useState<MaterialReparo | null>(null);
  const [materialParaExcluir, setMaterialParaExcluir] = useState<MaterialReparo | null>(null);

  // Modal Alterar Valor Rápido
  const [modalAlterarValor, setModalAlterarValor] = useState<MaterialReparo | null>(null);
  const [valorCustoInput, setValorCustoInput] = useState<number>(0);
  const [valorVendaInput, setValorVendaInput] = useState<number>(0);
  const [margemInput, setMargemInput] = useState<number>(0);

  // Modal Reajuste em Lote
  const [modalReajusteLote, setModalReajusteLote] = useState(false);
  const [percentualReajuste, setPercentualReajuste] = useState<number>(10);
  const [categoriaReajuste, setCategoriaReajuste] = useState<string>("TODAS");

  // Modal Transferir Insumo para Viatura
  const [modalTransferenciaViatura, setModalTransferenciaViatura] = useState<MaterialReparo | null>(null);
  const [qtdTransferir, setQtdTransferir] = useState<number>(1);
  const [viaturaSelecionada, setViaturaSelecionada] = useState("Viatura 01 - Amarok Resolve (Téc. Carlos)");

  const abrirModalAlterarValor = (mat: MaterialReparo) => {
    setModalAlterarValor(mat);
    setValorCustoInput(mat.precoCusto);
    setValorVendaInput(mat.precoVenda);
    setMargemInput(mat.margem);
  };

  const lidarComSalvarValorRapido = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalAlterarValor) return;
    const agora = new Date();
    const dataHoraStr = `Hoje, ${String(agora.getHours()).padStart(2, "0")}:${String(agora.getMinutes()).padStart(2, "0")}`;
    const novos = materiais.map((m) => {
      if (m.id !== modalAlterarValor.id) return m;
      return {
        ...m,
        precoCusto: Number(valorCustoInput),
        precoVenda: Number(valorVendaInput),
        margem: Number(margemInput),
        atualizadoEm: dataHoraStr,
      };
    });
    salvarNoStorage(novos);
    onNotificar?.(
      `Preço de "${modalAlterarValor.nome}" alterado para ${reais(valorVendaInput)} (Custo: ${reais(valorCustoInput)})!`,
    );
    setModalAlterarValor(null);
  };

  const aplicarReajusteLote = (e: React.FormEvent) => {
    e.preventDefault();
    if (percentualReajuste === 0) return;
    const fator = 1 + percentualReajuste / 100;
    const agora = new Date();
    const dataHoraStr = `Hoje, ${String(agora.getHours()).padStart(2, "0")}:${String(agora.getMinutes()).padStart(2, "0")}`;
    const novos = materiais.map((m) => {
      if (categoriaReajuste !== "TODAS" && m.categoria !== categoriaReajuste) return m;
      const novaVenda = Math.round(m.precoVenda * fator * 100) / 100;
      const novaMargem =
        m.precoCusto > 0 ? Math.round(((novaVenda - m.precoCusto) / m.precoCusto) * 1000) / 10 : m.margem;
      return {
        ...m,
        precoVenda: novaVenda,
        margem: novaMargem,
        atualizadoEm: `${dataHoraStr} (Reajuste ${percentualReajuste > 0 ? "+" : ""}${percentualReajuste}%)`,
      };
    });
    salvarNoStorage(novos);
    onNotificar?.(
      `Reajuste de ${percentualReajuste > 0 ? "+" : ""}${percentualReajuste}% aplicado aos materiais com sucesso!`,
    );
    setModalReajusteLote(false);
  };

  // Formulário do Modal (Edição ou Novo)
  const [formId, setFormId] = useState("");
  const [formCodigoBarras, setFormCodigoBarras] = useState("");
  const [formNome, setFormNome] = useState("");
  const [formCategoria, setFormCategoria] = useState<MaterialReparo["categoria"]>("Elétrica");
  const [formMarca, setFormMarca] = useState("");
  const [formNcm, setFormNcm] = useState("8536.20.00");
  const [formUnidade, setFormUnidade] = useState("un");
  const [formPrecoCusto, setFormPrecoCusto] = useState<number>(0);
  const [formMargem, setFormMargem] = useState<number>(60);
  const [formPrecoVenda, setFormPrecoVenda] = useState<number>(0);
  const [formEstoqueCentral, setFormEstoqueCentral] = useState<number>(10);
  const [formEstoqueViaturas, setFormEstoqueViaturas] = useState<number>(2);
  const [formEstoqueMinimo, setFormEstoqueMinimo] = useState<number>(5);
  const [formFornecedor, setFormFornecedor] = useState("Eletro Tangará Distribuidora");
  const [formPrateleira, setFormPrateleira] = useState("Corredor B - Prateleira 01");
  const [formIcmsMt, setFormIcmsMt] = useState<number>(17);
  const [formIssqnInsumo, setFormIssqnInsumo] = useState<number>(2);

  const executarTransferenciaViatura = (e: React.FormEvent) => {
    e.preventDefault();
    if (!modalTransferenciaViatura || qtdTransferir <= 0) return;
    if (modalTransferenciaViatura.estoqueCentral < qtdTransferir) {
      alert(
        `Estoque central insuficiente! Disponível no depósito: ${modalTransferenciaViatura.estoqueCentral} ${modalTransferenciaViatura.unidade}`,
      );
      return;
    }
    const novos = materiais.map((m) => {
      if (m.id !== modalTransferenciaViatura.id) return m;
      const novoCentral = m.estoqueCentral - qtdTransferir;
      const novoViaturas = m.estoqueViaturas + qtdTransferir;
      return {
        ...m,
        estoqueCentral: novoCentral,
        estoqueViaturas: novoViaturas,
        status: (novoCentral <= m.estoqueMinimo ? "ALERTA_ESTOQUE" : "DISPONÍVEL") as MaterialReparo["status"],
        atualizadoEm: `Hoje às ${new Date().toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} (Transferência p/ ${viaturaSelecionada.split(" - ")[0]})`,
      };
    });
    salvarNoStorage(novos);
    onNotificar?.(
      `${qtdTransferir}x ${modalTransferenciaViatura.nome} transferidos com sucesso para ${viaturaSelecionada}!`,
    );
    setModalTransferenciaViatura(null);
  };

  // Persistência no LocalStorage
  const salvarNoStorage = (novos: MaterialReparo[]) => {
    setMateriais(novos);
    try {
      localStorage.setItem(CHAVE_STORAGE, JSON.stringify(novos));
    } catch (_e) {
      // ignore
    }
    window.dispatchEvent(new CustomEvent("guimaraes_materiais_alterados", { detail: novos }));
    window.dispatchEvent(new CustomEvent("storage", { detail: novos }));
  };

  const calcularStatus = (central: number, minimo: number): MaterialReparo["status"] => {
    if (central <= 0) return "ESGOTADO";
    if (central <= minimo) return "ALERTA_ESTOQUE";
    return "DISPONÍVEL";
  };

  // Abrir modal para novo
  const abrirModalNovo = () => {
    const proximoNum = materiais.length + 1;
    const novoId = `MAT-${String(proximoNum).padStart(3, "0")}`;
    setMaterialEmEdicao(null);
    setFormId(novoId);
    setFormCodigoBarras(`789123456${String(proximoNum).padStart(4, "0")}`);
    setFormNome("");
    setFormCategoria("Elétrica");
    setFormMarca("");
    setFormNcm("8536.20.00");
    setFormUnidade("un");
    setFormPrecoCusto(25.0);
    setFormMargem(60);
    setFormPrecoVenda(40.0);
    setFormEstoqueCentral(10);
    setFormEstoqueViaturas(2);
    setFormEstoqueMinimo(5);
    setFormFornecedor("Eletro Tangará Distribuidora");
    setFormPrateleira("Corredor B - Prateleira 01");
    setFormIcmsMt(17);
    setFormIssqnInsumo(2);
    setModalAberto(true);
  };

  // Abrir modal para editar
  const abrirModalEditar = (mat: MaterialReparo) => {
    setMaterialEmEdicao(mat);
    setFormId(mat.id);
    setFormCodigoBarras(mat.codigoBarras);
    setFormNome(mat.nome);
    setFormCategoria(mat.categoria);
    setFormMarca(mat.marca);
    setFormNcm(mat.ncm);
    setFormUnidade(mat.unidade);
    setFormPrecoCusto(mat.precoCusto);
    setFormMargem(mat.margem);
    setFormPrecoVenda(mat.precoVenda);
    setFormEstoqueCentral(mat.estoqueCentral);
    setFormEstoqueViaturas(mat.estoqueViaturas);
    setFormEstoqueMinimo(mat.estoqueMinimo);
    setFormFornecedor(mat.fornecedor);
    setFormPrateleira(mat.localizacaoPrateleira);
    setFormIcmsMt(mat.aliquotaIcmsMt || 17);
    setFormIssqnInsumo(mat.aliquotaIssqnInsumo || 2);
    setModalAberto(true);
  };

  // Salvar formulário (criação ou edição)
  const lidarComSalvar = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formNome.trim()) {
      alert("Por favor, preencha o nome do material.");
      return;
    }

    const agora = new Date();
    const dataHoraStr = `Hoje, ${String(agora.getHours()).padStart(2, "0")}:${String(agora.getMinutes()).padStart(2, "0")}`;
    const statusCalculado = calcularStatus(formEstoqueCentral, formEstoqueMinimo);

    const materialAtualizado: MaterialReparo = {
      id: formId,
      codigoBarras: formCodigoBarras || `78900000${Date.now().toString().slice(-5)}`,
      nome: formNome.trim(),
      categoria: formCategoria,
      marca: formMarca.trim() || "Genérico Homologado",
      ncm: formNcm.trim() || "8481.90.10",
      aliquotaIcmsMt: Number(formIcmsMt),
      aliquotaPis: 0.65,
      aliquotaCofins: 3.0,
      aliquotaIssqnInsumo: Number(formIssqnInsumo),
      unidade: formUnidade,
      precoCusto: Number(formPrecoCusto),
      margem: Number(formMargem),
      precoVenda: Number(formPrecoVenda),
      estoqueCentral: Number(formEstoqueCentral),
      estoqueViaturas: Number(formEstoqueViaturas),
      estoqueMinimo: Number(formEstoqueMinimo),
      fornecedor: formFornecedor.trim() || "Distribuidor Tangará da Serra",
      localizacaoPrateleira: formPrateleira.trim() || "Geral",
      status: statusCalculado,
      atualizadoEm: dataHoraStr,
    };

    if (materialEmEdicao) {
      // Atualizar existente
      const novos = materiais.map((m) => (m.id === materialEmEdicao.id ? materialAtualizado : m));
      salvarNoStorage(novos);
      onNotificar?.(`Material "${materialAtualizado.nome}" atualizado com sucesso!`);
    } else {
      // Incluir novo no topo
      const novos = [materialAtualizado, ...materiais];
      salvarNoStorage(novos);
      onNotificar?.(`Material "${materialAtualizado.nome}" cadastrado com sucesso!`);
    }

    setModalAberto(false);
  };

  // Excluir material
  const confirmarExclusao = () => {
    if (!materialParaExcluir) return;
    const novos = materiais.filter((m) => m.id !== materialParaExcluir.id);
    salvarNoStorage(novos);
    onNotificar?.(`Material "${materialParaExcluir.nome}" excluído com sucesso.`);
    setMaterialParaExcluir(null);
  };

  // Ajuste rápido de estoque central (+ / -)
  const ajustarEstoqueRapido = (id: string, delta: number) => {
    const novos = materiais.map((m) => {
      if (m.id !== id) return m;
      const novoCentral = Math.max(0, m.estoqueCentral + delta);
      return {
        ...m,
        estoqueCentral: novoCentral,
        status: calcularStatus(novoCentral, m.estoqueMinimo),
        atualizadoEm: "Agora",
      };
    });
    salvarNoStorage(novos);
  };

  // Transferência rápida entre Central e Viatura
  const transferirParaViatura = (id: string, qtd: number) => {
    const novos = materiais.map((m) => {
      if (m.id !== id) return m;
      if (m.estoqueCentral < qtd) {
        alert("Estoque central insuficiente para embarque na viatura!");
        return m;
      }
      const novoCentral = m.estoqueCentral - qtd;
      const novoViatura = m.estoqueViaturas + qtd;
      return {
        ...m,
        estoqueCentral: novoCentral,
        estoqueViaturas: novoViatura,
        status: calcularStatus(novoCentral, m.estoqueMinimo),
        atualizadoEm: "Agora (Embarque)",
      };
    });
    salvarNoStorage(novos);
    onNotificar?.("Peças transferidas para a viatura com sucesso!");
  };

  // Exportar CSV
  const exportarCsv = () => {
    const cabecalho =
      "ID;Código de Barras;Nome;Categoria;Marca;NCM;Unidade;Preço Custo;Margem (%);Preço Venda;Estoque Central;Estoque Viaturas;Estoque Mínimo;Fornecedor;Prateleira;Status;Atualizado Em\n";
    const linhas = materiais
      .map(
        (m) =>
          `"${m.id}";"${m.codigoBarras}";"${m.nome}";"${m.categoria}";"${m.marca}";"${m.ncm}";"${m.unidade}";${m.precoCusto};${m.margem};${m.precoVenda};${m.estoqueCentral};${m.estoqueViaturas};${m.estoqueMinimo};"${m.fornecedor}";"${m.localizacaoPrateleira}";"${m.status}";"${m.atualizadoEm}"`,
      )
      .join("\n");
    const blob = new Blob([cabecalho + linhas], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `inventario-materiais-tangara-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
    onNotificar?.("Relatório CSV de materiais baixado com sucesso!");
  };

  // Restaurar dados padrão se necessário
  const restaurarPadrao = () => {
    if (confirm("Deseja restaurar a lista padrão de materiais de Tangará da Serra?")) {
      salvarNoStorage(MATERIAIS_PADRAO);
      onNotificar?.("Catálogo de materiais restaurado para o padrão!");
    }
  };

  // Filtros aplicados
  const materiaisFiltrados = useMemo(() => {
    return materiais.filter((m) => {
      const matchBusca =
        !busca.trim() ||
        m.nome.toLowerCase().includes(busca.toLowerCase()) ||
        m.id.toLowerCase().includes(busca.toLowerCase()) ||
        m.marca.toLowerCase().includes(busca.toLowerCase()) ||
        m.ncm.includes(busca) ||
        m.categoria.toLowerCase().includes(busca.toLowerCase()) ||
        m.fornecedor.toLowerCase().includes(busca.toLowerCase());

      const matchCat = categoriaAtiva === "TODAS" || m.categoria === categoriaAtiva;
      const matchEstoque = !somenteEstoqueBaixo || m.status === "ALERTA_ESTOQUE" || m.status === "ESGOTADO";

      return matchBusca && matchCat && matchEstoque;
    });
  }, [materiais, busca, categoriaAtiva, somenteEstoqueBaixo]);

  // Estatísticas do Almoxarifado
  const stats = useMemo(() => {
    const totalItens = materiais.length;
    const valorTotalEstoque = materiais.reduce((acc, m) => acc + m.precoCusto * m.estoqueCentral, 0);
    const totalPecasViaturas = materiais.reduce((acc, m) => acc + m.estoqueViaturas, 0);
    const alertasEstoque = materiais.filter((m) => m.status === "ALERTA_ESTOQUE" || m.status === "ESGOTADO").length;
    return { totalItens, valorTotalEstoque, totalPecasViaturas, alertasEstoque };
  }, [materiais]);

  return (
    <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
      {/* CABEÇALHO & BOTÕES PRINCIPAIS */}
      <div
        style={{
          display: "flex",
          justifyContent: "space-between",
          alignItems: "flex-start",
          flexWrap: "wrap",
          gap: 16,
        }}
      >
        <div>
          <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 4 }}>
            <h2 style={{ fontSize: 22, fontWeight: 900, margin: 0, color: "#0f172a" }}>
              Almoxarifado & Materiais de Reparo
            </h2>
            <span
              style={{
                fontSize: 11,
                fontWeight: 800,
                padding: "2px 8px",
                borderRadius: 4,
                background: "#FFF7ED",
                color: "#0284c7",
              }}
            >
              TANGARÁ DA SERRA - MT
            </span>
          </div>
          <p style={{ margin: 0, color: "#64748b", fontSize: 13 }}>
            Controle de peças de reposição com tributação SEFAZ-MT (NCM), precificação com markup, estoque central e
            viaturas da frota.
          </p>

          {/* ATALHOS RÁPIDOS ENTRE SERVIÇOS E MATERIAIS */}
          <div style={{ display: "flex", gap: 8, marginTop: 14 }}>
            {onNavegarParaServicos && (
              <button
                type="button"
                onClick={onNavegarParaServicos}
                style={{
                  background: "#f1f5f9",
                  color: "#475569",
                  border: "1px solid #cbd5e1",
                  borderRadius: 6,
                  padding: "6px 14px",
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                }}
              >
                <Wrench size={13} />
                Ir para Serviços & Preços ➔
              </button>
            )}
            <button
              type="button"
              onClick={() => setAbaInternaMateriais("almoxarifado")}
              style={{
                background: abaInternaMateriais === "almoxarifado" ? "#0284c7" : "#f1f5f9",
                color: abaInternaMateriais === "almoxarifado" ? "#ffffff" : "#475569",
                border: abaInternaMateriais === "almoxarifado" ? "none" : "1px solid #cbd5e1",
                borderRadius: 6,
                padding: "6px 14px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Boxes size={13} />
              Almoxarifado Central ({materiais.length})
            </button>
            <button
              type="button"
              onClick={() => setAbaInternaMateriais("viaturas")}
              style={{
                background: abaInternaMateriais === "viaturas" ? "#091e3a" : "#f1f5f9",
                color: abaInternaMateriais === "viaturas" ? "#ffffff" : "#475569",
                border: abaInternaMateriais === "viaturas" ? "none" : "1px solid #cbd5e1",
                borderRadius: 6,
                padding: "6px 14px",
                fontSize: 12,
                fontWeight: 700,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                gap: 6,
              }}
            >
              <Truck size={13} color={abaInternaMateriais === "viaturas" ? "#38bdf8" : "#f59e0b"} />
              Viaturas da Frota Resolve (3 Veículos)
            </button>
          </div>
        </div>

        <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
          <button
            type="button"
            onClick={() => setModalReajusteLote(true)}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              color: "#334155",
              padding: "9px 14px",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Percent size={15} color="#0284c7" />
            Reajuste em Lote (%)
          </button>
          <button
            type="button"
            onClick={exportarCsv}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              color: "#334155",
              padding: "9px 14px",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 700,
              cursor: "pointer",
            }}
          >
            <Download size={15} />
            Exportar CSV
          </button>

          <button
            type="button"
            onClick={restaurarPadrao}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 6,
              background: "#ffffff",
              border: "1px solid #cbd5e1",
              color: "#64748b",
              padding: "9px 14px",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 600,
              cursor: "pointer",
            }}
          >
            <RotateCw size={15} />
            Restaurar
          </button>

          <button
            type="button"
            onClick={abrirModalNovo}
            style={{
              display: "flex",
              alignItems: "center",
              gap: 8,
              background: "#0284c7",
              border: "none",
              color: "#ffffff",
              padding: "10px 18px",
              borderRadius: 8,
              fontSize: 13,
              fontWeight: 800,
              cursor: "pointer",
              boxShadow: "0 2px 8px rgba(2, 132, 199, 0.3)",
            }}
          >
            <Plus size={16} />
            Novo Material (+)
          </button>
        </div>
      </div>

      {abaInternaMateriais === "viaturas" ? (
        <div style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
            {[
              {
                id: "v-01",
                nome: "Viatura 01 · Amarok Resolve 4x4",
                placa: "QBM-4A12 (Tangará da Serra)",
                tecnico: "Carlos Eduardo Santos (Eletricista NR-10)",
                telefone: "(65) 99988-3322",
                especialidade: "Climatização Split, Elétrica e Reparos Rápidos",
                carga: "650 kg / 1.000 kg (65%)",
                status: "EM ROTA · JARDIM EUROPA",
                cor: "#0284c7",
                itens: ["Disjuntores DIN", "DPS Clamper", "Fita Autofusão 3M", "Cabo 2,5mm²", "Gás R410A"],
              },
              {
                id: "v-02",
                nome: "Viatura 02 · Fiorino Express Refrigerada",
                placa: "RAZ-7H90 (Tangará da Serra)",
                tecnico: "Lucas Silveira (Marido de Aluguel Multitarefa)",
                telefone: "(65) 99988-3321",
                especialidade: "Instalações Gerais, Fechaduras Digitais e Montagem",
                carga: "420 kg / 650 kg (64%)",
                status: "EM ATENDIMENTO · CENTRO",
                cor: "#16a34a",
                itens: ["Fechaduras Intelbras", "Massa Acrílica", "Buchas Drywall", "Torneiras Gourmet"],
              },
              {
                id: "v-03",
                nome: "Viatura 03 · Hilux Obras & Poços Artesianos",
                placa: "QBO-3C45 (Tangará da Serra)",
                tecnico: "Márcio Roberto Silva (Encanador & Poços SAMAE)",
                telefone: "(65) 99988-3323",
                especialidade: "Bombas Submersas, Tubos Edutores e Hidráulica",
                carga: "820 kg / 1.000 kg (82%)",
                status: "DESLOCAMENTO · VILA ALTA",
                cor: "#ea580c",
                itens: ["Tubo PVC Esgoto 100mm", "Registros Esfera Docol", "Válvulas de Retenção", "Manta Asfáltica"],
              },
            ].map((v) => (
              <div
                key={v.id}
                style={{
                  background: "#ffffff",
                  borderRadius: 12,
                  border: "1px solid #e2e8f0",
                  padding: 20,
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                  boxShadow: "0 2px 4px rgba(0,0,0,0.03)",
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start" }}>
                  <div>
                    <span
                      style={{
                        display: "inline-block",
                        padding: "2px 8px",
                        borderRadius: 4,
                        fontSize: 10,
                        fontWeight: 800,
                        background: "#f1f5f9",
                        color: "#475569",
                        marginBottom: 4,
                      }}
                    >
                      {v.placa}
                    </span>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>{v.nome}</h3>
                  </div>
                  <Truck size={22} color={v.cor} />
                </div>

                <div style={{ fontSize: 12, color: "#334155" }}>
                  <div>
                    <strong>Técnico Responsável:</strong> {v.tecnico}
                  </div>
                  <div style={{ color: "#64748b" }}>
                    <strong>Contato:</strong> {v.telefone} · {v.especialidade}
                  </div>
                </div>

                <div
                  style={{
                    background: "#f8fafc",
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "1px solid #e2e8f0",
                    fontSize: 11,
                  }}
                >
                  <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                    <span style={{ color: "#64748b" }}>Ocupação da Caçamba / Baú:</span>
                    <strong>{v.carga}</strong>
                  </div>
                  <div style={{ display: "flex", justifyContent: "space-between" }}>
                    <span style={{ color: "#64748b" }}>Status Operacional:</span>
                    <strong style={{ color: v.cor }}>{v.status}</strong>
                  </div>
                </div>

                <div>
                  <div style={{ fontSize: 11, fontWeight: 700, color: "#475569", marginBottom: 6 }}>
                    Principais Insumos Embarcados:
                  </div>
                  <div style={{ display: "flex", flexWrap: "wrap", gap: 4 }}>
                    {v.itens.map((it) => (
                      <span
                        key={it}
                        style={{
                          background: "#FFF7ED",
                          color: "#0369a1",
                          padding: "2px 6px",
                          borderRadius: 4,
                          fontSize: 10,
                          fontWeight: 700,
                        }}
                      >
                        ✓ {it}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ) : (
        <>
          {/* CARDS DE STATS DO ALMOXARIFADO */}
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: 16,
            }}
          >
            <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>ITENS CADASTRADOS</span>
                <Boxes size={18} color="#0284c7" />
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, color: "#0f172a" }}>{stats.totalItens}</div>
              <span style={{ fontSize: 11, color: "#64748b" }}>Catálogo homologado em Tangará</span>
            </div>

            <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>VALOR EM ESTOQUE CENTRAL</span>
                <DollarSign size={18} color="#16a34a" />
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, color: "#16a34a" }}>{reais(stats.valorTotalEstoque)}</div>
              <span style={{ fontSize: 11, color: "#64748b" }}>Custo médio de aquisição</span>
            </div>

            <div style={{ background: "#ffffff", padding: "16px 20px", borderRadius: 12, border: "1px solid #e2e8f0" }}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: "#64748b" }}>EMBARCADOS NAS VIATURAS</span>
                <Truck size={18} color="#f59e0b" />
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, color: "#0f172a" }}>{stats.totalPecasViaturas} un</div>
              <span style={{ fontSize: 11, color: "#64748b" }}>Fiorino 01 & Strada 02 em trânsito</span>
            </div>

            <div
              style={{
                background: stats.alertasEstoque > 0 ? "#fef2f2" : "#ffffff",
                padding: "16px 20px",
                borderRadius: 12,
                border: stats.alertasEstoque > 0 ? "1px solid #fecaca" : "1px solid #e2e8f0",
              }}
            >
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                <span
                  style={{ fontSize: 12, fontWeight: 700, color: stats.alertasEstoque > 0 ? "#dc2626" : "#64748b" }}
                >
                  ALERTAS DE ESTOQUE BAIXO
                </span>
                <AlertTriangle size={18} color={stats.alertasEstoque > 0 ? "#dc2626" : "#64748b"} />
              </div>
              <div style={{ fontSize: 26, fontWeight: 900, color: stats.alertasEstoque > 0 ? "#dc2626" : "#0f172a" }}>
                {stats.alertasEstoque}
              </div>
              <span style={{ fontSize: 11, color: stats.alertasEstoque > 0 ? "#b91c1c" : "#64748b" }}>
                {stats.alertasEstoque > 0
                  ? "Exigem reposição urgente com fornecedor"
                  : "Todos os itens no nível seguro"}
              </span>
            </div>
          </div>

          {/* BARRA DE FILTROS & BUSCA */}
          <div
            style={{
              background: "#ffffff",
              borderRadius: 12,
              border: "1px solid #e2e8f0",
              padding: "14px 18px",
              display: "flex",
              flexDirection: "column",
              gap: 12,
            }}
          >
            <div style={{ display: "flex", gap: 12, alignItems: "center", flexWrap: "wrap" }}>
              {/* Campo de Busca */}
              <div
                style={{
                  flex: 1,
                  minWidth: 260,
                  position: "relative",
                  display: "flex",
                  alignItems: "center",
                }}
              >
                <Search size={16} color="#94a3b8" style={{ position: "absolute", left: 12 }} />
                <input
                  type="text"
                  placeholder="Buscar por nome, código, marca, NCM ou fornecedor..."
                  value={busca}
                  onChange={(e) => setBusca(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "9px 12px 9px 36px",
                    border: "1px solid #cbd5e1",
                    borderRadius: 8,
                    fontSize: 13,
                    outline: "none",
                    background: "#f8fafc",
                  }}
                />
                {busca && (
                  <button
                    type="button"
                    onClick={() => setBusca("")}
                    style={{
                      position: "absolute",
                      right: 10,
                      background: "transparent",
                      border: "none",
                      cursor: "pointer",
                      color: "#94a3b8",
                    }}
                  >
                    <X size={14} />
                  </button>
                )}
              </div>

              {/* Toggle de Estoque Baixo */}
              <button
                type="button"
                onClick={() => setSomenteEstoqueBaixo(!somenteEstoqueBaixo)}
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 6,
                  background: somenteEstoqueBaixo ? "#fee2e2" : "#f1f5f9",
                  border: `1px solid ${somenteEstoqueBaixo ? "#fca5a5" : "#cbd5e1"}`,
                  color: somenteEstoqueBaixo ? "#dc2626" : "#475569",
                  padding: "9px 14px",
                  borderRadius: 8,
                  fontSize: 12,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                <AlertTriangle size={14} />
                {somenteEstoqueBaixo ? "Mostrando: Apenas Críticos" : "Filtrar: Estoque Baixo"}
              </button>
            </div>

            {/* Pílulas de Categoria */}
            <div style={{ display: "flex", gap: 8, overflowX: "auto", paddingBottom: 4 }}>
              {["TODAS", "Elétrica", "Hidráulica", "Climatização", "Alvenaria", "Pintura", "Ferragens"].map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategoriaAtiva(cat)}
                  style={{
                    padding: "6px 12px",
                    borderRadius: 6,
                    fontSize: 12,
                    fontWeight: categoriaAtiva === cat ? 800 : 600,
                    background: categoriaAtiva === cat ? "#0284c7" : "#f8fafc",
                    color: categoriaAtiva === cat ? "#ffffff" : "#64748b",
                    border: `1px solid ${categoriaAtiva === cat ? "#0284c7" : "#e2e8f0"}`,
                    cursor: "pointer",
                    whiteSpace: "nowrap",
                    transition: "all 0.15s ease",
                  }}
                >
                  {cat === "TODAS" ? "Todas as Categorias" : cat}
                </button>
              ))}
            </div>
          </div>

          {/* TABELA COMPLETA DE MATERIAIS */}
          <div style={{ background: "#ffffff", borderRadius: 12, border: "1px solid #e2e8f0", overflow: "hidden" }}>
            <div style={{ overflowX: "auto" }}>
              <table style={{ width: "100%", borderCollapse: "collapse", textAlign: "left", fontSize: 13 }}>
                <thead>
                  <tr style={{ background: "#f8fafc", color: "#64748b", borderBottom: "1px solid #e2e8f0" }}>
                    <th style={{ padding: "12px 16px" }}>CÓDIGO / ITEM</th>
                    <th style={{ padding: "12px 16px" }}>CATEGORIA & MARCA</th>
                    <th style={{ padding: "12px 16px" }}>DADOS FISCAIS SEFAZ-MT</th>
                    <th style={{ padding: "12px 16px" }}>PREÇO CUSTO x VENDA</th>
                    <th style={{ padding: "12px 16px" }}>ESTOQUE CENTRAL</th>
                    <th style={{ padding: "12px 16px" }}>NAS VIATURAS</th>
                    <th style={{ padding: "12px 16px" }}>STATUS</th>
                    <th style={{ padding: "12px 16px", textAlign: "center" }}>AÇÕES</th>
                  </tr>
                </thead>
                <tbody>
                  {materiaisFiltrados.length === 0 ? (
                    <tr>
                      <td colSpan={8} style={{ padding: "36px 16px", textAlign: "center", color: "#94a3b8" }}>
                        Nenhum material de reparo encontrado para o filtro aplicado.
                      </td>
                    </tr>
                  ) : (
                    materiaisFiltrados.map((mat) => {
                      const corBadgeCat =
                        mat.categoria === "Elétrica"
                          ? { bg: "#fef3c7", text: "#b45309" }
                          : mat.categoria === "Hidráulica"
                            ? { bg: "#FFF7ED", text: "#0369a1" }
                            : mat.categoria === "Climatização"
                              ? { bg: "#ecfeff", text: "#0e7490" }
                              : mat.categoria === "Pintura"
                                ? { bg: "#fce7f3", text: "#be185d" }
                                : mat.categoria === "Alvenaria"
                                  ? { bg: "#ffedd5", text: "#c2410c" }
                                  : { bg: "#f1f5f9", text: "#475569" };

                      return (
                        <tr key={mat.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                          {/* CÓDIGO / ITEM */}
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 2 }}>
                              <span style={{ fontWeight: 800, color: "#0f172a" }}>{mat.nome}</span>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 6,
                                  fontSize: 11,
                                  color: "#64748b",
                                }}
                              >
                                <span style={{ fontWeight: 700, color: "#0284c7" }}>{mat.id}</span>
                                <span>•</span>
                                <span>EAN: {mat.codigoBarras}</span>
                              </div>
                              <span style={{ fontSize: 11, color: "#94a3b8" }}>📍 {mat.localizacaoPrateleira}</span>
                            </div>
                          </td>

                          {/* CATEGORIA & MARCA */}
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                              <span
                                style={{
                                  fontSize: 11,
                                  fontWeight: 800,
                                  padding: "2px 8px",
                                  borderRadius: 4,
                                  background: corBadgeCat.bg,
                                  color: corBadgeCat.text,
                                  display: "inline-block",
                                  width: "fit-content",
                                }}
                              >
                                {mat.categoria}
                              </span>
                              <span style={{ fontWeight: 600, color: "#334155" }}>{mat.marca}</span>
                              <span style={{ fontSize: 11, color: "#94a3b8" }}>{mat.fornecedor}</span>
                            </div>
                          </td>

                          {/* DADOS FISCAIS SEFAZ-MT */}
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 2, fontSize: 11 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                                <span style={{ color: "#64748b", fontWeight: 600 }}>NCM:</span>
                                <span style={{ fontWeight: 700, color: "#0f172a", fontFamily: "monospace" }}>
                                  {mat.ncm}
                                </span>
                              </div>
                              <span style={{ color: "#16a34a", fontWeight: 600 }}>ICMS MT: {mat.aliquotaIcmsMt}%</span>
                              <span style={{ color: "#64748b" }}>ISSQN Insumo: {mat.aliquotaIssqnInsumo}% (TGA)</span>
                            </div>
                          </td>

                          {/* PREÇO CUSTO x VENDA */}
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 3 }}>
                              <span style={{ fontWeight: 800, color: "#16a34a", fontSize: 14 }}>
                                {reais(mat.precoVenda)}
                              </span>
                              <span style={{ fontSize: 11, color: "#64748b" }}>
                                Custo: {reais(mat.precoCusto)} ({mat.margem}% mkp)
                              </span>
                              <button
                                type="button"
                                onClick={() => abrirModalAlterarValor(mat)}
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  gap: 4,
                                  background: "#f0fdf4",
                                  border: "1px solid #bbf7d0",
                                  color: "#15803d",
                                  padding: "2px 8px",
                                  borderRadius: 4,
                                  fontSize: 11,
                                  fontWeight: 700,
                                  cursor: "pointer",
                                  width: "fit-content",
                                }}
                              >
                                <DollarSign size={12} />
                                Alterar Valor
                              </button>
                            </div>
                          </td>

                          {/* ESTOQUE CENTRAL + BOTÕES RÁPIDOS */}
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                              <div style={{ display: "flex", flexDirection: "column" }}>
                                <span style={{ fontWeight: 800, fontSize: 14, color: "#0f172a" }}>
                                  {mat.estoqueCentral} {mat.unidade}
                                </span>
                                <span style={{ fontSize: 11, color: "#94a3b8" }}>Mínimo: {mat.estoqueMinimo}</span>
                              </div>

                              {/* Ajuste Rápido */}
                              <div style={{ display: "flex", gap: 2 }}>
                                <button
                                  type="button"
                                  onClick={() => ajustarEstoqueRapido(mat.id, -1)}
                                  title="Reduzir 1 unidade do estoque central"
                                  style={{
                                    width: 22,
                                    height: 22,
                                    border: "1px solid #cbd5e1",
                                    background: "#f8fafc",
                                    borderRadius: 4,
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontWeight: 700,
                                    fontSize: 12,
                                    color: "#64748b",
                                  }}
                                >
                                  -
                                </button>
                                <button
                                  type="button"
                                  onClick={() => ajustarEstoqueRapido(mat.id, 1)}
                                  title="Adicionar 1 unidade ao estoque central"
                                  style={{
                                    width: 22,
                                    height: 22,
                                    border: "1px solid #cbd5e1",
                                    background: "#f8fafc",
                                    borderRadius: 4,
                                    cursor: "pointer",
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "center",
                                    fontWeight: 700,
                                    fontSize: 12,
                                    color: "#0284c7",
                                  }}
                                >
                                  +
                                </button>
                              </div>
                            </div>
                          </td>

                          {/* NAS VIATURAS */}
                          <td style={{ padding: "12px 16px" }}>
                            <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                              <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                <Truck size={14} color="#0284c7" />
                                <span style={{ fontWeight: 700, color: "#0284c7" }}>
                                  {mat.estoqueViaturas} {mat.unidade}
                                </span>
                              </div>
                              <button
                                type="button"
                                onClick={() => transferirParaViatura(mat.id, 1)}
                                style={{
                                  fontSize: 10,
                                  fontWeight: 700,
                                  padding: "2px 6px",
                                  borderRadius: 4,
                                  background: "#f0f9ff",
                                  border: "1px solid #FED7AA",
                                  color: "#0369a1",
                                  cursor: "pointer",
                                }}
                              >
                                + Embarcar 1
                              </button>
                            </div>
                          </td>

                          {/* STATUS */}
                          <td style={{ padding: "12px 16px" }}>
                            <span
                              style={{
                                fontSize: 11,
                                fontWeight: 800,
                                padding: "3px 8px",
                                borderRadius: 4,
                                background:
                                  mat.status === "DISPONÍVEL"
                                    ? "#dcfce7"
                                    : mat.status === "ALERTA_ESTOQUE"
                                      ? "#fef3c7"
                                      : "#fee2e2",
                                color:
                                  mat.status === "DISPONÍVEL"
                                    ? "#16a34a"
                                    : mat.status === "ALERTA_ESTOQUE"
                                      ? "#b45309"
                                      : "#dc2626",
                                display: "inline-block",
                              }}
                            >
                              {mat.status}
                            </span>
                          </td>

                          {/* AÇÕES (ALTERAR VALOR / EDITAR / EXCLUIR) */}
                          <td style={{ padding: "12px 16px", textAlign: "center" }}>
                            <div style={{ display: "flex", alignItems: "center", justifyContent: "center", gap: 6 }}>
                              <button
                                type="button"
                                onClick={() => abrirModalAlterarValor(mat)}
                                title="Alterar valor / preço deste material"
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: 30,
                                  height: 30,
                                  background: "#f0fdf4",
                                  border: "1px solid #bbf7d0",
                                  borderRadius: 6,
                                  color: "#16a34a",
                                  cursor: "pointer",
                                }}
                              >
                                <DollarSign size={14} />
                              </button>

                              <button
                                type="button"
                                onClick={() => abrirModalEditar(mat)}
                                title="Editar material e dados fiscais"
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: 30,
                                  height: 30,
                                  background: "#f8fafc",
                                  border: "1px solid #cbd5e1",
                                  borderRadius: 6,
                                  color: "#0284c7",
                                  cursor: "pointer",
                                }}
                              >
                                <Edit size={14} />
                              </button>

                              <button
                                type="button"
                                onClick={() => setMaterialParaExcluir(mat)}
                                title="Excluir material do almoxarifado"
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "center",
                                  width: 30,
                                  height: 30,
                                  background: "#f8fafc",
                                  border: "1px solid #cbd5e1",
                                  borderRadius: 6,
                                  color: "#ef4444",
                                  cursor: "pointer",
                                }}
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      {/* MODAL DE INCLUSÃO / EDIÇÃO COMPLETA */}
      {modalAberto && (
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
              borderRadius: 16,
              maxWidth: 720,
              width: "100%",
              maxHeight: "90vh",
              overflowY: "auto",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              display: "flex",
              flexDirection: "column",
            }}
          >
            {/* Cabeçalho do Modal */}
            <div
              style={{
                padding: "20px 24px",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
                background: "#f8fafc",
              }}
            >
              <div>
                <h3 style={{ fontSize: 18, fontWeight: 900, margin: 0, color: "#0f172a" }}>
                  {materialEmEdicao ? "Editar Material de Reparo" : "Cadastrar Novo Material"}
                </h3>
                <span style={{ fontSize: 12, color: "#64748b" }}>
                  {materialEmEdicao ? `Código: ${materialEmEdicao.id}` : "Inclusão direta no Almoxarifado Central"}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setModalAberto(false)}
                style={{
                  background: "transparent",
                  border: "none",
                  cursor: "pointer",
                  color: "#64748b",
                  padding: 4,
                }}
              >
                <X size={20} />
              </button>
            </div>

            {/* Formulário */}
            <form
              onSubmit={lidarComSalvar}
              style={{ padding: "24px", display: "flex", flexDirection: "column", gap: 18 }}
            >
              {/* Linha 1: Código, Código de Barras e Categoria */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1.5fr 1.5fr", gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Código Interno
                  </label>
                  <input
                    type="text"
                    value={formId}
                    onChange={(e) => setFormId(e.target.value)}
                    required
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                      fontWeight: 700,
                      background: "#f1f5f9",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Código de Barras (EAN)
                  </label>
                  <input
                    type="text"
                    value={formCodigoBarras}
                    onChange={(e) => setFormCodigoBarras(e.target.value)}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Categoria
                  </label>
                  <select
                    value={formCategoria}
                    onChange={(e) => setFormCategoria(e.target.value as MaterialReparo["categoria"])}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                      background: "#ffffff",
                    }}
                  >
                    <option value="Elétrica">Elétrica</option>
                    <option value="Hidráulica">Hidráulica</option>
                    <option value="Climatização">Climatização</option>
                    <option value="Alvenaria">Alvenaria</option>
                    <option value="Pintura">Pintura</option>
                    <option value="Ferragens">Ferragens</option>
                    <option value="EPI">EPI</option>
                    <option value="Ferramentas">Ferramentas</option>
                  </select>
                </div>
              </div>

              {/* Linha 2: Descrição Técnica e Marca */}
              <div style={{ display: "grid", gridTemplateColumns: "2.5fr 1.5fr", gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Nome / Descrição Técnica do Material *
                  </label>
                  <input
                    type="text"
                    value={formNome}
                    onChange={(e) => setFormNome(e.target.value)}
                    placeholder="Ex.: Chuveiro Elétrico Blindado 7500W"
                    required
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                      fontWeight: 600,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Marca / Fabricante
                  </label>
                  <input
                    type="text"
                    value={formMarca}
                    onChange={(e) => setFormMarca(e.target.value)}
                    placeholder="Ex.: Schneider, Tigre, Deca..."
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              {/* SEÇÃO FISCAL SEFAZ-MT */}
              <div
                style={{
                  background: "#f0fdf4",
                  border: "1px solid #bbf7d0",
                  borderRadius: 10,
                  padding: "14px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <FileCheck size={16} color="#16a34a" />
                  <span style={{ fontSize: 12, fontWeight: 800, color: "#166534" }}>
                    DADOS FISCAIS SEFAZ-MT & TANGARÁ DA SERRA
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr 1fr 1fr", gap: 12 }}>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#166534", marginBottom: 4 }}
                    >
                      NCM (Classificação Fiscal)
                    </label>
                    <input
                      type="text"
                      value={formNcm}
                      onChange={(e) => setFormNcm(e.target.value)}
                      placeholder="Ex.: 8536.20.00"
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        border: "1px solid #86efac",
                        borderRadius: 6,
                        fontSize: 12,
                        fontFamily: "monospace",
                        background: "#ffffff",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#166534", marginBottom: 4 }}
                    >
                      ICMS MT (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={formIcmsMt}
                      onChange={(e) => setFormIcmsMt(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        border: "1px solid #86efac",
                        borderRadius: 6,
                        fontSize: 12,
                        background: "#ffffff",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#166534", marginBottom: 4 }}
                    >
                      ISSQN Insumo (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={formIssqnInsumo}
                      onChange={(e) => setFormIssqnInsumo(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        border: "1px solid #86efac",
                        borderRadius: 6,
                        fontSize: 12,
                        background: "#ffffff",
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: 11, fontWeight: 700, color: "#166534", marginBottom: 4 }}
                    >
                      Unidade Medida
                    </label>
                    <select
                      value={formUnidade}
                      onChange={(e) => setFormUnidade(e.target.value)}
                      style={{
                        width: "100%",
                        padding: "7px 10px",
                        border: "1px solid #86efac",
                        borderRadius: 6,
                        fontSize: 12,
                        background: "#ffffff",
                      }}
                    >
                      <option value="un">un (Unidade)</option>
                      <option value="rolo">rolo (Rolo)</option>
                      <option value="barra">barra (Barra 3m/6m)</option>
                      <option value="kg">kg (Quilograma)</option>
                      <option value="m">m (Metro linear)</option>
                      <option value="botija">botija (Botija)</option>
                      <option value="lata">lata (Lata/Galão)</option>
                      <option value="pacote">pacote (Pacote)</option>
                    </select>
                  </div>
                </div>
              </div>

              {/* SEÇÃO DE PRECIFICAÇÃO */}
              <div
                style={{
                  background: "#f8fafc",
                  border: "1px solid #e2e8f0",
                  borderRadius: 10,
                  padding: "14px 16px",
                  display: "flex",
                  flexDirection: "column",
                  gap: 12,
                }}
              >
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                  <DollarSign size={16} color="#0284c7" />
                  <span style={{ fontSize: 12, fontWeight: 800, color: "#0f172a" }}>
                    CUSTO, MARGEM & PREÇO DE VENDA AO CLIENTE
                  </span>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1.2fr", gap: 14 }}>
                  <div>
                    <label
                      style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}
                    >
                      Preço de Custo (R$)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formPrecoCusto}
                      onChange={(e) => {
                        const custo = Number(e.target.value);
                        setFormPrecoCusto(custo);
                        const venda = Number((custo * (1 + formMargem / 100)).toFixed(2));
                        setFormPrecoVenda(venda);
                      }}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        border: "1px solid #cbd5e1",
                        borderRadius: 6,
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}
                    >
                      Margem / Markup (%)
                    </label>
                    <input
                      type="number"
                      step="0.1"
                      value={formMargem}
                      onChange={(e) => {
                        const m = Number(e.target.value);
                        setFormMargem(m);
                        const venda = Number((formPrecoCusto * (1 + m / 100)).toFixed(2));
                        setFormPrecoVenda(venda);
                      }}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        border: "1px solid #cbd5e1",
                        borderRadius: 6,
                        fontSize: 13,
                        fontWeight: 700,
                      }}
                    />
                  </div>

                  <div>
                    <label
                      style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#16a34a", marginBottom: 4 }}
                    >
                      Preço de Venda / Repasse (R$)
                    </label>
                    <input
                      type="number"
                      step="0.01"
                      value={formPrecoVenda}
                      onChange={(e) => setFormPrecoVenda(Number(e.target.value))}
                      style={{
                        width: "100%",
                        padding: "8px 12px",
                        border: "2px solid #16a34a",
                        borderRadius: 6,
                        fontSize: 14,
                        fontWeight: 900,
                        color: "#16a34a",
                      }}
                    />
                  </div>
                </div>
              </div>

              {/* SEÇÃO DE ESTOQUE & LOCALIZAÇÃO */}
              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Estoque Central
                  </label>
                  <input
                    type="number"
                    value={formEstoqueCentral}
                    onChange={(e) => setFormEstoqueCentral(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                      fontWeight: 700,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Nas Viaturas
                  </label>
                  <input
                    type="number"
                    value={formEstoqueViaturas}
                    onChange={(e) => setFormEstoqueViaturas(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#0284c7",
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Estoque Mínimo (Alerta)
                  </label>
                  <input
                    type="number"
                    value={formEstoqueMinimo}
                    onChange={(e) => setFormEstoqueMinimo(Number(e.target.value))}
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                      fontWeight: 700,
                      color: "#dc2626",
                    }}
                  />
                </div>
              </div>

              {/* Linha 5: Fornecedor e Prateleira */}
              <div style={{ display: "grid", gridTemplateColumns: "1.5fr 1fr", gap: 14 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Fornecedor Homologado em Tangará da Serra
                  </label>
                  <input
                    type="text"
                    value={formFornecedor}
                    onChange={(e) => setFormFornecedor(e.target.value)}
                    placeholder="Ex.: Eletro Tangará, Tigre MT..."
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Prateleira / Localização Física
                  </label>
                  <input
                    type="text"
                    value={formPrateleira}
                    onChange={(e) => setFormPrateleira(e.target.value)}
                    placeholder="Ex.: Corredor B - Prateleira 04"
                    style={{
                      width: "100%",
                      padding: "8px 12px",
                      border: "1px solid #cbd5e1",
                      borderRadius: 6,
                      fontSize: 13,
                    }}
                  />
                </div>
              </div>

              {/* Botões do Rodapé */}
              <div
                style={{
                  display: "flex",
                  justifyContent: "flex-end",
                  gap: 12,
                  marginTop: 10,
                  paddingTop: 16,
                  borderTop: "1px solid #e2e8f0",
                }}
              >
                <button
                  type="button"
                  onClick={() => setModalAberto(false)}
                  style={{
                    padding: "10px 18px",
                    background: "#f1f5f9",
                    border: "1px solid #cbd5e1",
                    color: "#475569",
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 700,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 8,
                    padding: "10px 22px",
                    background: "#16a34a",
                    border: "none",
                    color: "#ffffff",
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                    boxShadow: "0 2px 8px rgba(22, 163, 74, 0.3)",
                  }}
                >
                  <Save size={16} />
                  Salvar Material
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL ALTERAR VALOR RÁPIDO DO MATERIAL */}
      {modalAlterarValor && (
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
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              border: "1px solid #e2e8f0",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: "#dcfce7",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#16a34a",
                  }}
                >
                  <DollarSign size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    Alterar Preço / Valor do Material
                  </h3>
                  <span style={{ fontSize: 11, color: "#64748b" }}>Código: {modalAlterarValor.id}</span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalAlterarValor(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={lidarComSalvarValorRapido}
              style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Material Selecionado
                </label>
                <div
                  style={{
                    background: "#f1f5f9",
                    padding: "10px 12px",
                    borderRadius: 8,
                    fontSize: 13,
                    fontWeight: 700,
                    color: "#0f172a",
                  }}
                >
                  {modalAlterarValor.nome} ({modalAlterarValor.marca})
                </div>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                    Preço de Custo (R$)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={valorCustoInput}
                    onChange={(e) => {
                      const novoCusto = Number(e.target.value);
                      setValorCustoInput(novoCusto);
                      if (novoCusto > 0 && valorVendaInput > 0) {
                        setMargemInput(Math.round(((valorVendaInput - novoCusto) / novoCusto) * 1000) / 10);
                      }
                    }}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 14,
                      fontWeight: 700,
                    }}
                  />
                </div>

                <div>
                  <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#16a34a", marginBottom: 4 }}>
                    Preço de Venda / Repasse (R$) *
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    value={valorVendaInput}
                    onChange={(e) => {
                      const novaVenda = Number(e.target.value);
                      setValorVendaInput(novaVenda);
                      if (valorCustoInput > 0 && novaVenda > 0) {
                        setMargemInput(Math.round(((novaVenda - valorCustoInput) / valorCustoInput) * 1000) / 10);
                      }
                    }}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "2px solid #16a34a",
                      fontSize: 15,
                      fontWeight: 900,
                      color: "#16a34a",
                    }}
                  />
                </div>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Margem de Lucro / Markup (%)
                </label>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    type="number"
                    step="0.1"
                    value={margemInput}
                    onChange={(e) => {
                      const novaMargem = Number(e.target.value);
                      setMargemInput(novaMargem);
                      if (valorCustoInput > 0) {
                        setValorVendaInput(Math.round(valorCustoInput * (1 + novaMargem / 100) * 100) / 100);
                      }
                    }}
                    style={{
                      width: "100%",
                      boxSizing: "border-box",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "1px solid #cbd5e1",
                      fontSize: 13,
                    }}
                  />
                  <div style={{ display: "flex", gap: 4 }}>
                    {[40, 60, 80, 100].map((mkp) => (
                      <button
                        key={mkp}
                        type="button"
                        onClick={() => {
                          setMargemInput(mkp);
                          if (valorCustoInput > 0) {
                            setValorVendaInput(Math.round(valorCustoInput * (1 + mkp / 100) * 100) / 100);
                          }
                        }}
                        style={{
                          padding: "6px 8px",
                          borderRadius: 4,
                          border: "1px solid #cbd5e1",
                          background: "#f8fafc",
                          fontSize: 11,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        {mkp}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 10 }}>
                <button
                  type="button"
                  onClick={() => setModalAlterarValor(null)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#16a34a",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Save size={14} />
                  Salvar Preço
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL REAJUSTE EM LOTE DOS MATERIAIS */}
      {modalReajusteLote && (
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
              maxWidth: 460,
              width: "100%",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              border: "1px solid #e2e8f0",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: "#FFF7ED",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#0284c7",
                  }}
                >
                  <Percent size={18} />
                </div>
                <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                  Reajuste de Materiais em Lote
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setModalReajusteLote(false)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={aplicarReajusteLote}
              style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}
            >
              <p style={{ margin: 0, fontSize: 13, color: "#475569" }}>
                Aplique um reajuste percentual nos preços de venda dos materiais do almoxarifado central.
              </p>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Categoria Alvo
                </label>
                <select
                  value={categoriaReajuste}
                  onChange={(e) => setCategoriaReajuste(e.target.value)}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "8px 12px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    fontWeight: 600,
                  }}
                >
                  {["TODAS", "Elétrica", "Hidráulica", "Climatização", "Alvenaria", "Pintura", "Ferragens"].map((c) => (
                    <option key={c} value={c}>
                      {c === "TODAS" ? "Todas as Categorias" : c}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Percentual de Reajuste (%)
                </label>
                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                  <input
                    type="number"
                    step="0.5"
                    required
                    value={percentualReajuste}
                    onChange={(e) => setPercentualReajuste(Number(e.target.value))}
                    style={{
                      flex: 1,
                      boxSizing: "border-box",
                      padding: "8px 12px",
                      borderRadius: 6,
                      border: "2px solid #0284c7",
                      fontSize: 16,
                      fontWeight: 800,
                      outline: "none",
                    }}
                  />
                  <div style={{ display: "flex", gap: 4 }}>
                    {[5, 10, 15].map((pct) => (
                      <button
                        key={pct}
                        type="button"
                        onClick={() => setPercentualReajuste(pct)}
                        style={{
                          padding: "6px 10px",
                          borderRadius: 6,
                          border: "1px solid #cbd5e1",
                          background: "#f1f5f9",
                          fontSize: 12,
                          fontWeight: 700,
                          cursor: "pointer",
                        }}
                      >
                        +{pct}%
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalReajusteLote(false)}
                  style={{
                    padding: "8px 16px",
                    borderRadius: 6,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "8px 18px",
                    borderRadius: 6,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Save size={14} />
                  Aplicar Reajuste
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* MODAL DE CONFIRMAÇÃO DE EXCLUSÃO */}
      {materialParaExcluir && (
        <div
          style={{
            position: "fixed",
            inset: 0,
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
              maxWidth: 440,
              width: "100%",
              padding: "24px",
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              display: "flex",
              flexDirection: "column",
              gap: 16,
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
              <div
                style={{
                  width: 44,
                  height: 44,
                  borderRadius: 22,
                  background: "#fee2e2",
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  color: "#dc2626",
                }}
              >
                <Trash2 size={22} />
              </div>
              <div>
                <h4 style={{ fontSize: 16, fontWeight: 900, margin: 0, color: "#0f172a" }}>Confirmar Exclusão</h4>
                <span style={{ fontSize: 12, color: "#64748b" }}>Esta ação não pode ser desfeita</span>
              </div>
            </div>

            <p style={{ margin: 0, fontSize: 13, color: "#475569", lineHeight: 1.5 }}>
              Tem certeza que deseja excluir o material <strong>"{materialParaExcluir.nome}"</strong> (
              {materialParaExcluir.id}) do Almoxarifado Central?
            </p>

            <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
              <button
                type="button"
                onClick={() => setMaterialParaExcluir(null)}
                style={{
                  padding: "9px 16px",
                  background: "#f1f5f9",
                  border: "1px solid #cbd5e1",
                  color: "#475569",
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 700,
                  cursor: "pointer",
                }}
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={confirmarExclusao}
                style={{
                  padding: "9px 18px",
                  background: "#dc2626",
                  border: "none",
                  color: "#ffffff",
                  borderRadius: 6,
                  fontSize: 13,
                  fontWeight: 800,
                  cursor: "pointer",
                }}
              >
                Excluir
              </button>
            </div>
          </div>
        </div>
      )}
      {/* ========================================================================= */}
      {/* MODAL: TRANSFERÊNCIA DE INSUMO PARA VIATURA                              */}
      {/* ========================================================================= */}
      {modalTransferenciaViatura && (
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
              boxShadow: "0 20px 25px -5px rgba(0, 0, 0, 0.2)",
              border: "1px solid #e2e8f0",
              overflow: "hidden",
            }}
          >
            <div
              style={{
                padding: "16px 20px",
                background: "#f8fafc",
                borderBottom: "1px solid #e2e8f0",
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <div
                  style={{
                    width: 32,
                    height: 32,
                    borderRadius: 8,
                    background: "#FFF7ED",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    color: "#0284c7",
                  }}
                >
                  <Truck size={18} />
                </div>
                <div>
                  <h3 style={{ margin: 0, fontSize: 16, fontWeight: 800, color: "#0f172a" }}>
                    Alocar Insumo para Viatura
                  </h3>
                  <span style={{ fontSize: 11, color: "#64748b" }}>
                    {modalTransferenciaViatura.id} · {modalTransferenciaViatura.nome}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setModalTransferenciaViatura(null)}
                style={{ background: "transparent", border: "none", cursor: "pointer", color: "#64748b" }}
              >
                <X size={18} />
              </button>
            </div>

            <form
              onSubmit={executarTransferenciaViatura}
              style={{ padding: 20, display: "flex", flexDirection: "column", gap: 14 }}
            >
              <div
                style={{
                  background: "#f1f5f9",
                  padding: "10px 12px",
                  borderRadius: 8,
                  fontSize: 12,
                  display: "flex",
                  justifyContent: "space-between",
                }}
              >
                <span>Disponível no Almoxarifado Central:</span>
                <strong style={{ color: "#0f172a" }}>
                  {modalTransferenciaViatura.estoqueCentral} {modalTransferenciaViatura.unidade}
                </strong>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Viatura Móvel de Destino (Tangará da Serra)
                </label>
                <select
                  value={viaturaSelecionada}
                  onChange={(e) => setViaturaSelecionada(e.target.value)}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    fontSize: 13,
                    fontWeight: 600,
                    outline: "none",
                    background: "#ffffff",
                  }}
                >
                  <option value="Viatura 01 - Amarok Resolve (Téc. Carlos - Hidráulica e Poços)">
                    Viatura 01 - Amarok Resolve (Téc. Carlos - Hidráulica e Poços)
                  </option>
                  <option value="Viatura 02 - Fiorino Express (Téc. Marcos - Elétrica Energisa e Climatização)">
                    Viatura 02 - Fiorino Express (Téc. Marcos - Elétrica e Clima)
                  </option>
                  <option value="Viatura 03 - Hilux Obras (Téc. Roberto - Alvenaria, Telhados e Coberturas)">
                    Viatura 03 - Hilux Obras (Téc. Roberto - Telhados e Obras)
                  </option>
                </select>
              </div>

              <div>
                <label style={{ display: "block", fontSize: 12, fontWeight: 700, color: "#334155", marginBottom: 4 }}>
                  Quantidade a Transferir ({modalTransferenciaViatura.unidade})
                </label>
                <input
                  type="number"
                  min="1"
                  max={modalTransferenciaViatura.estoqueCentral}
                  required
                  value={qtdTransferir}
                  onChange={(e) => setQtdTransferir(Number(e.target.value))}
                  style={{
                    width: "100%",
                    boxSizing: "border-box",
                    padding: "10px 12px",
                    borderRadius: 8,
                    border: "2px solid #0284c7",
                    fontSize: 16,
                    fontWeight: 800,
                    color: "#0f172a",
                    outline: "none",
                  }}
                />
              </div>

              <div style={{ display: "flex", justifyContent: "flex-end", gap: 10, marginTop: 8 }}>
                <button
                  type="button"
                  onClick={() => setModalTransferenciaViatura(null)}
                  style={{
                    padding: "9px 16px",
                    borderRadius: 8,
                    border: "1px solid #cbd5e1",
                    background: "#ffffff",
                    color: "#475569",
                    fontSize: 13,
                    fontWeight: 600,
                    cursor: "pointer",
                  }}
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  style={{
                    padding: "9px 20px",
                    borderRadius: 8,
                    border: "none",
                    background: "#0284c7",
                    color: "#ffffff",
                    fontSize: 13,
                    fontWeight: 800,
                    cursor: "pointer",
                    display: "flex",
                    alignItems: "center",
                    gap: 6,
                  }}
                >
                  <Truck size={15} /> Confirmar Alocação
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
