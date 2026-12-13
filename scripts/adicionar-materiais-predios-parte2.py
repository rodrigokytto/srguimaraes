#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Expansão massiva - Parte 2:
Construção Vertical, Drywall Acústico NBR 15575, Gás Canalizado Predial,
Aquecimento Solar Central, Telecomunicações GPON/FTTH e Lazer Predial.
"""

import json
import csv

BASE_JSON = "/home/ubuntu/srguimaraes/packages/mod-construtora/dados/catalogo-materiais-mt.json"
BASE_CSV = "/home/ubuntu/srguimaraes/packages/mod-construtora/dados/catalogo-materiais-mt.csv"
PUBLIC_JSON = "/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/dados/catalogo-materiais-mt.json"
PUBLIC_CSV = "/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/dados/catalogo-materiais-mt.csv"

with open(BASE_JSON, "r", encoding="utf-8") as f:
    itens_atuais = json.load(f)

ids_existentes = {it["id"] for it in itens_atuais}

novos = [
    # -------------------------------------------------------------
    # DRYWALL & DESEMPENHO ACÚSTICO PREDIAL (NBR 15575)
    # -------------------------------------------------------------
    {
        "id": "PRED-DRY-001",
        "codigo": "PRED-CHAPA-DRYWALL-ST-125",
        "codigoCaixa": "97001",
        "tipo": "material",
        "categoria": "Fechamentos e Divisórias",
        "descricao": "CHAPA DE GESSO ACARTONADO DRYWALL STANDARD (ST) 12.5MM 1.20X2.40M PARA DIVISORIAS INTERNAS",
        "unidade": "M2",
        "especificacaoTecnica": "Placa de drywall borda rebaixada para fechamentos internos de apartamentos de edifícios NBR 14715",
        "ncm": "6809.11.00",
        "cest": "10.038.00",
        "aliquotaIcmsMt": 17,
        "sujeitoIcmsSt": True,
        "fethabAplicavel": False,
        "precoReferenciaCentavos": 2850,
        "precoNaoDesoneradoCentavos": 2850,
        "politicaMarca": "marcas_homologadas",
        "marcaSugerida": "Placo / Knauf / Gyproc",
        "marcasHomologadas": ["Placo Saint-Gobain", "Knauf", "Gyproc"],
        "origemRegistro": "GUIMARAES_PREDIOS_MT",
        "mesReferencia": "12/2026",
        "uf": "MT",
        "cfopPadrao": "1.405",
        "origem": 0,
        "tipoSped": "00",
        "cstPis": "01",
        "aliquotaPis": 1.65,
        "cstCofins": "01",
        "aliquotaCofins": 7.6,
        "ufReferencia": "MT"
    },
    {
        "id": "PRED-DRY-002",
        "codigo": "PRED-CHAPA-DRYWALL-RU-125",
        "codigoCaixa": "97002",
        "tipo": "material",
        "categoria": "Fechamentos e Divisórias",
        "descricao": "CHAPA DE GESSO ACARTONADO DRYWALL RESISTENTE A UMIDADE (RU - VERDE) 12.5MM 1.20X2.40M",
        "unidade": "M2",
        "especificacaoTecnica": "Chapa com silicone hidrofugante no núcleo para cozinhas, banheiros e áreas de serviço de prédios NBR 14715",
        "ncm": "6809.11.00",
        "cest": "10.038.00",
        "aliquotaIcmsMt": 17,
        "sujeitoIcmsSt": True,
        "fethabAplicavel": False,
        "precoReferenciaCentavos": 4250,
        "precoNaoDesoneradoCentavos": 4250,
        "politicaMarca": "marcas_homologadas",
        "marcaSugerida": "Placo / Knauf / Gyproc",
        "marcasHomologadas": ["Placo Saint-Gobain", "Knauf", "Gyproc"],
        "origemRegistro": "GUIMARAES_PREDIOS_MT",
        "mesReferencia": "12/2026",
        "uf": "MT",
        "cfopPadrao": "1.405",
        "origem": 0,
        "tipoSped": "00",
        "cstPis": "01",
        "aliquotaPis": 1.65,
        "cstCofins": "01",
        "aliquotaCofins": 7.6,
        "ufReferencia": "MT"
    },
    {
        "id": "PRED-DRY-003",
        "codigo": "PRED-CHAPA-DRYWALL-RF-150",
        "codigoCaixa": "97003",
        "tipo": "material",
        "categoria": "Fechamentos e Divisórias",
        "descricao": "CHAPA DE GESSO ACARTONADO RESISTENTE AO FOGO (RF - ROSA) 15MM 1.20X2.40M PARA SHAFTS E ROTAS DE FUGA",
        "unidade": "M2",
        "especificacaoTecnica": "Placa com fibra de vidro e vermiculita resistente ao fogo para proteção passiva de shafts de prumadas prediais e antecâmaras NBR 14715",
        "ncm": "6809.11.00",
        "cest": "10.038.00",
        "aliquotaIcmsMt": 17,
        "sujeitoIcmsSt": True,
        "fethabAplicavel": False,
        "precoReferenciaCentavos": 4980,
        "precoNaoDesoneradoCentavos": 4980,
        "politicaMarca": "marcas_homologadas",
        "marcaSugerida": "Placo / Knauf / Gyproc",
        "marcasHomologadas": ["Placo Saint-Gobain", "Knauf", "Gyproc"],
        "origemRegistro": "GUIMARAES_PREDIOS_MT",
        "mesReferencia": "12/2026",
        "uf": "MT",
        "cfopPadrao": "1.405",
        "origem": 0,
        "tipoSped": "00",
        "cstPis": "01",
        "aliquotaPis": 1.65,
        "cstCofins": "01",
        "aliquotaCofins": 7.6,
        "ufReferencia": "MT"
    },
    {
        "id": "PRED-DRY-004",
        "codigo": "PRED-LA-ROCHA-ACUSTICA-50MM",
        "codigoCaixa": "97005",
        "tipo": "material",
        "categoria": "Fechamentos e Divisórias",
        "descricao": "PAINEL DE LA DE ROCHA BASALTICA PARA ISOLAMENTO ACUSTICO PREDIAL 50MM DENSIDADE 32 KG/M3",
        "unidade": "M2",
        "especificacaoTecnica": "Isolamento termoacústico incombustível para preenchimento de paredes duplas entre apartamentos (RW > 55 dB) atendendo à norma NBR 15575 nível superior",
        "ncm": "6806.10.00",
        "cest": "",
        "aliquotaIcmsMt": 17,
        "sujeitoIcmsSt": False,
        "fethabAplicavel": False,
        "precoReferenciaCentavos": 3400,
        "precoNaoDesoneradoCentavos": 3400,
        "politicaMarca": "marcas_homologadas",
        "marcaSugerida": "Rockwool / Isover / Thermax",
        "marcasHomologadas": ["Rockwool", "Isover Saint-Gobain", "Thermax"],
        "origemRegistro": "GUIMARAES_PREDIOS_MT",
        "mesReferencia": "12/2026",
        "uf": "MT",
        "cfopPadrao": "1.102",
        "origem": 0,
        "tipoSped": "00",
        "cstPis": "01",
        "aliquotaPis": 1.65,
        "cstCofins": "01",
        "aliquotaCofins": 7.6,
        "ufReferencia": "MT"
    },
    {
        "id": "PRED-DRY-005",
        "codigo": "PRED-BANDA-ACUSTICA-70MM",
        "codigoCaixa": "97010",
        "tipo": "material",
        "categoria": "Fechamentos e Divisórias",
        "descricao": "BANDA ACUSTICA AUTOADESIVA EM ESPUMA ELASTOMERICA 70MM ROLO 30M PARA PERIMETRO DE DRYWALL",
        "unidade": "ROLO",
        "especificacaoTecnica": "Fita de vedação perimetral para isolamento contra vibrações estruturais e ruído de impacto em guias de piso e teto NBR 15758",
        "ncm": "3919.10.90",
        "cest": "",
        "aliquotaIcmsMt": 17,
        "sujeitoIcmsSt": False,
        "fethabAplicavel": False,
        "precoReferenciaCentavos": 8900,
        "precoNaoDesoneradoCentavos": 8900,
        "politicaMarca": "marcas_homologadas",
        "marcaSugerida": "Placo / Knauf / 3M / Armacell",
        "marcasHomologadas": ["Placo", "Knauf", "3M", "Armacell"],
        "origemRegistro": "GUIMARAES_PREDIOS_MT",
        "mesReferencia": "12/2026",
        "uf": "MT",
        "cfopPadrao": "1.102",
        "origem": 0,
        "tipoSped": "00",
        "cstPis": "01",
        "aliquotaPis": 1.65,
        "cstCofins": "01",
        "aliquotaCofins": 7.6,
        "ufReferencia": "MT"
    },

    # -------------------------------------------------------------
    # INSTALAÇÕES DE GÁS CANALIZADO PREDIAL (PEX E COBRE)
    # -------------------------------------------------------------
    {
        "id": "PRED-GAS-001",
        "codigo": "PRED-TUBO-PEX-GAS-20MM",
        "codigoCaixa": "97101",
        "tipo": "material",
        "categoria": "Tubos e Conexões",
        "descricao": "TUBO MULTICAMADAS PEX-AL-PEX PARA GAS CANALIZADO PREDIAL AMARELO DN 20MM (BOBINA 100M)",
        "unidade": "M",
        "especificacaoTecnica": "Tubo composto de polietileno reticulado e alma de alumínio soldada a laser para condução de gás GLP/GN em apartamentos NBR 15953",
        "ncm": "3917.39.00",
        "cest": "10.015.00",
        "aliquotaIcmsMt": 17,
        "sujeitoIcmsSt": True,
        "fethabAplicavel": False,
        "precoReferenciaCentavos": 1890,
        "precoNaoDesoneradoCentavos": 1890,
        "politicaMarca": "marcas_homologadas",
        "marcaSugerida": "Tigre / Emmeti / Maygas / Astra",
        "marcasHomologadas": ["Tigre", "Emmeti", "Maygas", "Astra"],
        "origemRegistro": "GUIMARAES_PREDIOS_MT",
        "mesReferencia": "12/2026",
        "uf": "MT",
        "cfopPadrao": "1.405",
        "origem": 0,
        "tipoSped": "00",
        "cstPis": "01",
        "aliquotaPis": 1.65,
        "cstCofins": "01",
        "aliquotaCofins": 7.6,
        "ufReferencia": "MT"
    },
    {
        "id": "PRED-GAS-002",
        "codigo": "PRED-CENTRAL-GLP-P190",
        "codigoCaixa": "97105",
        "tipo": "servico",
        "categoria": "Serviços de Engenharia",
        "descricao": "INSTALACAO DE CENTRAL DE GAS GLP PREDIAL COM BATERIA DE CILINDROS P-190, COLETOR DUPLO E REGULADOR 1O ESTAGIO",
        "unidade": "CJ",
        "especificacaoTecnica": "Montagem de central de GLP externa com tubulação em aço carbono schedule 80, manômetros, válvulas de alívio e segurança e teste de estanqueidade pneumática NBR 13523",
        "ncm": "9900.00.00",
        "cest": "",
        "aliquotaIcmsMt": 0,
        "sujeitoIcmsSt": False,
        "fethabAplicavel": False,
        "precoReferenciaCentavos": 1850000,
        "precoNaoDesoneradoCentavos": 1850000,
        "politicaMarca": "sem_marca",
        "marcaSugerida": "Ultragaz / Copagaz / Liquigás",
        "marcasHomologadas": ["Ultragaz", "Copagaz", "Supergasbras", "Nacional Gás"],
        "codigoServicoLc116": "07.02",
        "aliquotaIssqnTangara": 3.0,
        "retencaoInss": 11.0,
        "cnaeFiscal": "4322-3/01",
        "origemRegistro": "GUIMARAES_PREDIOS_MT",
        "mesReferencia": "12/2026",
        "uf": "MT",
        "cfopPadrao": "1.933",
        "origem": 0,
        "tipoSped": "09",
        "cstPis": "01",
        "aliquotaPis": 1.65,
        "cstCofins": "01",
        "aliquotaCofins": 7.6,
        "ufReferencia": "MT"
    },

    # -------------------------------------------------------------
    # AQUECIMENTO SOLAR CENTRAL & BOILERS PREDIAIS
    # -------------------------------------------------------------
    {
        "id": "PRED-SOL-001",
        "codigo": "PRED-BOILER-INOX-3000L",
        "codigoCaixa": "97201",
        "tipo": "material",
        "categoria": "Tubos e Conexões",
        "descricao": "RESERVATORIO TERMICO BOILER VERTICAL EM ACO INOX 316L 3.000 LITROS COM ALTA PRESSAO PARA EDIFICIOS",
        "unidade": "UN",
        "especificacaoTecnica": "Boiler industrial para aquecimento central de água com isolamento em poliuretano injetado 50mm, suporte a pressão de trabalho de 40 mca e sistema de apoio com resistências elétricas blindadas NBR 15569",
        "ncm": "8419.19.10",
        "cest": "",
        "aliquotaIcmsMt": 17,
        "sujeitoIcmsSt": False,
        "fethabAplicavel": False,
        "precoReferenciaCentavos": 3250000,
        "precoNaoDesoneradoCentavos": 3250000,
        "politicaMarca": "marcas_homologadas",
        "marcaSugerida": "Soletrol / Heliotek / Komeco / Transsen",
        "marcasHomologadas": ["Heliotek", "Soletrol", "Komeco", "Transsen", "Bosch"],
        "origemRegistro": "GUIMARAES_PREDIOS_MT",
        "mesReferencia": "12/2026",
        "uf": "MT",
        "cfopPadrao": "1.102",
        "origem": 0,
        "tipoSped": "00",
        "cstPis": "01",
        "aliquotaPis": 1.65,
        "cstCofins": "01",
        "aliquotaCofins": 7.6,
        "ufReferencia": "MT"
    },
    {
        "id": "PRED-SOL-002",
        "codigo": "PRED-COLETOR-SOLAR-VACUO",
        "codigoCaixa": "97205",
        "tipo": "material",
        "categoria": "Tubos e Conexões",
        "descricao": "COLETOR SOLAR TERMICO PREDIAL DE ALTA EFICIENCIA COM TUBOS A VACUO HEAT PIPE (20 TUBOS)",
        "unidade": "UN",
        "especificacaoTecnica": "Placa coletora solar com tecnologia de tubos a vácuo borosilicato com absorvedor de cobre, rendimento térmico superior a 80% mesmo com baixa insolação NBR 15569",
        "ncm": "8419.19.10",
        "cest": "",
        "aliquotaIcmsMt": 17,
        "sujeitoIcmsSt": False,
        "fethabAplicavel": False,
        "precoReferenciaCentavos": 485000,
        "precoNaoDesoneradoCentavos": 485000,
        "politicaMarca": "marcas_homologadas",
        "marcaSugerida": "Heliotek / Komeco / Unisol",
        "marcasHomologadas": ["Heliotek", "Komeco", "Unisol", "Solis"],
        "origemRegistro": "GUIMARAES_PREDIOS_MT",
        "mesReferencia": "12/2026",
        "uf": "MT",
        "cfopPadrao": "1.102",
        "origem": 0,
        "tipoSped": "00",
        "cstPis": "01",
        "aliquotaPis": 1.65,
        "cstCofins": "01",
        "aliquotaCofins": 7.6,
        "ufReferencia": "MT"
    },

    # -------------------------------------------------------------
    # TELECOMUNICAÇÕES, CABEAMENTO E FIBRA ÓPTICA PREDIAL (FTTH)
    # -------------------------------------------------------------
    {
        "id": "PRED-TEL-001",
        "codigo": "PRED-CABO-FIBRA-OPTICA-24FO",
        "codigoCaixa": "97301",
        "tipo": "material",
        "categoria": "Elétrica e Iluminação",
        "descricao": "CABO DE FIBRA OPTICA TIGHT BUFFER MONOMODO 24 FIBRAS G.657A LSZH PARA PRUMADA VERTICAL PREDIAL",
        "unidade": "M",
        "especificacaoTecnica": "Cabo óptico com capa retardante a chama e livre de halogênios para distribuição vertical de internet ultra-veloz em edifícios residenciais conforme NBR 14565",
        "ncm": "8544.70.10",
        "cest": "",
        "aliquotaIcmsMt": 17,
        "sujeitoIcmsSt": False,
        "fethabAplicavel": False,
        "precoReferenciaCentavos": 1420,
        "precoNaoDesoneradoCentavos": 1420,
        "politicaMarca": "marcas_homologadas",
        "marcaSugerida": "Furukawa / Prysmian / Nexans",
        "marcasHomologadas": ["Furukawa Electric", "Prysmian", "Nexans", "CommScope"],
        "origemRegistro": "GUIMARAES_PREDIOS_MT",
        "mesReferencia": "12/2026",
        "uf": "MT",
        "cfopPadrao": "1.102",
        "origem": 0,
        "tipoSped": "00",
        "cstPis": "01",
        "aliquotaPis": 1.65,
        "cstCofins": "01",
        "aliquotaCofins": 7.6,
        "ufReferencia": "MT"
    },
    {
        "id": "PRED-TEL-002",
        "codigo": "PRED-RACK-TELECOM-44U",
        "codigoCaixa": "97305",
        "tipo": "material",
        "categoria": "Elétrica e Iluminação",
        "descricao": "RACK PADRAO 19 POLEGADAS FECHADO 44U X 1000MM COM PORTA DE VIDRO E VENTILACAO FORCADA",
        "unidade": "UN",
        "especificacaoTecnica": "Gabinete metálico estruturado para data center e sala técnica de telecomunicações do edifício, com guias verticais de cabos e réguas de tomadas industriais",
        "ncm": "9403.20.90",
        "cest": "",
        "aliquotaIcmsMt": 17,
        "sujeitoIcmsSt": False,
        "fethabAplicavel": False,
        "precoReferenciaCentavos": 590000,
        "precoNaoDesoneradoCentavos": 590000,
        "politicaMarca": "marcas_homologadas",
        "marcaSugerida": "Furukawa / Rittal / Max Eletron / GP Racks",
        "marcasHomologadas": ["Furukawa", "Rittal", "Max Eletron", "GP Racks"],
        "origemRegistro": "GUIMARAES_PREDIOS_MT",
        "mesReferencia": "12/2026",
        "uf": "MT",
        "cfopPadrao": "1.102",
        "origem": 0,
        "tipoSped": "00",
        "cstPis": "01",
        "aliquotaPis": 1.65,
        "cstCofins": "01",
        "aliquotaCofins": 7.6,
        "ufReferencia": "MT"
    },

    # -------------------------------------------------------------
    # LAZER PREDIAL E EQUIPAMENTOS DE CONDOMÍNIO VERTICAL
    # -------------------------------------------------------------
    {
        "id": "PRED-LAZ-001",
        "codigo": "PRED-ACADEMIA-ESTEIRA-PROF",
        "codigoCaixa": "97401",
        "tipo": "material",
        "categoria": "Transporte Vertical e Acessibilidade",
        "descricao": "ESTEIRA ERGOMETRICA PROFISSIONAL MOTOR AC 3.0 HP COM MONITOR TOUCHSCREEN PARA FITNESS PREDIAL",
        "unidade": "UN",
        "especificacaoTecnica": "Equipamento profissional para sala de fitness de condomínio vertical com deck flutuante anti-impacto, velocidade até 20 km/h e inclinação eletrônica até 15%",
        "ncm": "9506.91.00",
        "cest": "",
        "aliquotaIcmsMt": 17,
        "sujeitoIcmsSt": False,
        "fethabAplicavel": False,
        "precoReferenciaCentavos": 1850000,
        "precoNaoDesoneradoCentavos": 1850000,
        "politicaMarca": "marcas_homologadas",
        "marcaSugerida": "Movement / Technogym / Life Fitness",
        "marcasHomologadas": ["Movement", "Technogym", "Life Fitness", "Matrix"],
        "origemRegistro": "GUIMARAES_PREDIOS_MT",
        "mesReferencia": "12/2026",
        "uf": "MT",
        "cfopPadrao": "1.102",
        "origem": 0,
        "tipoSped": "00",
        "cstPis": "01",
        "aliquotaPis": 1.65,
        "cstCofins": "01",
        "aliquotaCofins": 7.6,
        "ufReferencia": "MT"
    },
    {
        "id": "PRED-LAZ-002",
        "codigo": "PRED-GERADOR-OZONIO-PISCINA",
        "codigoCaixa": "97405",
        "tipo": "material",
        "categoria": "Tubos e Conexões",
        "descricao": "GERADOR DE OZONIO AUTOMATICO PARA TRATAMENTO DE AGUA DE PISCINA DE CONDOMINIO VERTICAL ATE 150 M3",
        "unidade": "UN",
        "especificacaoTecnica": "Sistema de desinfecção natural e eliminação de cloraminas por ozônio por descarga de corona para piscina aquecida de rooftop e térreo NBR 10818",
        "ncm": "8421.39.90",
        "cest": "",
        "aliquotaIcmsMt": 17,
        "sujeitoIcmsSt": False,
        "fethabAplicavel": False,
        "precoReferenciaCentavos": 780000,
        "precoNaoDesoneradoCentavos": 780000,
        "politicaMarca": "marcas_homologadas",
        "marcaSugerida": "Panozon / Q1 Ambiental / Nautilus",
        "marcasHomologadas": ["Panozon", "Q1 Ambiental", "Nautilus"],
        "origemRegistro": "GUIMARAES_PREDIOS_MT",
        "mesReferencia": "12/2026",
        "uf": "MT",
        "cfopPadrao": "1.102",
        "origem": 0,
        "tipoSped": "00",
        "cstPis": "01",
        "aliquotaPis": 1.65,
        "cstCofins": "01",
        "aliquotaCofins": 7.6,
        "ufReferencia": "MT"
    },
    {
        "id": "PRED-LAZ-003",
        "codigo": "PRED-PORTAO-GARAGEM-RAPIDO",
        "codigoCaixa": "97410",
        "tipo": "material",
        "categoria": "Fechamentos e Divisórias",
        "descricao": "MOTOR INDUSTRIAL TRIFASICO ULTRA-RAPIDO COM INVERSOR PARA PORTAO BASCULANTE DE EDIFICIO (ABERTURA 3.5S)",
        "unidade": "CJ",
        "especificacaoTecnica": "Automatizador de alta frequência para garagens com fluxo contínuo de até 150 manobras/hora, embreagem eletrônica e desaceleração suave",
        "ncm": "8479.89.99",
        "cest": "",
        "aliquotaIcmsMt": 17,
        "sujeitoIcmsSt": False,
        "fethabAplicavel": False,
        "precoReferenciaCentavos": 490000,
        "precoNaoDesoneradoCentavos": 490000,
        "politicaMarca": "marcas_homologadas",
        "marcaSugerida": "PPA / Garen / Peccinin / Rossi",
        "marcasHomologadas": ["PPA", "Garen", "Peccinin", "Rossi"],
        "origemRegistro": "GUIMARAES_PREDIOS_MT",
        "mesReferencia": "12/2026",
        "uf": "MT",
        "cfopPadrao": "1.102",
        "origem": 0,
        "tipoSped": "00",
        "cstPis": "01",
        "aliquotaPis": 1.65,
        "cstCofins": "01",
        "aliquotaCofins": 7.6,
        "ufReferencia": "MT"
    }
]

itens_para_adicionar = [it for it in novos if it["id"] not in ids_existentes]
print(f"Novos itens da parte 2 a serem inseridos: {len(itens_para_adicionar)}")

itens_consolidados = itens_atuais + itens_para_adicionar
print(f"Total consolidado final: {len(itens_consolidados)}")

with open(BASE_JSON, "w", encoding="utf-8") as f:
    json.dump(itens_consolidados, f, ensure_ascii=False, indent=2)

with open(PUBLIC_JSON, "w", encoding="utf-8") as f:
    json.dump(itens_consolidados, f, ensure_ascii=False, indent=2)

cabecalho_csv = [
    "id", "codigo", "codigoCaixa", "tipo", "categoria", "descricao", "unidade",
    "especificacaoTecnica", "ncm", "cest", "aliquotaIcmsMt", "sujeitoIcmsSt",
    "fethabAplicavel", "precoReferenciaCentavos", "precoNaoDesoneradoCentavos",
    "politicaMarca", "marcaSugerida", "marcasHomologadas", "codigoServicoLc116",
    "aliquotaIssqnTangara", "retencaoInss", "cnaeFiscal", "origemRegistro",
    "mesReferencia", "uf", "cfopPadrao", "origem", "tipoSped", "cstPis",
    "aliquotaPis", "cstCofins", "aliquotaCofins", "ufReferencia"
]

def converter_para_csv(itens, destino):
    with open(destino, "w", encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=cabecalho_csv, delimiter=";")
        writer.writeheader()
        for it in itens:
            linha = {}
            for col in cabecalho_csv:
                val = it.get(col, "")
                if isinstance(val, list):
                    linha[col] = "; ".join(str(v) for v in val)
                elif isinstance(val, bool):
                    linha[col] = "SIM" if val else "NAO"
                else:
                    linha[col] = str(val) if val is not None else ""
            writer.writerow(linha)

converter_para_csv(itens_consolidados, BASE_CSV)
converter_para_csv(itens_consolidados, PUBLIC_CSV)

print("Parte 2 gravada com sucesso nos arquivos JSON e CSV!")
