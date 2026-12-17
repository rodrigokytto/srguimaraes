import {
  Building2,
  Check,
  Copy,
  DollarSign,
  FileText,
  Package,
  Plus,
  RefreshCw,
  Scale,
  ShieldCheck,
  Sparkles,
  Trash2,
  X,
} from "lucide-react";
import type React from "react";
import { useEffect, useState } from "react";
import type { ItemCatalogoMt } from "./tiposCatalogoMateriaisMt";

export interface ModalCadastroMaterialProps {
  aberto: boolean;
  onFechar: () => void;
  onSalvar: (material: ItemCatalogoMt) => void;
  onExcluir?: (id: string) => void;
  materialEdicao?: ItemCatalogoMt | null;
  modoDuplicacao?: boolean;
}

export const CATEGORIAS_OFICIAIS = [
  "Aço e Metais",
  "Agregados Minerais",
  "Alvenarias e Fechamentos",
  "Cimentos e Argamassas",
  "Coberturas e Telhados",
  "Estrutural e Aço",
  "Fixações e Serralheria",
  "Iluminação",
  "Impermeabilização e Drenagem",
  "Instalações Elétricas",
  "Instalações Hidráulicas e Esgoto",
  "Louças e Metais Sanitários",
  "Madeiramento e Esquadrias",
  "Madeiras, Decks e Marcenaria",
  "Máquinas e Equipamentos",
  "Pisos e Revestimentos",
  "Pinturas e Acabamentos",
  "Serviços de Engenharia e Instalações (SINAPI-MT)",
  "Outros Materiais de Construção",
];

export const FASES_OBRA_OFICIAIS = [
  "01. Serviços Preliminares & Canteiro",
  "02. Terraplenagem & Contenções",
  "03. Fundações Profundas & Superficiais",
  "04. Estrutura de Concreto Armado & Aço",
  "05. Alvenarias & Fechamentos Verticais",
  "06. Coberturas, Telhados & Rufos",
  "07. Instalações Hidrossanitárias & Gás",
  "08. Instalações Elétricas & SPDA",
  "09. Impermeabilização & Drenagem",
  "10. Revestimentos, Pisos & Pastilhas",
  "11. Forros & Gesso Cartonado (Drywall)",
  "12. Pinturas & Tratamento de Fachadas",
  "13. Esquadrias de Alumínio, Vidros & Portas",
  "14. Louças, Metais & Bancadas",
  "15. Limpeza Final de Obra & Entrega",
];

export const UNIDADES_MEDIDA = [
  { sigla: "UN", nome: "Unidade" },
  { sigla: "M", nome: "Metro Linear" },
  { sigla: "M2", nome: "Metro Quadrado" },
  { sigla: "M3", nome: "Metro Cúbico" },
  { sigla: "KG", nome: "Quilograma" },
  { sigla: "SC", nome: "Saco (50kg / 25kg)" },
  { sigla: "CJ", nome: "Conjunto" },
  { sigla: "CX", nome: "Caixa" },
  { sigla: "BARRA", nome: "Barra (6m / 12m)" },
  { sigla: "L", nome: "Litro" },
  { sigla: "TB", nome: "Tubo" },
  { sigla: "ROLO", nome: "Rolo" },
  { sigla: "MIL", nome: "Milheiro" },
  { sigla: "H", nome: "Hora (Mão de Obra)" },
];

export const CSTS_RTC_OFICIAIS = [
  { cst: "820", descricao: "Regime Específico da Construção Civil & Engenharia (Art. 295 LC 214/2025)" },
  { cst: "000", descricao: "Tributação Integral (Alíquota Padrão CBS/IBS)" },
  { cst: "010", descricao: "Alíquotas Uniformes (FGTS e Operações Financeiras)" },
  { cst: "011", descricao: "Alíquotas Uniformes Reduzidas em 60% ou 30%" },
  { cst: "200", descricao: "Alíquota Reduzida / Alíquota Zero (Insumos Especiais)" },
  { cst: "220", descricao: "Alíquota Fixa por Unidade ou Quantidade (Ad Rem)" },
  { cst: "222", descricao: "Redução de Base de Cálculo (Corretagem 50%, Locação 70%)" },
  { cst: "400", descricao: "Isenção Legal de CBS e IBS" },
  { cst: "410", descricao: "Imunidade e Não Incidência Constitucional" },
  { cst: "510", descricao: "Diferimento Tributário para Etapa Posterior" },
  { cst: "515", descricao: "Suspensão de CBS e IBS" },
  { cst: "600", descricao: "Simples Nacional com Transferência de Crédito" },
  { cst: "800", descricao: "Regime Aduaneiro Especial e ZFM" },
  { cst: "810", descricao: "Regime Automotivo e Semicondutores" },
  { cst: "830", descricao: "Serviços Financeiros e Seguros" },
  { cst: "999", descricao: "Outras Hipóteses Transitórias" },
];

export default function ModalCadastroMaterial({
  aberto,
  onFechar,
  onSalvar,
  onExcluir,
  materialEdicao,
  modoDuplicacao = false,
}: ModalCadastroMaterialProps) {
  const [abaAtiva, setAbaAtiva] = useState<"geral" | "precos" | "fiscal" | "rtc" | "previa">("geral");
  const [termoIa, setTermoIa] = useState("");
  const [analisandoIa, setAnalisandoIa] = useState(false);
  const [sucessoIa, setSucessoIa] = useState(false);
  const [copiado, setCopiado] = useState(false);

  // 1. Identificação & Engenharia
  const [id, setId] = useState("");
  const [codigo, setCodigo] = useState("");
  const [codigoCaixa, setCodigoCaixa] = useState("");
  const [tipo, setTipo] = useState<"material" | "servico">("material");
  const [categoria, setCategoria] = useState("Pisos e Revestimentos");
  const [faseObra, setFaseObra] = useState("10. Revestimentos, Pisos & Pastilhas");
  const [descricao, setDescricao] = useState("");
  const [unidade, setUnidade] = useState("UN");
  const [especificacaoTecnica, setEspecificacaoTecnica] = useState("");
  const [perdaTecnicaPadrao, setPerdaTecnicaPadrao] = useState(5);
  const [leadTimeDias, setLeadTimeDias] = useState(7);
  const [pesoUnitarioKg, setPesoUnitarioKg] = useState<number>(0);
  const [volumeM3, setVolumeM3] = useState<number>(0);

  // 2. Preços, Custos & Marcas
  const [precoReais, setPrecoReais] = useState<number>(0);
  const [precoDesoneradoReais, setPrecoDesoneradoReais] = useState<number>(0);
  const [precoUltimaCompraReais, setPrecoUltimaCompraReais] = useState<number>(0);
  const [curvaAbc, setCurvaAbc] = useState<"A" | "B" | "C">("B");
  const [estoqueMinimo, setEstoqueMinimo] = useState<number>(10);
  const [pontoPedido, setPontoPedido] = useState<number>(20);
  const [fornecedorPrincipal, setFornecedorPrincipal] = useState("");
  const [fornecedorCnpj, setFornecedorCnpj] = useState("");
  const [politicaMarca, setPoliticaMarca] = useState<"sem_marca" | "marcas_homologadas" | "marca_obrigatoria">(
    "marcas_homologadas",
  );
  const [marcaSugerida, setMarcaSugerida] = useState("");
  const [marcasHomologadas, setMarcasHomologadas] = useState<string[]>([]);
  const [novaMarcaInput, setNovaMarcaInput] = useState("");

  // 3. Fiscal SEFAZ-MT
  const [ncm, setNcm] = useState("");
  const [cest, setCest] = useState("");
  const [cfopPadrao, setCfopPadrao] = useState("1.405");
  const [origem, setOrigem] = useState(0);
  const [tipoSped, setTipoSped] = useState("00");
  const [aliquotaIcmsMt, setAliquotaIcmsMt] = useState(17);
  const [sujeitoIcmsSt, setSujeitoIcmsSt] = useState(true);
  const [mvaOriginal, setMvaOriginal] = useState(40);
  const [mvaAjustadaMt, setMvaAjustadaMt] = useState(52.5);
  const [aliquotaInterestadual, setAliquotaInterestadual] = useState(7);
  const [difalAplicavel, setDifalAplicavel] = useState(false);
  const [fethabAplicavel, setFethabAplicavel] = useState(false);
  const [taxaFethabMt, setTaxaFethabMt] = useState(0);
  const [aliquotaPis, setAliquotaPis] = useState(1.65);
  const [aliquotaCofins, setAliquotaCofins] = useState(7.6);

  // 4. Reforma Tributária (RTC - LC 214/2025)
  const [cstRtc, setCstRtc] = useState("820");
  const [cClassTrib, setCClassTrib] = useState("01.01.01");
  const [aliquotaCbsTeste, setAliquotaCbsTeste] = useState(0.9);
  const [aliquotaIbsEstadualTeste, setAliquotaIbsEstadualTeste] = useState(0.075);
  const [aliquotaIbsMunicipalTeste, setAliquotaIbsMunicipalTeste] = useState(0.025);
  const [creditoIbsCbsApropriavel, setCreditoIbsCbsApropriavel] = useState(true);

  // Inicialização dos campos
  useEffect(() => {
    if (!aberto) return;

    if (materialEdicao) {
      setId(modoDuplicacao ? `MAT-USR-${Date.now().toString().slice(-6)}` : materialEdicao.id);
      setCodigo(modoDuplicacao ? `${materialEdicao.codigo}-COPIA` : materialEdicao.codigo);
      setCodigoCaixa(materialEdicao.codigoCaixa || "");
      setTipo(materialEdicao.tipo || "material");
      setCategoria(materialEdicao.categoria || "Outros Materiais de Construção");
      setFaseObra((materialEdicao as any).subcategoriaObra || "01. Serviços Preliminares & Canteiro");
      setDescricao(modoDuplicacao ? `${materialEdicao.descricao} (CÓPIA)` : materialEdicao.descricao);
      setUnidade(materialEdicao.unidade || "UN");
      setEspecificacaoTecnica(materialEdicao.especificacaoTecnica || "");
      setPerdaTecnicaPadrao(materialEdicao.perdaTecnicaPadrao ?? 5);
      setLeadTimeDias((materialEdicao as any).leadTimeDias ?? 7);
      setPesoUnitarioKg((materialEdicao as any).pesoUnitarioKg ?? 0);
      setVolumeM3((materialEdicao as any).volumeM3 ?? 0);

      setPrecoReais(materialEdicao.precoReferenciaCentavos ? materialEdicao.precoReferenciaCentavos / 100 : 0);
      setPrecoDesoneradoReais(
        materialEdicao.precoNaoDesoneradoCentavos
          ? materialEdicao.precoNaoDesoneradoCentavos / 100
          : materialEdicao.precoReferenciaCentavos / 100,
      );
      setPrecoUltimaCompraReais(
        (materialEdicao as any).precoUltimaCompraCentavos
          ? (materialEdicao as any).precoUltimaCompraCentavos / 100
          : materialEdicao.precoReferenciaCentavos / 100,
      );
      setCurvaAbc((materialEdicao as any).curvaAbc || "B");
      setEstoqueMinimo(materialEdicao.estoqueMinimo ?? 10);
      setPontoPedido(materialEdicao.pontoPedido ?? 20);
      setFornecedorPrincipal((materialEdicao as any).fornecedorPrincipalNome || "Distribuidor Regional MT");
      setFornecedorCnpj((materialEdicao as any).fornecedorPrincipalCnpj || "00.000.000/0001-00");
      setPoliticaMarca(materialEdicao.politicaMarca || "marcas_homologadas");
      setMarcaSugerida(materialEdicao.marcaSugerida || "");
      setMarcasHomologadas(materialEdicao.marcasHomologadas ? [...materialEdicao.marcasHomologadas] : []);

      setNcm(materialEdicao.ncm || "6815.99.00");
      setCest(materialEdicao.cest || "10.070.00");
      setCfopPadrao(materialEdicao.cfopPadrao || "1.405");
      setOrigem(materialEdicao.origem ?? 0);
      setTipoSped(materialEdicao.tipoSped || "00");
      setAliquotaIcmsMt(materialEdicao.aliquotaIcmsMt ?? 17);
      setSujeitoIcmsSt(materialEdicao.sujeitoIcmsSt ?? true);
      setMvaOriginal((materialEdicao as any).mvaOriginalPercentual ?? 40);
      setMvaAjustadaMt((materialEdicao as any).mvaAjustadaMtPercentual ?? 52.5);
      setAliquotaInterestadual((materialEdicao as any).aliquotaInterestadual ?? 7);
      setDifalAplicavel((materialEdicao as any).difalAplicavel ?? false);
      setFethabAplicavel(materialEdicao.fethabAplicavel ?? false);
      setTaxaFethabMt((materialEdicao as any).taxaFethabMt ?? 0);
      setAliquotaPis(materialEdicao.aliquotaPis ?? 1.65);
      setAliquotaCofins(materialEdicao.aliquotaCofins ?? 7.6);

      setCstRtc((materialEdicao as any).cstRtc || "820");
      setCClassTrib((materialEdicao as any).cClassTrib || "01.01.01");
      setAliquotaCbsTeste((materialEdicao as any).aliquotaCbsTeste2026 ?? 0.9);
      setAliquotaIbsEstadualTeste((materialEdicao as any).aliquotaIbsEstadualTeste2026 ?? 0.075);
      setAliquotaIbsMunicipalTeste((materialEdicao as any).aliquotaIbsMunicipalTeste2026 ?? 0.025);
      setCreditoIbsCbsApropriavel((materialEdicao as any).creditoIbsCbsApropriavel ?? true);
    } else {
      // Novo Material
      const novoId = `MAT-USR-${Date.now().toString().slice(-6)}`;
      setId(novoId);
      setCodigo(`GUIM-${Date.now().toString().slice(-5)}`);
      setCodigoCaixa("");
      setTipo("material");
      setCategoria("Pisos e Revestimentos");
      setFaseObra("10. Revestimentos, Pisos & Pastilhas");
      setDescricao("");
      setUnidade("M2");
      setEspecificacaoTecnica("");
      setPerdaTecnicaPadrao(7);
      setLeadTimeDias(5);
      setPesoUnitarioKg(18.5);
      setVolumeM3(0.015);
      setPrecoReais(85.0);
      setPrecoDesoneradoReais(78.5);
      setPrecoUltimaCompraReais(82.0);
      setCurvaAbc("B");
      setEstoqueMinimo(50);
      setPontoPedido(100);
      setFornecedorPrincipal("Distribuidor Homologado MT");
      setFornecedorCnpj("");
      setPoliticaMarca("marcas_homologadas");
      setMarcaSugerida("Portobello");
      setMarcasHomologadas(["Portobello", "Biancogres", "Eliane"]);
      setNcm("6907.21.00");
      setCest("10.034.00");
      setCfopPadrao("1.405");
      setOrigem(0);
      setTipoSped("00");
      setAliquotaIcmsMt(17);
      setSujeitoIcmsSt(true);
      setMvaOriginal(40);
      setMvaAjustadaMt(52.5);
      setAliquotaInterestadual(7);
      setDifalAplicavel(false);
      setFethabAplicavel(false);
      setTaxaFethabMt(0);
      setAliquotaPis(1.65);
      setAliquotaCofins(7.6);
      setCstRtc("820");
      setCClassTrib("01.01.01");
      setAliquotaCbsTeste(0.9);
      setAliquotaIbsEstadualTeste(0.075);
      setAliquotaIbsMunicipalTeste(0.025);
      setCreditoIbsCbsApropriavel(true);
    }

    setAbaAtiva("geral");
    setTermoIa("");
    setSucessoIa(false);
  }, [aberto, materialEdicao, modoDuplicacao]);

  if (!aberto) return null;

  // Assistente Inteligente com IA
  const executarAssistenteIa = () => {
    const texto = (termoIa || descricao).trim().toLowerCase();
    if (!texto) return;

    setAnalisandoIa(true);
    setSucessoIa(false);

    setTimeout(() => {
      if (
        texto.includes("tubo") ||
        texto.includes("conex") ||
        texto.includes("esgoto") ||
        texto.includes("joelho") ||
        texto.includes("ppr") ||
        texto.includes("valvula")
      ) {
        setCategoria("Instalações Hidráulicas e Esgoto");
        setFaseObra("07. Instalações Hidrossanitárias & Gás");
        setUnidade(texto.includes("tubo") || texto.includes("barra") ? "M" : "UN");
        setNcm("3917.23.00");
        setCest("10.007.00");
        setSujeitoIcmsSt(true);
        setMvaOriginal(45);
        setMvaAjustadaMt(58.2);
        setMarcasHomologadas(["Tigre", "Amanco Wavin", "Krona", "Fortlev"]);
        setMarcaSugerida("Tigre");
        setPerdaTecnicaPadrao(5);
        if (precoReais === 0) setPrecoReais(45.5);
      } else if (
        texto.includes("cabo") ||
        texto.includes("fio") ||
        texto.includes("disjuntor") ||
        texto.includes("quadro") ||
        texto.includes("eletroduto") ||
        texto.includes("dps")
      ) {
        setCategoria("Instalações Elétricas");
        setFaseObra("08. Instalações Elétricas & SPDA");
        setUnidade(texto.includes("cabo") || texto.includes("fio") ? "M" : "UN");
        setNcm("8544.49.00");
        setCest("10.021.00");
        setSujeitoIcmsSt(true);
        setMvaOriginal(38);
        setMvaAjustadaMt(49.8);
        setMarcasHomologadas(["Sil Fios", "Prysmian", "Schneider Electric", "Siemens", "Cobrecom"]);
        setMarcaSugerida("Sil Fios");
        setPerdaTecnicaPadrao(3);
        if (precoReais === 0) setPrecoReais(32.0);
      } else if (
        texto.includes("porcelanato") ||
        texto.includes("piso") ||
        texto.includes("revestimento") ||
        texto.includes("ceramica")
      ) {
        setCategoria("Pisos e Revestimentos");
        setFaseObra("10. Revestimentos, Pisos & Pastilhas");
        setUnidade("M2");
        setNcm("6907.21.00");
        setCest("10.034.00");
        setSujeitoIcmsSt(true);
        setMvaOriginal(40);
        setMvaAjustadaMt(52.5);
        setMarcasHomologadas(["Portobello", "Biancogres", "Eliane", "Portinari", "Santa Luzia"]);
        setMarcaSugerida("Portobello");
        setPerdaTecnicaPadrao(8);
        if (precoReais === 0) setPrecoReais(119.9);
      } else if (texto.includes("cimento") || texto.includes("argamassa") || texto.includes("concreto")) {
        setCategoria("Cimentos e Argamassas");
        setFaseObra("04. Estrutura de Concreto Armado & Aço");
        setUnidade(texto.includes("concreto") ? "M3" : "SC");
        setNcm(texto.includes("cimento") ? "2523.29.10" : "3824.50.00");
        setCest(texto.includes("cimento") ? "05.001.00" : "10.046.00");
        setSujeitoIcmsSt(true);
        setMarcasHomologadas(["Votoran", "Quartzolit", "Votomassa", "Sika", "Ciplan"]);
        setMarcaSugerida("Votoran");
        setPerdaTecnicaPadrao(5);
        if (precoReais === 0) setPrecoReais(39.9);
      } else if (
        texto.includes("aco") ||
        texto.includes("vergalhao") ||
        texto.includes("ca-50") ||
        texto.includes("ca-60")
      ) {
        setCategoria("Estrutural e Aço");
        setFaseObra("04. Estrutura de Concreto Armado & Aço");
        setUnidade("KG");
        setNcm("7214.20.00");
        setCest("10.001.00");
        setSujeitoIcmsSt(true);
        setMarcasHomologadas(["Gerdau", "ArcelorMittal", "CSN", "Simec"]);
        setMarcaSugerida("Gerdau");
        setPerdaTecnicaPadrao(6);
        if (precoReais === 0) setPrecoReais(8.5);
      }

      if (!descricao.trim()) {
        setDescricao(termoIa.toUpperCase());
      }
      if (!especificacaoTecnica.trim()) {
        setEspecificacaoTecnica(
          `Insumo homologado para o padrão construtivo Guimarães Construtora MT conforme normas ABNT aplicáveis. Controle tecnológico de recebimento e rastreabilidade no canteiro.`,
        );
      }

      setAnalisandoIa(false);
      setSucessoIa(true);
    }, 350);
  };

  const adicionarMarca = () => {
    const nome = novaMarcaInput.trim();
    if (nome && !marcasHomologadas.includes(nome)) {
      const atualizadas = [...marcasHomologadas, nome];
      setMarcasHomologadas(atualizadas);
      setNovaMarcaInput("");
      if (!marcaSugerida) setMarcaSugerida(nome);
    }
  };

  const removerMarca = (nome: string) => {
    const novas = marcasHomologadas.filter((m) => m !== nome);
    setMarcasHomologadas(novas);
    if (marcaSugerida === nome) {
      setMarcaSugerida(novas[0] || "");
    }
  };

  const copiarFicha = () => {
    const fichaTexto = `GUIMARÃES CONSTRUTORA & ENGENHARIA\nFICHA TÉCNICA DO INSUMO\nCódigo: ${codigo}\nDescrição: ${descricao}\nCategoria: ${categoria} (${faseObra})\nUnidade: ${unidade} | Preço Ref.: R$ ${precoReais.toFixed(2)}\nNCM: ${ncm} | CEST: ${cest} | ICMS-ST MT: ${sujeitoIcmsSt ? "SIM" : "NÃO"}\nReforma Tributária (RTC): CST ${cstRtc} | Crédito Art. 295: 100% Compensável\nMarcas Homologadas: ${marcasHomologadas.join(", ")}`;
    navigator.clipboard.writeText(fichaTexto);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  const submeter = (e: React.FormEvent) => {
    e.preventDefault();
    if (!descricao.trim()) {
      alert("Por favor, preencha a descrição do material.");
      setAbaAtiva("geral");
      return;
    }

    const materialFinal: ItemCatalogoMt = {
      id: id || `MAT-USR-${Date.now().toString().slice(-6)}`,
      codigo: codigo || `GUIM-${Date.now().toString().slice(-5)}`,
      codigoCaixa: codigoCaixa || undefined,
      tipo,
      categoria,
      descricao: descricao.trim().toUpperCase(),
      unidade: unidade.toUpperCase(),
      especificacaoTecnica:
        especificacaoTecnica.trim() || `Insumo homologado Guimarães Construtora MT para obras e orçamentos executivos.`,
      ncm: ncm.trim() || "0000.00.00",
      cest: cest.trim() || "00.000.00",
      cfopPadrao: cfopPadrao || (sujeitoIcmsSt ? "1.405" : "1.102"),
      origem,
      tipoSped,
      aliquotaIcmsMt,
      sujeitoIcmsSt,
      fethabAplicavel,
      cstPis: "01",
      aliquotaPis,
      cstCofins: "01",
      aliquotaCofins,
      ufReferencia: "MT",
      precoReferenciaCentavos: Math.round(Number(precoReais || 0) * 100),
      precoNaoDesoneradoCentavos: Math.round(Number(precoDesoneradoReais || precoReais || 0) * 100),
      politicaMarca,
      marcaSugerida: marcaSugerida || (marcasHomologadas[0] ?? "Guimarães"),
      marcasHomologadas: marcasHomologadas.length > 0 ? marcasHomologadas : ["Guimarães Construtora Padrão"],
      origemRegistro: "USUARIO_GUIMARAES_CONSTRUTORA",
      mesReferencia: "12/2026",
      perdaTecnicaPadrao: Number(perdaTecnicaPadrao || 0),
      estoqueMinimo: Number(estoqueMinimo || 0),
      pontoPedido: Number(pontoPedido || 0),
      // Campos estendidos de engenharia e fiscal
      ...({
        subcategoriaObra: faseObra,
        leadTimeDias: Number(leadTimeDias || 0),
        pesoUnitarioKg: Number(pesoUnitarioKg || 0),
        volumeM3: Number(volumeM3 || 0),
        precoUltimaCompraCentavos: Math.round(Number(precoUltimaCompraReais || precoReais || 0) * 100),
        curvaAbc,
        fornecedorPrincipalNome: fornecedorPrincipal,
        fornecedorPrincipalCnpj: fornecedorCnpj,
        mvaOriginalPercentual: Number(mvaOriginal || 0),
        mvaAjustadaMtPercentual: Number(mvaAjustadaMt || 0),
        aliquotaInterestadual: Number(aliquotaInterestadual || 7),
        difalAplicavel,
        taxaFethabMt: Number(taxaFethabMt || 0),
        cstRtc,
        cClassTrib,
        aliquotaCbsTeste2026: Number(aliquotaCbsTeste || 0.9),
        aliquotaIbsEstadualTeste2026: Number(aliquotaIbsEstadualTeste || 0.075),
        aliquotaIbsMunicipalTeste2026: Number(aliquotaIbsMunicipalTeste || 0.025),
        aliquotaTotalIbsTeste2026: Number(aliquotaIbsEstadualTeste + aliquotaIbsMunicipalTeste || 0.1),
        aliquotaCbsPlena2033: 8.8,
        aliquotaIbsEstadualPlena2033: 13.275,
        aliquotaIbsMunicipalPlena2033: 4.425,
        aliquotaTotalIbsPlena2033: 17.7,
        creditoIbsCbsApropriavel,
        percentualCreditoApropriavel: creditoIbsCbsApropriavel ? 100 : 0,
        reformaTributariaRegime: "Regime Regular RTC (LC 214/2025)",
        repositorioOficialRfb: "https://github.com/ReceitaFederal/calculadora-rtc-regime-regular",
      } as any),
    };

    onSalvar(materialFinal);
  };

  const reais = (valor: number) => valor.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

  return (
    <div className="pmr-modal-backdrop">
      <div className="pmr-modal-box">
        {/* Cabeçalho Executivo Minimalista */}
        <div className="pmr-modal-header">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#E0531A] text-white flex items-center justify-center shrink-0 shadow-xs">
              <Package size={20} />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base md:text-lg font-bold text-slate-900 tracking-tight m-0">
                  {modoDuplicacao
                    ? "Duplicar Material / Insumo"
                    : materialEdicao
                      ? "Editar Ficha Técnica & Tributária"
                      : "Novo Cadastro de Material de Engenharia"}
                </h2>
                <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-slate-100 text-slate-700">
                  {codigo || "GUIM-NOVO"}
                </span>
              </div>
              <p className="text-xs text-slate-500 m-0 mt-0.5">
                Guimarães Construtora · Parametrização Completa SINAPI, SEFAZ-MT e Reforma Tributária (RTC)
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={copiarFicha}
              title="Copiar dados da ficha técnica"
              className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-100 transition text-xs inline-flex items-center gap-1"
            >
              {copiado ? <Check size={14} className="text-emerald-600" /> : <Copy size={14} />}
              <span className="hidden sm:inline">{copiado ? "Copiado!" : "Copiar"}</span>
            </button>
            <button
              type="button"
              onClick={onFechar}
              className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Barra do Assistente de IA */}
        <div className="px-6 py-3 bg-orange-50/70 border-b border-orange-200/60 flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-[#9a3412] uppercase tracking-wider flex items-center gap-1.5">
              <Sparkles size={14} className="text-[#E0531A]" />
              Classificador Inteligente com IA (Enquadramento NCM, CEST e Reforma Tributária)
            </span>
            {sucessoIa && (
              <span className="text-[11px] font-bold text-emerald-800 bg-emerald-100 px-2 py-0.5 rounded-full inline-flex items-center gap-1">
                <Check size={12} /> Sugestões aplicadas com sucesso
              </span>
            )}
          </div>
          <div className="flex gap-2">
            <input
              type="text"
              value={termoIa}
              onChange={(e) => setTermoIa(e.target.value)}
              placeholder="Digite o material ou cole da NF-e (ex: Tubo PVC Esgoto 100mm Tigre, Concreto FCK 30 MPa, Cabo Sil 4mm)..."
              className="flex-1 px-3 py-1.5 bg-white border border-orange-200 rounded-lg text-xs md:text-sm text-slate-800 focus:outline-none focus:border-[#E0531A]"
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  executarAssistenteIa();
                }
              }}
            />
            <button
              type="button"
              onClick={executarAssistenteIa}
              disabled={analisandoIa}
              className="px-3.5 py-1.5 bg-[#E0531A] text-white text-xs font-semibold rounded-lg hover:bg-[#c84612] disabled:opacity-50 transition inline-flex items-center gap-1.5 shrink-0"
            >
              {analisandoIa ? <RefreshCw size={13} className="animate-spin" /> : <Sparkles size={13} />}
              <span>{analisandoIa ? "Classificando..." : "Preencher com IA"}</span>
            </button>
          </div>
        </div>

        {/* Abas Minimalistas do Modal */}
        <div className="pmr-drawer-nav">
          <button
            type="button"
            onClick={() => setAbaAtiva("geral")}
            className={`pmr-drawer-nav-item ${abaAtiva === "geral" ? "ativo" : ""}`}
          >
            <Package size={14} /> 1. Engenharia & Especificação
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("precos")}
            className={`pmr-drawer-nav-item ${abaAtiva === "precos" ? "ativo" : ""}`}
          >
            <DollarSign size={14} /> 2. Custos & Marcas Homologadas
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("fiscal")}
            className={`pmr-drawer-nav-item ${abaAtiva === "fiscal" ? "ativo" : ""}`}
          >
            <Building2 size={14} /> 3. Fiscal SEFAZ-MT (ICMS-ST)
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("rtc")}
            className={`pmr-drawer-nav-item ${abaAtiva === "rtc" ? "ativo" : ""}`}
          >
            <Scale size={14} /> 4. Reforma Tributária (RTC RFB)
          </button>
          <button
            type="button"
            onClick={() => setAbaAtiva("previa")}
            className={`pmr-drawer-nav-item ${abaAtiva === "previa" ? "ativo" : ""}`}
          >
            <FileText size={14} /> 5. Ficha Timbrada
          </button>
        </div>

        {/* Formulário com Scroll Suave */}
        <form onSubmit={submeter} className="flex-1 overflow-y-auto p-6 flex flex-col gap-5">
          {/* ABA 1: ENGENHARIA & ESPECIFICAÇÃO */}
          {abaAtiva === "geral" && (
            <div className="pmr-form-grid">
              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">
                  Código do Insumo <span className="req">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value)}
                  placeholder="Ex: GUIM-MAT-0412"
                  className="pmr-input-text font-mono font-bold"
                />
              </div>

              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">Código SINAPI / CUB</label>
                <input
                  type="text"
                  value={codigoCaixa}
                  onChange={(e) => setCodigoCaixa(e.target.value)}
                  placeholder="Código Caixa ex: 00000412"
                  className="pmr-input-text font-mono"
                />
              </div>

              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">
                  Tipo de Insumo <span className="req">*</span>
                </label>
                <select
                  value={tipo}
                  onChange={(e) => setTipo(e.target.value as "material" | "servico")}
                  className="pmr-input-select"
                >
                  <option value="material">Material Físico / Produto</option>
                  <option value="servico">Serviço de Engenharia / Mão de Obra</option>
                </select>
              </div>

              <div className="pmr-col-12 pmr-field-group">
                <label className="pmr-field-label">
                  Descrição Técnica Completa (Padrão ABNT NBR) <span className="req">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={descricao}
                  onChange={(e) => setDescricao(e.target.value)}
                  placeholder="Ex: ABRACADEIRA DE NYLON PARA AMARRACAO DE CABOS, COMPRIMENTO DE *230* X *7,6* MM"
                  className="pmr-input-text font-semibold uppercase"
                />
              </div>

              <div className="pmr-col-6 pmr-field-group">
                <label className="pmr-field-label">
                  Categoria de Engenharia <span className="req">*</span>
                </label>
                <select value={categoria} onChange={(e) => setCategoria(e.target.value)} className="pmr-input-select">
                  {CATEGORIAS_OFICIAIS.map((cat) => (
                    <option key={cat} value={cat}>
                      {cat}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pmr-col-6 pmr-field-group">
                <label className="pmr-field-label">Subcategoria / Fase da Obra</label>
                <select value={faseObra} onChange={(e) => setFaseObra(e.target.value)} className="pmr-input-select">
                  {FASES_OBRA_OFICIAIS.map((fase) => (
                    <option key={fase} value={fase}>
                      {fase}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pmr-col-3 pmr-field-group">
                <label className="pmr-field-label">
                  Unidade <span className="req">*</span>
                </label>
                <select
                  value={unidade}
                  onChange={(e) => setUnidade(e.target.value)}
                  className="pmr-input-select font-mono font-bold"
                >
                  {UNIDADES_MEDIDA.map((u) => (
                    <option key={u.sigla} value={u.sigla}>
                      {u.sigla} ({u.nome})
                    </option>
                  ))}
                </select>
              </div>

              <div className="pmr-col-3 pmr-field-group">
                <label className="pmr-field-label">Perda em Canteiro (%)</label>
                <input
                  type="number"
                  min="0"
                  max="50"
                  step="0.5"
                  value={perdaTecnicaPadrao}
                  onChange={(e) => setPerdaTecnicaPadrao(Number(e.target.value))}
                  className="pmr-input-text"
                />
              </div>

              <div className="pmr-col-3 pmr-field-group">
                <label className="pmr-field-label">Lead Time (Dias)</label>
                <input
                  type="number"
                  min="0"
                  max="180"
                  value={leadTimeDias}
                  onChange={(e) => setLeadTimeDias(Number(e.target.value))}
                  className="pmr-input-text"
                />
              </div>

              <div className="pmr-col-3 pmr-field-group">
                <label className="pmr-field-label">Peso Unitário (kg)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={pesoUnitarioKg}
                  onChange={(e) => setPesoUnitarioKg(Number(e.target.value))}
                  className="pmr-input-text"
                />
              </div>

              <div className="pmr-col-12 pmr-field-group">
                <label className="pmr-field-label">Especificação Técnica & Normas Regulamentadoras</label>
                <textarea
                  rows={4}
                  value={especificacaoTecnica}
                  onChange={(e) => setEspecificacaoTecnica(e.target.value)}
                  placeholder="Especificação de controle tecnológico, ensaios de recebimento e normas ABNT aplicáveis..."
                  className="pmr-input-textarea"
                />
              </div>
            </div>
          )}

          {/* ABA 2: CUSTOS & MARCAS HOMOLOGADAS */}
          {abaAtiva === "precos" && (
            <div className="pmr-form-grid">
              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">
                  Preço Ref. SINAPI-MT (R$) <span className="req">*</span>
                </label>
                <div className="pmr-input-prefix">
                  <span>R$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    required
                    value={precoReais}
                    onChange={(e) => setPrecoReais(Number(e.target.value))}
                    className="pmr-input-text font-bold text-slate-900"
                  />
                </div>
              </div>

              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">Preço Desonerado (R$)</label>
                <div className="pmr-input-prefix">
                  <span>R$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={precoDesoneradoReais}
                    onChange={(e) => setPrecoDesoneradoReais(Number(e.target.value))}
                    className="pmr-input-text"
                  />
                </div>
              </div>

              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">Última Compra / Cotação</label>
                <div className="pmr-input-prefix">
                  <span>R$</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    value={precoUltimaCompraReais}
                    onChange={(e) => setPrecoUltimaCompraReais(Number(e.target.value))}
                    className="pmr-input-text text-emerald-700 font-semibold"
                  />
                </div>
              </div>

              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">Curva ABC de Suprimentos</label>
                <select
                  value={curvaAbc}
                  onChange={(e) => setCurvaAbc(e.target.value as "A" | "B" | "C")}
                  className="pmr-input-select font-bold"
                >
                  <option value="A">Classe A (Alto Impacto Financeiro - Top 20%)</option>
                  <option value="B">Classe B (Médio Impacto - Intermediário 30%)</option>
                  <option value="C">Classe C (Baixo Impacto - Volume 50%)</option>
                </select>
              </div>

              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">Estoque Mínimo Canteiro</label>
                <input
                  type="number"
                  min="0"
                  value={estoqueMinimo}
                  onChange={(e) => setEstoqueMinimo(Number(e.target.value))}
                  className="pmr-input-text"
                />
              </div>

              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">Ponto de Ressuprimento (Pedido)</label>
                <input
                  type="number"
                  min="0"
                  value={pontoPedido}
                  onChange={(e) => setPontoPedido(Number(e.target.value))}
                  className="pmr-input-text"
                />
              </div>

              <div className="pmr-col-6 pmr-field-group">
                <label className="pmr-field-label">Fornecedor Principal Homologado</label>
                <input
                  type="text"
                  value={fornecedorPrincipal}
                  onChange={(e) => setFornecedorPrincipal(e.target.value)}
                  placeholder="Nome fantasia ou razão social do fornecedor"
                  className="pmr-input-text"
                />
              </div>

              <div className="pmr-col-6 pmr-field-group">
                <label className="pmr-field-label">CNPJ do Fornecedor</label>
                <input
                  type="text"
                  value={fornecedorCnpj}
                  onChange={(e) => setFornecedorCnpj(e.target.value)}
                  placeholder="00.000.000/0001-00"
                  className="pmr-input-text font-mono"
                />
              </div>

              <div className="pmr-col-6 pmr-field-group">
                <label className="pmr-field-label">Política de Marcas na Obra</label>
                <select
                  value={politicaMarca}
                  onChange={(e) =>
                    setPoliticaMarca(e.target.value as "sem_marca" | "marcas_homologadas" | "marca_obrigatoria")
                  }
                  className="pmr-input-select"
                >
                  <option value="marcas_homologadas">Marcas Homologadas (Permite similares aprovadas)</option>
                  <option value="marca_obrigatoria">Marca Obrigatória (Memorial Travado)</option>
                  <option value="sem_marca">Sem Exigência de Marca (Commodity)</option>
                </select>
              </div>

              <div className="pmr-col-6 pmr-field-group">
                <label className="pmr-field-label">Marca Sugerida da Engenharia</label>
                <input
                  type="text"
                  value={marcaSugerida}
                  onChange={(e) => setMarcaSugerida(e.target.value)}
                  placeholder="Marca principal recomendada"
                  className="pmr-input-text font-bold text-blue-900"
                />
              </div>

              {/* Gerenciador Dinâmico de Marcas */}
              <div className="pmr-col-12 pmr-field-group">
                <label className="pmr-field-label">Marcas Homologadas pela Construtora</label>
                <div className="flex gap-2 mb-2">
                  <input
                    type="text"
                    value={novaMarcaInput}
                    onChange={(e) => setNovaMarcaInput(e.target.value)}
                    placeholder="Adicionar nova marca homologada..."
                    className="pmr-input-text flex-1"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        adicionarMarca();
                      }
                    }}
                  />
                  <button
                    type="button"
                    onClick={adicionarMarca}
                    className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition inline-flex items-center gap-1 shrink-0"
                  >
                    <Plus size={14} /> Adicionar
                  </button>
                </div>

                <div className="pmr-tags-container">
                  {marcasHomologadas.length === 0 ? (
                    <span className="text-xs text-slate-400">Nenhuma marca adicionada ainda.</span>
                  ) : (
                    marcasHomologadas.map((m) => (
                      <span key={m} className={`pmr-tag-brand ${m === marcaSugerida ? "suggested" : ""}`}>
                        <span>{m}</span>
                        {m === marcaSugerida && (
                          <span className="text-[10px] font-bold text-blue-600">(Principal)</span>
                        )}
                        <button
                          type="button"
                          onClick={() => removerMarca(m)}
                          className="pmr-tag-remove-btn"
                          title="Remover marca"
                        >
                          <X size={12} />
                        </button>
                      </span>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* ABA 3: FISCAL SEFAZ-MT */}
          {abaAtiva === "fiscal" && (
            <div className="pmr-form-grid">
              <div className="pmr-col-6 pmr-field-group">
                <label className="pmr-field-label">
                  NCM (Nomenclatura Comum Mercosul) <span className="req">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={ncm}
                  onChange={(e) => setNcm(e.target.value)}
                  placeholder="0000.00.00"
                  className="pmr-input-text font-mono font-bold"
                />
              </div>

              <div className="pmr-col-6 pmr-field-group">
                <label className="pmr-field-label">CEST (Substituição Tributária MT)</label>
                <input
                  type="text"
                  value={cest}
                  onChange={(e) => setCest(e.target.value)}
                  placeholder="00.000.00"
                  className="pmr-input-text font-mono font-bold"
                />
              </div>

              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">CFOP Padrão de Entrada</label>
                <input
                  type="text"
                  value={cfopPadrao}
                  onChange={(e) => setCfopPadrao(e.target.value)}
                  placeholder="1.405 ou 1.102"
                  className="pmr-input-text font-mono"
                />
              </div>

              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">Origem da Mercadoria</label>
                <select value={origem} onChange={(e) => setOrigem(Number(e.target.value))} className="pmr-input-select">
                  <option value={0}>0 - Nacional</option>
                  <option value={1}>1 - Estrangeira (Importação Direta)</option>
                  <option value={2}>2 - Estrangeira (Mercado Interno)</option>
                  <option value={3}>3 - Nacional (&gt;40% Conteúdo Importado)</option>
                </select>
              </div>

              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">Tipo Item SPED Fiscal</label>
                <select
                  value={tipoSped}
                  onChange={(e) => setTipoSped(e.target.value)}
                  className="pmr-input-select font-mono"
                >
                  <option value="00">00 - Mercadoria Revenda</option>
                  <option value="01">01 - Matéria-Prima</option>
                  <option value="07">07 - Uso e Consumo</option>
                  <option value="08">08 - Ativo Imobilizado</option>
                </select>
              </div>

              <div className="pmr-col-6">
                <label className={`pmr-checkbox-card ${sujeitoIcmsSt ? "checked" : ""}`}>
                  <input type="checkbox" checked={sujeitoIcmsSt} onChange={(e) => setSujeitoIcmsSt(e.target.checked)} />
                  <div>
                    <strong className="text-xs text-slate-800 block">Sujeito a ICMS-ST no Estado de MT</strong>
                    <span className="text-[11px] text-slate-500">
                      Mercadoria sujeita a antecipação ou substituição tributária na SEFAZ-MT conforme Anexo X do RICMS.
                    </span>
                  </div>
                </label>
              </div>

              <div className="pmr-col-6">
                <label className={`pmr-checkbox-card ${fethabAplicavel ? "checked" : ""}`}>
                  <input
                    type="checkbox"
                    checked={fethabAplicavel}
                    onChange={(e) => setFethabAplicavel(e.target.checked)}
                  />
                  <div>
                    <strong className="text-xs text-slate-800 block">Incidência de FETHAB MT</strong>
                    <span className="text-[11px] text-slate-500">
                      Fundo Estadual de Transporte e Habitação aplicável a madeira, areia, brita e agregados minerais.
                    </span>
                  </div>
                </label>
              </div>

              <div className="pmr-col-3 pmr-field-group">
                <label className="pmr-field-label">Alíquota Interna MT (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={aliquotaIcmsMt}
                  onChange={(e) => setAliquotaIcmsMt(Number(e.target.value))}
                  className="pmr-input-text font-bold"
                />
              </div>

              <div className="pmr-col-3 pmr-field-group">
                <label className="pmr-field-label">MVA Original (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={mvaOriginal}
                  onChange={(e) => setMvaOriginal(Number(e.target.value))}
                  className="pmr-input-text"
                />
              </div>

              <div className="pmr-col-3 pmr-field-group">
                <label className="pmr-field-label">MVA Ajustada MT (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={mvaAjustadaMt}
                  onChange={(e) => setMvaAjustadaMt(Number(e.target.value))}
                  className="pmr-input-text font-bold text-blue-700"
                />
              </div>

              <div className="pmr-col-3 pmr-field-group">
                <label className="pmr-field-label">Alíq. Interestadual (%)</label>
                <input
                  type="number"
                  step="0.1"
                  value={aliquotaInterestadual}
                  onChange={(e) => setAliquotaInterestadual(Number(e.target.value))}
                  className="pmr-input-text"
                />
              </div>

              <div className="pmr-col-6 pmr-field-group">
                <label className="pmr-field-label">PIS / COFINS (Regime Geral)</label>
                <div className="grid grid-cols-2 gap-2">
                  <div className="pmr-input-prefix">
                    <span>PIS:</span>
                    <input
                      type="number"
                      step="0.01"
                      value={aliquotaPis}
                      onChange={(e) => setAliquotaPis(Number(e.target.value))}
                      className="pmr-input-text text-xs"
                    />
                  </div>
                  <div className="pmr-input-prefix">
                    <span>COF:</span>
                    <input
                      type="number"
                      step="0.01"
                      value={aliquotaCofins}
                      onChange={(e) => setAliquotaCofins(Number(e.target.value))}
                      className="pmr-input-text text-xs"
                    />
                  </div>
                </div>
              </div>

              <div className="pmr-col-6 pmr-field-group">
                <label className="pmr-field-label">Taxa FETHAB Estimada (R$ / UN)</label>
                <div className="pmr-input-prefix">
                  <span>R$</span>
                  <input
                    type="number"
                    step="0.01"
                    value={taxaFethabMt}
                    onChange={(e) => setTaxaFethabMt(Number(e.target.value))}
                    className="pmr-input-text"
                  />
                </div>
              </div>
            </div>
          )}

          {/* ABA 4: REFORMA TRIBUTÁRIA (RTC - LC 214/2025) */}
          {abaAtiva === "rtc" && (
            <div className="pmr-form-grid">
              <div className="pmr-col-12 p-3.5 bg-emerald-50 border border-emerald-200 rounded-xl flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck size={20} className="text-emerald-600 shrink-0" />
                  <div>
                    <h4 className="text-xs font-bold text-emerald-950 uppercase tracking-wider m-0">
                      Reforma Tributária do Consumo (IVA Dual · CBS União + IBS Estados/Municípios)
                    </h4>
                    <p className="text-[11px] text-emerald-800 m-0 mt-0.5">
                      Repositórios oficiais da Receita Federal do Brasil (MIT) · Portaria Cotec nº 342/2026.
                    </p>
                  </div>
                </div>
                <span className="px-2.5 py-1 bg-emerald-200 text-emerald-900 rounded-lg text-[10px] font-bold shrink-0">
                  LC 214/2025
                </span>
              </div>

              <div className="pmr-col-6 pmr-field-group">
                <label className="pmr-field-label">
                  CST RTC Oficial da Receita Federal <span className="req">*</span>
                </label>
                <select
                  value={cstRtc}
                  onChange={(e) => setCstRtc(e.target.value)}
                  className="pmr-input-select font-semibold"
                >
                  {CSTS_RTC_OFICIAIS.map((c) => (
                    <option key={c.cst} value={c.cst}>
                      CST {c.cst} — {c.descricao}
                    </option>
                  ))}
                </select>
              </div>

              <div className="pmr-col-6 pmr-field-group">
                <label className="pmr-field-label">
                  Código de Classificação Tributária (cClassTrib) <span className="req">*</span>
                </label>
                <input
                  type="text"
                  value={cClassTrib}
                  onChange={(e) => setCClassTrib(e.target.value)}
                  placeholder="01.01.01"
                  className="pmr-input-text font-mono font-bold"
                />
              </div>

              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">CBS Teste 2026 (%)</label>
                <input
                  type="number"
                  step="0.01"
                  value={aliquotaCbsTeste}
                  onChange={(e) => setAliquotaCbsTeste(Number(e.target.value))}
                  className="pmr-input-text font-bold"
                />
                <span className="text-[10px] text-slate-500 mt-1">Alíquota Federal de teste (0,90%)</span>
              </div>

              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">IBS Estadual MT (%)</label>
                <input
                  type="number"
                  step="0.001"
                  value={aliquotaIbsEstadualTeste}
                  onChange={(e) => setAliquotaIbsEstadualTeste(Number(e.target.value))}
                  className="pmr-input-text font-bold"
                />
                <span className="text-[10px] text-slate-500 mt-1">Cota MT teste (0,075%)</span>
              </div>

              <div className="pmr-col-4 pmr-field-group">
                <label className="pmr-field-label">IBS Tangará (%)</label>
                <input
                  type="number"
                  step="0.001"
                  value={aliquotaIbsMunicipalTeste}
                  onChange={(e) => setAliquotaIbsMunicipalTeste(Number(e.target.value))}
                  className="pmr-input-text font-bold"
                />
                <span className="text-[10px] text-slate-500 mt-1">Cota Tangará da Serra (0,025%)</span>
              </div>

              <div className="pmr-col-12">
                <label className={`pmr-checkbox-card ${creditoIbsCbsApropriavel ? "checked" : ""}`}>
                  <input
                    type="checkbox"
                    checked={creditoIbsCbsApropriavel}
                    onChange={(e) => setCreditoIbsCbsApropriavel(e.target.checked)}
                  />
                  <div>
                    <strong className="text-xs text-slate-900 block flex items-center gap-1.5">
                      <span>Apropriação Integral de Crédito (Art. 295 da Lei Complementar nº 214/2025)</span>
                      <span className="px-1.5 py-0.2 rounded text-[10px] font-bold bg-emerald-200 text-emerald-900">
                        100% Compensável
                      </span>
                    </strong>
                    <span className="text-[11px] text-slate-600 block mt-0.5">
                      A Construção Civil e Incorporação Imobiliária possui direito irrevogável ao crédito de 100% de CBS
                      e IBS recolhidos pelo fornecedor na aquisição de insumos físicos e serviços de engenharia.
                    </span>
                  </div>
                </label>
              </div>

              {/* Prévia de Retenção Split Payment */}
              <div className="pmr-col-12 p-4 bg-slate-900 text-white rounded-xl">
                <div className="flex items-center justify-between text-xs text-slate-300 pb-2 border-b border-slate-800">
                  <span className="font-bold uppercase tracking-wider text-[11px]">
                    Simulação de Split Payment Unitário
                  </span>
                  <span>Preço: {reais(precoReais)}</span>
                </div>
                <div className="grid grid-cols-3 gap-4 pt-3 text-center">
                  <div>
                    <span className="text-[10px] text-slate-400 block">CBS (0,9%)</span>
                    <strong className="text-sm text-white">{reais((precoReais * aliquotaCbsTeste) / 100)}</strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block">IBS Subnacional (0,1%)</span>
                    <strong className="text-sm text-white">
                      {reais((precoReais * (aliquotaIbsEstadualTeste + aliquotaIbsMunicipalTeste)) / 100)}
                    </strong>
                  </div>
                  <div>
                    <span className="text-[10px] text-emerald-400 block">Crédito Guimarães (Art. 295)</span>
                    <strong className="text-sm text-emerald-400">
                      {reais(
                        (precoReais * (aliquotaCbsTeste + aliquotaIbsEstadualTeste + aliquotaIbsMunicipalTeste)) / 100,
                      )}
                    </strong>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* ABA 5: FICHA TÉCNICA TIMBRADA */}
          {abaAtiva === "previa" && (
            <div className="pmr-timbrada-doc">
              <div className="pmr-timbrada-header">
                <div>
                  <div className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                    Guimarães Construtora · Departamento Técnico de Engenharia & Suprimentos
                  </div>
                  <h3 className="pmr-timbrada-title mt-1">{descricao || "MATERIAL DE ENGENHARIA"}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="font-mono text-xs font-bold text-[#E0531A]">{codigo}</span>
                    <span className="text-slate-300">·</span>
                    <span className="text-xs text-slate-600">{categoria}</span>
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xl font-extrabold text-slate-900">{reais(precoReais)}</div>
                  <span className="text-[11px] text-slate-500 font-mono">Unidade: {unidade}</span>
                </div>
              </div>

              <div className="pmr-timbrada-grid">
                <div className="pmr-timbrada-item">
                  <span className="lbl">Código SINAPI / CUB</span>
                  <span className="val">{codigoCaixa || "Insumo Próprio"}</span>
                </div>
                <div className="pmr-timbrada-item">
                  <span className="lbl">Fase da Obra</span>
                  <span className="val">{faseObra}</span>
                </div>
                <div className="pmr-timbrada-item">
                  <span className="lbl">Classificação Fiscal NCM</span>
                  <span className="val font-mono">{ncm}</span>
                </div>
                <div className="pmr-timbrada-item">
                  <span className="lbl">Código CEST (MT)</span>
                  <span className="val font-mono">{cest}</span>
                </div>
                <div className="pmr-timbrada-item">
                  <span className="lbl">ICMS-ST SEFAZ-MT</span>
                  <span className="val">
                    {sujeitoIcmsSt ? `Sim (MVA Ajustada ${mvaAjustadaMt}%)` : "Não Sujeito a ST"}
                  </span>
                </div>
                <div className="pmr-timbrada-item">
                  <span className="lbl">FETHAB MT</span>
                  <span className="val">{fethabAplicavel ? `Aplicável (R$ ${taxaFethabMt}/un)` : "Isento"}</span>
                </div>
                <div className="pmr-timbrada-item">
                  <span className="lbl">CST Reforma Tributária</span>
                  <span className="val">CST {cstRtc} (Regime Construção Civil)</span>
                </div>
                <div className="pmr-timbrada-item">
                  <span className="lbl">Crédito Art. 295 LC 214/2025</span>
                  <span className="val text-emerald-700">100% Apropriável Financeiramente</span>
                </div>
                <div className="pmr-timbrada-item">
                  <span className="lbl">Marca Sugerida</span>
                  <span className="val text-blue-800">
                    {marcaSugerida || marcasHomologadas[0] || "Padrão Construtora"}
                  </span>
                </div>
                <div className="pmr-timbrada-item">
                  <span className="lbl">Lead Time de Entrega</span>
                  <span className="val">{leadTimeDias} dias úteis</span>
                </div>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                <span className="font-bold text-slate-500 uppercase text-[10px] block">
                  Marcas Homologadas pela Engenharia
                </span>
                <p className="text-slate-800 font-medium m-0">
                  {marcasHomologadas.length > 0 ? marcasHomologadas.join(" · ") : "Padrão Guimarães Construtora"}
                </p>
              </div>

              <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg text-xs space-y-1">
                <span className="font-bold text-slate-500 uppercase text-[10px] block">
                  Especificação Técnica e Procedimentos de Canteiro
                </span>
                <p className="text-slate-700 leading-relaxed m-0">
                  {especificacaoTecnica ||
                    "Material homologado pela diretoria técnica da Guimarães Construtora em estrita observância às normas ABNT NBR aplicáveis."}
                </p>
              </div>
            </div>
          )}
        </form>

        {/* Rodapé Executivo de Ações */}
        <div className="pmr-modal-footer">
          <div>
            {materialEdicao && onExcluir && !modoDuplicacao && (
              <button
                type="button"
                onClick={() => {
                  if (confirm(`Tem certeza que deseja excluir o material "${descricao}" do catálogo?`)) {
                    onExcluir(materialEdicao.id);
                  }
                }}
                className="pmr-btn-danger-subtle"
              >
                <Trash2 size={14} /> Excluir Material
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button type="button" onClick={onFechar} className="pmr-btn-secundario">
              Cancelar
            </button>

            <button type="button" onClick={submeter} className="pmr-btn-primario">
              <Check size={14} />
              <span>Salvar Material & Regras Fiscais</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
