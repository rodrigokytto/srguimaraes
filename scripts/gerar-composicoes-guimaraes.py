import json
import os

COMPOSICOES = [
    # 1. SERVIÇOS PRELIMINARES
    {
        "codigo": "CPU-GUI-001",
        "sinapiReferencia": "98458",
        "etapaId": "preliminares",
        "etapaNome": "Serviços Preliminares & Locação",
        "titulo": "Locação convencional de obra com gabarito de tábuas corridas",
        "unidade": "m",
        "normaAbnt": "NBR 12721 / NBR 6122",
        "descricaoTecnica": "Locação de obra pontilhada com pontaletes de madeira 7,5x7,5 cm, tábuas de pinho/eucalipto 2,5x15 cm, arame recozido nº 18 e pregos, com alinhamento a laser.",
        "insumos": [
            {"codigo": "00004491", "descricao": "Pontalete de madeira 7.5 x 7.5 cm (bruto)", "tipo": "material", "unidade": "m", "coeficiente": 0.45, "precoUnitario": 12.80},
            {"codigo": "00005068", "descricao": "Tábua de madeira 2.5 x 15 cm (3a qualidade)", "tipo": "material", "unidade": "m", "coeficiente": 1.15, "precoUnitario": 14.50},
            {"codigo": "00005075", "descricao": "Prego de aço polido com cabeça 17 x 27", "tipo": "material", "unidade": "kg", "coeficiente": 0.05, "precoUnitario": 21.00},
            {"codigo": "00000370", "descricao": "Arame recozido 18 BWG 1.25 mm", "tipo": "material", "unidade": "kg", "coeficiente": 0.02, "precoUnitario": 26.50},
            {"codigo": "00088262", "descricao": "Carpinteiro de formas com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.25, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Servente com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.25, "precoUnitario": 21.80}
        ]
    },
    {
        "codigo": "CPU-GUI-002",
        "sinapiReferencia": "98459",
        "etapaId": "preliminares",
        "etapaNome": "Serviços Preliminares & Locação",
        "titulo": "Tapume de canteiro de obras com chapa de compensado resinado 10 mm",
        "unidade": "m²",
        "normaAbnt": "NR 18 / NBR 12284",
        "descricaoTecnica": "Fechamento perimetral com compensado resinado h=2.20 m, montantes de madeira 7.5x7.5 cm a cada 2 m, pintura com selador protetor terracota Guimarães.",
        "insumos": [
            {"codigo": "00001353", "descricao": "Chapa de madeira compensada resinada 10 mm 2.20 x 1.10 m", "tipo": "material", "unidade": "m²", "coeficiente": 1.05, "precoUnitario": 38.90},
            {"codigo": "00004491", "descricao": "Pontalete de madeira 7.5 x 7.5 cm", "tipo": "material", "unidade": "m", "coeficiente": 1.20, "precoUnitario": 12.80},
            {"codigo": "00005075", "descricao": "Prego polido com cabeça 18 x 30", "tipo": "material", "unidade": "kg", "coeficiente": 0.12, "precoUnitario": 21.00},
            {"codigo": "00088262", "descricao": "Carpinteiro com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.35, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Servente com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.35, "precoUnitario": 21.80}
        ]
    },

    # 2. FUNDAÇÕES & CONTENÇÕES
    {
        "codigo": "CPU-GUI-003",
        "sinapiReferencia": "96527",
        "etapaId": "fundacoes",
        "etapaNome": "Fundações & Contenções",
        "titulo": "Estaca broca em concreto armado diâmetro 25 cm com perfuração mecânica",
        "unidade": "m",
        "normaAbnt": "NBR 6122 (Projeto e Execução de Fundações)",
        "descricaoTecnica": "Perfuração mecanizada com trado rotativo, armadura longitudinal 4 barras 10.0 mm e estribos 5.0 mm a cada 15 cm, concreto FCK 25 MPa adensado.",
        "insumos": [
            {"codigo": "00011145", "descricao": "Concreto usinado bombeável FCK 25 MPa brita 1 slump 12+/-2", "tipo": "material", "unidade": "m³", "coeficiente": 0.055, "precoUnitario": 475.00},
            {"codigo": "00000032", "descricao": "Aço CA-50 corte e dobra diâmetros diversos", "tipo": "material", "unidade": "kg", "coeficiente": 4.20, "precoUnitario": 11.20},
            {"codigo": "00000370", "descricao": "Arame recozido 18 BWG", "tipo": "material", "unidade": "kg", "coeficiente": 0.08, "precoUnitario": 26.50},
            {"codigo": "00088245", "descricao": "Armador com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.30, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Servente com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.50, "precoUnitario": 21.80},
            {"codigo": "00090001", "descricao": "Perfuratriz sobre caminhão (hora produtiva)", "tipo": "equipamento", "unidade": "h", "coeficiente": 0.08, "precoUnitario": 180.00}
        ]
    },
    {
        "codigo": "CPU-GUI-004",
        "sinapiReferencia": "96544",
        "etapaId": "fundacoes",
        "etapaNome": "Fundações & Contenções",
        "titulo": "Viga baldrame em concreto armado 20x30 cm com impermeabilização asfáltica",
        "unidade": "m",
        "normaAbnt": "NBR 6118 / NBR 9575",
        "descricaoTecnica": "Armadura positiva e negativa em aço CA-50, estribos CA-60, forma de compensado resinado 12 mm, concreto FCK 30 MPa e 2 demãos de emulsão asfáltica.",
        "insumos": [
            {"codigo": "00011146", "descricao": "Concreto usinado FCK 30 MPa brita 1", "tipo": "material", "unidade": "m³", "coeficiente": 0.063, "precoUnitario": 510.00},
            {"codigo": "00000032", "descricao": "Aço CA-50 corte e dobra", "tipo": "material", "unidade": "kg", "coeficiente": 6.50, "precoUnitario": 11.20},
            {"codigo": "00001353", "descricao": "Chapa compensado resinado 12 mm p/ formas (reaproveitamento 3x)", "tipo": "material", "unidade": "m²", "coeficiente": 0.30, "precoUnitario": 44.00},
            {"codigo": "00000624", "descricao": "Tinta asfáltica impermeabilizante para baldrame", "tipo": "material", "unidade": "l", "coeficiente": 0.60, "precoUnitario": 22.50},
            {"codigo": "00088262", "descricao": "Carpinteiro com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.45, "precoUnitario": 28.50},
            {"codigo": "00088245", "descricao": "Armador com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.45, "precoUnitario": 28.50},
            {"codigo": "00088309", "descricao": "Pedreiro com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.40, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Servente com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.70, "precoUnitario": 21.80}
        ]
    },

    # 3. ESTRUTURA
    {
        "codigo": "CPU-GUI-005",
        "sinapiReferencia": "103670",
        "etapaId": "estrutura",
        "etapaNome": "Estrutura de Concreto Armado",
        "titulo": "Concreto estrutural FCK 30 MPa usinado bombeado para pilares e vigas",
        "unidade": "m³",
        "normaAbnt": "NBR 6118 / NBR 12655",
        "descricaoTecnica": "Lançamento e adensamento com vibrador de imersão de agulha 35 mm, concreto usinado bombeável FCK 30 MPa com controle tecnológico de corpos de prova (7, 14 e 28 dias).",
        "insumos": [
            {"codigo": "00011146", "descricao": "Concreto usinado bombeável FCK 30 MPa brita 1", "tipo": "material", "unidade": "m³", "coeficiente": 1.03, "precoUnitario": 510.00},
            {"codigo": "00090587", "descricao": "Bomba de concreto sobre caminhão (hora produtiva)", "tipo": "equipamento", "unidade": "h", "coeficiente": 0.35, "precoUnitario": 195.00},
            {"codigo": "00090588", "descricao": "Vibrador de imersão portátil c/ mangote (locação hora)", "tipo": "equipamento", "unidade": "h", "coeficiente": 0.60, "precoUnitario": 25.00},
            {"codigo": "00088309", "descricao": "Pedreiro de estrutura com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 1.80, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Servente com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 3.20, "precoUnitario": 21.80}
        ]
    },
    {
        "codigo": "CPU-GUI-006",
        "sinapiReferencia": "92778",
        "etapaId": "estrutura",
        "etapaNome": "Estrutura de Concreto Armado",
        "titulo": "Armação de pilar, viga e laje em aço CA-50 diâmetro 8.0 a 16.0 mm cortado e dobrado",
        "unidade": "kg",
        "normaAbnt": "NBR 7480 / NBR 6118",
        "descricaoTecnica": "Corte, dobra, montagem no canteiro, posicionamento com espaçadores plásticos tipo cadeirinha (cobridor 30 mm) e amarrado com arame recozido 18.",
        "insumos": [
            {"codigo": "00000032", "descricao": "Aço CA-50 barra reta 12 m diâmetros médios", "tipo": "material", "unidade": "kg", "coeficiente": 1.05, "precoUnitario": 10.80},
            {"codigo": "00000370", "descricao": "Arame recozido 18 BWG", "tipo": "material", "unidade": "kg", "coeficiente": 0.025, "precoUnitario": 26.50},
            {"codigo": "00039017", "descricao": "Espaçador plástico tipo cadeirinha cobrimento 30 mm", "tipo": "material", "unidade": "un", "coeficiente": 2.00, "precoUnitario": 0.45},
            {"codigo": "00088245", "descricao": "Armador com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.08, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Ajudante / Servente com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.08, "precoUnitario": 21.80}
        ]
    },
    {
        "codigo": "CPU-GUI-007",
        "sinapiReferencia": "101964",
        "etapaId": "estrutura",
        "etapaNome": "Estrutura de Concreto Armado",
        "titulo": "Laje pré-moldada treliçada unidirecional com lajotas cerâmicas LT-12 e capa de 4 cm",
        "unidade": "m²",
        "normaAbnt": "NBR 14859 / NBR 6118",
        "descricaoTecnica": "Trilhos treliçados h=8 cm, lajotas cerâmicas de enchimento 7x20x30 cm, escoramento metálico regulável, malha soldada Q-92 anti-fissuração e concreto FCK 25 MPa.",
        "insumos": [
            {"codigo": "00003736", "descricao": "Vigota treliçada pré-moldada de concreto H=8/12 cm", "tipo": "material", "unidade": "m", "coeficiente": 2.10, "precoUnitario": 24.50},
            {"codigo": "00000678", "descricao": "Tijolo / lajota cerâmica para laje 7 x 20 x 30 cm", "tipo": "material", "unidade": "un", "coeficiente": 12.00, "precoUnitario": 2.80},
            {"codigo": "00010926", "descricao": "Tela de aço soldada nervurada Q-92 15x15 cm 4.2 mm", "tipo": "material", "unidade": "m²", "coeficiente": 1.10, "precoUnitario": 18.50},
            {"codigo": "00011145", "descricao": "Concreto usinado FCK 25 MPa brita 1 p/ capa 4 cm", "tipo": "material", "unidade": "m³", "coeficiente": 0.045, "precoUnitario": 475.00},
            {"codigo": "00088262", "descricao": "Carpinteiro / Montador com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.40, "precoUnitario": 28.50},
            {"codigo": "00088309", "descricao": "Pedreiro com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.35, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Servente com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.65, "precoUnitario": 21.80}
        ]
    },

    # 4. ALVENARIA & FECHAMENTOS
    {
        "codigo": "CPU-GUI-008",
        "sinapiReferencia": "87529",
        "etapaId": "alvenaria",
        "etapaNome": "Alvenarias & Fechamentos",
        "titulo": "Alvenaria de vedação de blocos cerâmicos furados 9x19x19 cm com argamassa mista 1:2:8",
        "unidade": "m²",
        "normaAbnt": "NBR 15270 / NBR 15575",
        "descricaoTecnica": "Assentamento de tijolos 8 furos 9x19x19 cm em cutelo com junta de 1.5 cm, argamassa mista de cimento, cal hidratada CH-I e areia média lavada, amarração a cada 3 fiadas com telas metálicas de ancoragem.",
        "insumos": [
            {"codigo": "00007271", "descricao": "Bloco cerâmico 8 furos 9 x 19 x 19 cm de 1a qualidade", "tipo": "material", "unidade": "un", "coeficiente": 26.50, "precoUnitario": 1.15},
            {"codigo": "00001379", "descricao": "Cimento Portland CP II-Z-32", "tipo": "material", "unidade": "kg", "coeficiente": 3.80, "precoUnitario": 0.88},
            {"codigo": "00001106", "descricao": "Cal hidratada para argamassa CH-I", "tipo": "material", "unidade": "kg", "coeficiente": 4.10, "precoUnitario": 0.95},
            {"codigo": "00000367", "descricao": "Areia média lavada de rio MT", "tipo": "material", "unidade": "m³", "coeficiente": 0.022, "precoUnitario": 85.00},
            {"codigo": "00088309", "descricao": "Pedreiro com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.55, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Servente com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.35, "precoUnitario": 21.80}
        ]
    },
    {
        "codigo": "CPU-GUI-009",
        "sinapiReferencia": "87532",
        "etapaId": "alvenaria",
        "etapaNome": "Alvenarias & Fechamentos",
        "titulo": "Alvenaria com blocos de concreto estrutural 14x19x39 cm classe A grauteado",
        "unidade": "m²",
        "normaAbnt": "NBR 16868 (Alvenaria Estrutural)",
        "descricaoTecnica": "Blocos de concreto 14x19x39 cm resistência fbk >= 8.0 MPa, argamassa industrializada de assentamento, barras verticais e grauteamento dos alvéolos estruturais.",
        "insumos": [
            {"codigo": "00000654", "descricao": "Bloco de concreto estrutural 14 x 19 x 39 cm 8 MPa", "tipo": "material", "unidade": "un", "coeficiente": 13.00, "precoUnitario": 4.60},
            {"codigo": "00037395", "descricao": "Graute industrializado cimentício de alto desempenho", "tipo": "material", "unidade": "kg", "coeficiente": 14.00, "precoUnitario": 1.25},
            {"codigo": "00000032", "descricao": "Aço CA-50 corte e dobra para cintas e reforços", "tipo": "material", "unidade": "kg", "coeficiente": 2.20, "precoUnitario": 11.20},
            {"codigo": "00088309", "descricao": "Pedreiro estrutural com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.70, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Servente com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.50, "precoUnitario": 21.80}
        ]
    },
    {
        "codigo": "CPU-GUI-010",
        "sinapiReferencia": "94403",
        "etapaId": "alvenaria",
        "etapaNome": "Alvenarias & Fechamentos",
        "titulo": "Parede drywall interna com placas de gesso acartonado ST 12.5 mm e lã de vidro",
        "unidade": "m²",
        "normaAbnt": "NBR 15758 (Sistemas de Placas de Gesso)",
        "descricaoTecnica": "Montantes e guias de aço galvanizado 70 mm a cada 60 cm, placa standard 12.5 mm em ambas as faces, manta interna termoacústica de lã de vidro 50 mm e tratamento de juntas.",
        "insumos": [
            {"codigo": "00039428", "descricao": "Placa de gesso acartonado standard ST 12.5 mm 1.20 x 2.40 m", "tipo": "material", "unidade": "m²", "coeficiente": 2.08, "precoUnitario": 28.00},
            {"codigo": "00039430", "descricao": "Perfil montante de aço galvanizado 70 mm x 3.0 m", "tipo": "material", "unidade": "m", "coeficiente": 2.40, "precoUnitario": 14.50},
            {"codigo": "00039431", "descricao": "Perfil guia de aço galvanizado 70 mm x 3.0 m", "tipo": "material", "unidade": "m", "coeficiente": 0.85, "precoUnitario": 13.00},
            {"codigo": "00039435", "descricao": "Lã de vidro em rolo espessura 50 mm densidade 14 kg/m³", "tipo": "material", "unidade": "m²", "coeficiente": 1.05, "precoUnitario": 24.00},
            {"codigo": "00039436", "descricao": "Massa de rejunte para juntas de drywall e fita telada", "tipo": "material", "unidade": "kg", "coeficiente": 0.80, "precoUnitario": 8.50},
            {"codigo": "00088278", "descricao": "Montador de drywall com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.65, "precoUnitario": 29.00},
            {"codigo": "00088316", "descricao": "Ajudante de montador com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.40, "precoUnitario": 21.80}
        ]
    },

    # 5. COBERTURAS & IMPERMEABILIZAÇÃO
    {
        "codigo": "CPU-GUI-011",
        "sinapiReferencia": "94216",
        "etapaId": "cobertura",
        "etapaNome": "Cobertura & Impermeabilização",
        "titulo": "Telhado termoacústico tipo sanduíche aço galvalume com poliuretano (PU 30 mm)",
        "unidade": "m²",
        "normaAbnt": "NBR 14513 / NBR 15575",
        "descricaoTecnica": "Telha trapezoidal tipo sanduíche galvalume chapa 0.43 mm, isolamento central em poliuretano injetado 30 mm, fixada em terças com parafusos autobrocantes e vedação EPDM.",
        "insumos": [
            {"codigo": "00036154", "descricao": "Telha trapezoidal sanduíche galvalume + PU 30 mm acabamento branco", "tipo": "material", "unidade": "m²", "coeficiente": 1.05, "precoUnitario": 115.00},
            {"codigo": "00039028", "descricao": "Parafuso autobrocante flangeado 1/4 x 3.1/2 c/ arruela de vedação", "tipo": "material", "unidade": "un", "coeficiente": 4.50, "precoUnitario": 1.45},
            {"codigo": "00039029", "descricao": "Calha de beiral em chapa galvanizada corte 33 com rufos", "tipo": "material", "unidade": "m", "coeficiente": 0.25, "precoUnitario": 48.00},
            {"codigo": "00088262", "descricao": "Montador de estrutura metálica / Telhadista com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.50, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Servente com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.50, "precoUnitario": 21.80}
        ]
    },
    {
        "codigo": "CPU-GUI-012",
        "sinapiReferencia": "98557",
        "etapaId": "cobertura",
        "etapaNome": "Cobertura & Impermeabilização",
        "titulo": "Impermeabilização de laje exposta com manta asfáltica aluminizada 4.0 mm soldada",
        "unidade": "m²",
        "normaAbnt": "NBR 9952 / NBR 9575",
        "descricaoTecnica": "Regularização com caimento mínimo de 1.5%, imprimação com primer asfáltico, aplicação de manta asfáltica SBS classe B 4.0 mm com folha de alumínio flexível contra raios UV soldada a maçarico de GLP.",
        "insumos": [
            {"codigo": "00004012", "descricao": "Manta asfáltica aluminizada SBS 4 mm classe B rolo 10 m²", "tipo": "material", "unidade": "m²", "coeficiente": 1.15, "precoUnitario": 42.00},
            {"codigo": "00004015", "descricao": "Primer asfáltico base solvente de secagem rápida", "tipo": "material", "unidade": "l", "coeficiente": 0.40, "precoUnitario": 24.50},
            {"codigo": "00003146", "descricao": "Gás GLP em botijão para maçarico de solda", "tipo": "material", "unidade": "kg", "coeficiente": 0.35, "precoUnitario": 12.00},
            {"codigo": "00088309", "descricao": "Impermeabilizador / Aplicador especializado", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.60, "precoUnitario": 31.00},
            {"codigo": "00088316", "descricao": "Servente com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.45, "precoUnitario": 21.80}
        ]
    },

    # 6. INSTALAÇÕES HIDRÁULICAS & SANITÁRIAS
    {
        "codigo": "CPU-GUI-013",
        "sinapiReferencia": "89957",
        "etapaId": "instalacoes",
        "etapaNome": "Instalações Hidrossanitárias & Elétricas",
        "titulo": "Ponto de água fria em tubulação de PVC soldável marrom 25 mm (3/4\") embutido",
        "unidade": "pt",
        "normaAbnt": "NBR 5626 (Sistemas Prediais de Água Fria)",
        "descricaoTecnica": "Corte em parede, tubo PVC soldável classe 15 25 mm, conexões (joelhos, luvas, tês com bucha de latão), adesivo plástico e teste de estanqueidade a 10 bar.",
        "insumos": [
            {"codigo": "00009868", "descricao": "Tubo PVC soldável água fria 25 mm barra 6 m", "tipo": "material", "unidade": "m", "coeficiente": 4.50, "precoUnitario": 6.80},
            {"codigo": "00003529", "descricao": "Joelho 90 graus PVC com bucha de latão 25 mm x 1/2\"", "tipo": "material", "unidade": "un", "coeficiente": 2.00, "precoUnitario": 8.50},
            {"codigo": "00000122", "descricao": "Adesivo plástico para PVC frasco 175 g e solução limpadora", "tipo": "material", "unidade": "un", "coeficiente": 0.15, "precoUnitario": 19.00},
            {"codigo": "00088267", "descricao": "Encanador / Bombeiro hidráulico com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 1.20, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Servente com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.80, "precoUnitario": 21.80}
        ]
    },
    {
        "codigo": "CPU-GUI-014",
        "sinapiReferencia": "89714",
        "etapaId": "instalacoes",
        "etapaNome": "Instalações Hidrossanitárias & Elétricas",
        "titulo": "Ponto de esgoto sanitário predial em PVC rígido série normal 100 mm e 50 mm",
        "unidade": "pt",
        "normaAbnt": "NBR 8160 (Sistemas Prediais de Esgoto Sanitário)",
        "descricaoTecnica": "Ramal de descarga e ventilação, junções, curvas 90 graus longa, caixa sifonada 150x150x50 mm com grelha inox e fixação com pasta lubrificante e anéis de borracha.",
        "insumos": [
            {"codigo": "00009836", "descricao": "Tubo PVC série normal para esgoto 100 mm barra 6 m", "tipo": "material", "unidade": "m", "coeficiente": 3.00, "precoUnitario": 18.20},
            {"codigo": "00009838", "descricao": "Tubo PVC série normal para esgoto 50 mm barra 6 m", "tipo": "material", "unidade": "m", "coeficiente": 2.50, "precoUnitario": 10.50},
            {"codigo": "00001170", "descricao": "Caixa sifonada PVC 150 x 150 x 50 mm c/ grelha redonda inox", "tipo": "material", "unidade": "un", "coeficiente": 1.00, "precoUnitario": 34.00},
            {"codigo": "00088267", "descricao": "Encanador hidráulico com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 1.60, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Servente com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 1.10, "precoUnitario": 21.80}
        ]
    },

    # 7. INSTALAÇÕES ELÉTRICAS
    {
        "codigo": "CPU-GUI-015",
        "sinapiReferencia": "91926",
        "etapaId": "instalacoes",
        "etapaNome": "Instalações Hidrossanitárias & Elétricas",
        "titulo": "Ponto de tomada 2P+T 10A/20A completo com eletroduto corrugado e fiação flexível 2.5 mm²",
        "unidade": "pt",
        "normaAbnt": "NBR 5410 (Instalações Elétricas de Baixa Tensão)",
        "descricaoTecnica": "Caixa 4x2 PVC embutida, 6 m eletroduto flexível corrugado PEAD amarelo 3/4\", 18 m de cabo flexível 750V 2.5 mm² (fase, neutro e terra antichama) e placa c/ tomada 2P+T.",
        "insumos": [
            {"codigo": "00001014", "descricao": "Cabo de cobre flexível 750V 2.5 mm² antichama NBR NM 247-3", "tipo": "material", "unidade": "m", "coeficiente": 18.00, "precoUnitario": 2.65},
            {"codigo": "00002688", "descricao": "Eletroduto flexível corrugado PVC amarelo DN 25 mm (3/4\")", "tipo": "material", "unidade": "m", "coeficiente": 6.00, "precoUnitario": 2.80},
            {"codigo": "00001872", "descricao": "Caixa de derivação embutida 4x2 PVC antichama amarela", "tipo": "material", "unidade": "un", "coeficiente": 1.00, "precoUnitario": 2.40},
            {"codigo": "00038101", "descricao": "Conjunto placa 4x2 c/ 1 tomada 2P+T 10A/20A linha branca", "tipo": "material", "unidade": "un", "coeficiente": 1.00, "precoUnitario": 16.50},
            {"codigo": "00088264", "descricao": "Eletricista com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.85, "precoUnitario": 29.50},
            {"codigo": "00088316", "descricao": "Servente com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.45, "precoUnitario": 21.80}
        ]
    },
    {
        "codigo": "CPU-GUI-016",
        "sinapiReferencia": "91924",
        "etapaId": "instalacoes",
        "etapaNome": "Instalações Hidrossanitárias & Elétricas",
        "titulo": "Quadro de distribuição de sobrepor/embutir 18/24 disjuntores DIN com barramento e DR",
        "unidade": "un",
        "normaAbnt": "NBR 5410 / NBR IEC 60947",
        "descricaoTecnica": "Quadro metálico com porta fumê, barramentos fase/neutro/terra de cobre eletrolítico, disjuntor geral bipolar 50A, interruptor diferencial residual (IDR) 30 mA e 12 minidisjuntores monopolares curva C.",
        "insumos": [
            {"codigo": "00012015", "descricao": "Quadro de distribuição para 24 disjuntores DIN c/ barramento", "tipo": "material", "unidade": "un", "coeficiente": 1.00, "precoUnitario": 195.00},
            {"codigo": "00039401", "descricao": "Interruptor diferencial residual DR tetrapolar 63A 30 mA", "tipo": "material", "unidade": "un", "coeficiente": 1.00, "precoUnitario": 145.00},
            {"codigo": "00039402", "descricao": "Disjuntor termomagnético monopolar DIN curva C 16A a 32A", "tipo": "material", "unidade": "un", "coeficiente": 12.00, "precoUnitario": 14.50},
            {"codigo": "00039403", "descricao": "Disjuntor termomagnético bipolar geral DIN curva C 50A", "tipo": "material", "unidade": "un", "coeficiente": 1.00, "precoUnitario": 48.00},
            {"codigo": "00088264", "descricao": "Eletricista industrial/predial com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 4.50, "precoUnitario": 29.50},
            {"codigo": "00088316", "descricao": "Ajudante de eletricista com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 2.50, "precoUnitario": 21.80}
        ]
    },

    # 8. REVESTIMENTOS DE PAREDE E PISO
    {
        "codigo": "CPU-GUI-017",
        "sinapiReferencia": "87879",
        "etapaId": "revestimentos",
        "etapaNome": "Revestimentos de Parede & Piso",
        "titulo": "Reboco paulista (emboço desempenado) argamassa 1:2:8 espessura 20 mm interno",
        "unidade": "m²",
        "normaAbnt": "NBR 13749 (Revestimento de Paredes e Tetos)",
        "descricaoTecnica": "Chapisco prévio traço 1:3, emboço com argamassa mista de cimento, cal hidratada e areia média peneirada, sarrafeado e desempenado com desempenadeira de madeira/esponja.",
        "insumos": [
            {"codigo": "00001379", "descricao": "Cimento Portland CP II-E-32", "tipo": "material", "unidade": "kg", "coeficiente": 4.50, "precoUnitario": 0.88},
            {"codigo": "00001106", "descricao": "Cal hidratada para argamassa CH-I", "tipo": "material", "unidade": "kg", "coeficiente": 5.20, "precoUnitario": 0.95},
            {"codigo": "00000367", "descricao": "Areia média lavada peneirada", "tipo": "material", "unidade": "m³", "coeficiente": 0.028, "precoUnitario": 85.00},
            {"codigo": "00088309", "descricao": "Pedreiro com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.65, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Servente com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.45, "precoUnitario": 21.80}
        ]
    },
    {
        "codigo": "CPU-GUI-018",
        "sinapiReferencia": "87251",
        "etapaId": "revestimentos",
        "etapaNome": "Revestimentos de Parede & Piso",
        "titulo": "Revestimento em porcelanato retificado polido/acetinado 84x84 cm com argamassa AC-III",
        "unidade": "m²",
        "normaAbnt": "NBR 13753 / NBR 15463 (Placas Cerâmicas)",
        "descricaoTecnica": "Assentamento de porcelanato grande formato com dupla colagem (chapa e verso), argamassa colante flexível AC-III cinza, clipes niveladores e cunhas plásticas, rejunte resinado antifungo junta 1.5 mm.",
        "insumos": [
            {"codigo": "00039841", "descricao": "Porcelanato retificado 84x84 cm padrão nobre Guimarães", "tipo": "material", "unidade": "m²", "coeficiente": 1.08, "precoUnitario": 89.90},
            {"codigo": "00000346", "descricao": "Argamassa colante flexível tipo AC-III saco 20 kg", "tipo": "material", "unidade": "kg", "coeficiente": 6.50, "precoUnitario": 1.95},
            {"codigo": "00000350", "descricao": "Rejunte acrílico/resinado impermeável antifungo junta fina", "tipo": "material", "unidade": "kg", "coeficiente": 0.35, "precoUnitario": 14.50},
            {"codigo": "00039843", "descricao": "Clipes espaçadores niveladores de piso e cunhas", "tipo": "material", "unidade": "un", "coeficiente": 4.00, "precoUnitario": 0.55},
            {"codigo": "00088256", "descricao": "Ladrilhista / Azulejista especializado com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.75, "precoUnitario": 31.00},
            {"codigo": "00088316", "descricao": "Servente com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.35, "precoUnitario": 21.80}
        ]
    },

    # 9. PINTURA & ACABAMENTO
    {
        "codigo": "CPU-GUI-019",
        "sinapiReferencia": "88489",
        "etapaId": "pintura",
        "etapaNome": "Pintura & Acabamentos",
        "titulo": "Pintura acrílica acetinada premium interna/externa com lixamento, selador e massa corrida",
        "unidade": "m²",
        "normaAbnt": "NBR 11702 / NBR 13245 (Tintas para Edificações)",
        "descricaoTecnica": "Lixamento manual inicial, 1 demão de fundo selador acrílico, 2 demãos de massa corrida acrílica com lixamento intermediário grão 180/220, e 2 a 3 demãos de tinta acrílica premium lavável.",
        "insumos": [
            {"codigo": "00007356", "descricao": "Tinta látex acrílica premium acetinada lavável cores claras", "tipo": "material", "unidade": "l", "coeficiente": 0.32, "precoUnitario": 34.00},
            {"codigo": "00004018", "descricao": "Fundo selador acrílico pigmentado base água", "tipo": "material", "unidade": "l", "coeficiente": 0.16, "precoUnitario": 15.00},
            {"codigo": "00004020", "descricao": "Massa corrida acrílica resistente à umidade", "tipo": "material", "unidade": "kg", "coeficiente": 0.90, "precoUnitario": 5.20},
            {"codigo": "00003768", "descricao": "Lixa de papel grãos 150/220 p/ parede", "tipo": "material", "unidade": "un", "coeficiente": 0.50, "precoUnitario": 2.20},
            {"codigo": "00088310", "descricao": "Pintor com encargos complementares", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.55, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Ajudante de pintor com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.30, "precoUnitario": 21.80}
        ]
    },

    # 10. ESQUADRIAS & VIDROS
    {
        "codigo": "CPU-GUI-020",
        "sinapiReferencia": "91341",
        "etapaId": "esquadrias",
        "etapaNome": "Esquadrias & Vidros",
        "titulo": "Porta de madeira lisa frisada para pintura 80x210 cm completa com marco, alisar e fechadura",
        "unidade": "un",
        "normaAbnt": "NBR 15930 (Portas de Madeira)",
        "descricaoTecnica": "Folha de porta semi-oca frisada 80x210 cm, marco de madeira de lei 14 cm, guarnições/alisares 7 cm, dobradiças em inox 3.1/2\" e fechadura de embutir linha premium tubular com maçaneta tipo alavanca.",
        "insumos": [
            {"codigo": "00004983", "descricao": "Folha de porta de madeira frisada 80 x 210 x 3.5 cm", "tipo": "material", "unidade": "un", "coeficiente": 1.00, "precoUnitario": 240.00},
            {"codigo": "00004984", "descricao": "Jogo de marco/batente de madeira 14 cm com alisares", "tipo": "material", "unidade": "jg", "coeficiente": 1.00, "precoUnitario": 195.00},
            {"codigo": "00003104", "descricao": "Fechadura de embutir para porta interna com maçaneta alavanca", "tipo": "material", "unidade": "un", "coeficiente": 1.00, "precoUnitario": 98.00},
            {"codigo": "00002432", "descricao": "Dobradiça em aço inox escovado 3.1/2\" com rolamento (cartela c/ 3)", "tipo": "material", "unidade": "jg", "coeficiente": 1.00, "precoUnitario": 42.00},
            {"codigo": "00088262", "descricao": "Carpinteiro de esquadrias com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 2.20, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Servente com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.80, "precoUnitario": 21.80}
        ]
    },
    {
        "codigo": "CPU-GUI-021",
        "sinapiReferencia": "100701",
        "etapaId": "esquadrias",
        "etapaNome": "Esquadrias & Vidros",
        "titulo": "Janela de correr em alumínio anodizado preto linha Suprema 120x120 cm com vidro incolor 6 mm",
        "unidade": "m²",
        "normaAbnt": "NBR 10821 (Esquadrias para Edificações)",
        "descricaoTecnica": "Janela 2 folhas móveis em alumínio com pintura eletrostática a pó preta fosca, vidro temperado incolor 6 mm, fecho concha com trava automática e contramarco de alumínio.",
        "insumos": [
            {"codigo": "00039870", "descricao": "Esquadria de alumínio linha Suprema anodizada preta c/ vidro 6 mm", "tipo": "material", "unidade": "m²", "coeficiente": 1.00, "precoUnitario": 420.00},
            {"codigo": "00039871", "descricao": "Contramarco de alumínio com chumbadores de fixação", "tipo": "material", "unidade": "m", "coeficiente": 3.30, "precoUnitario": 28.00},
            {"codigo": "00039872", "descricao": "Espuma expansiva de poliuretano e silicone neutro p/ vedação", "tipo": "material", "unidade": "un", "coeficiente": 0.30, "precoUnitario": 38.00},
            {"codigo": "00088278", "descricao": "Montador de esquadrias com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 1.20, "precoUnitario": 29.00},
            {"codigo": "00088316", "descricao": "Servente com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.60, "precoUnitario": 21.80}
        ]
    },

    # 11. LOUÇAS, METAIS & BANCADAS
    {
        "codigo": "CPU-GUI-022",
        "sinapiReferencia": "95305",
        "etapaId": "loucas",
        "etapaNome": "Louças, Metais & Bancadas",
        "titulo": "Bancada em granito Preto São Gabriel polido espessura 2 cm com frontão e cuba inox",
        "unidade": "m²",
        "normaAbnt": "NBR 15844 (Rochas para Revestimento)",
        "descricaoTecnica": "Bancada para cozinha/varanda gourmet em Granito Preto São Gabriel com acabamento meia-esquadria polida, frontão h=10 cm, cuba simples retangular em aço inox 304 50x40x20 cm colada e engastada com grapas metálicas.",
        "insumos": [
            {"codigo": "00004823", "descricao": "Bancada de granito Preto São Gabriel e=2 cm com frontão", "tipo": "material", "unidade": "m²", "coeficiente": 1.00, "precoUnitario": 480.00},
            {"codigo": "00039880", "descricao": "Cuba simples de embutir em aço inox AISI 304 50x40x20 cm", "tipo": "material", "unidade": "un", "coeficiente": 0.70, "precoUnitario": 260.00},
            {"codigo": "00039881", "descricao": "Massa plástica / silicone estrutural e chumbadores tipo grapa", "tipo": "material", "unidade": "un", "coeficiente": 1.00, "precoUnitario": 35.00},
            {"codigo": "00088256", "descricao": "Marmorista / Instalador de bancadas com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 1.80, "precoUnitario": 31.00},
            {"codigo": "00088316", "descricao": "Servente com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 1.00, "precoUnitario": 21.80}
        ]
    },
    {
        "codigo": "CPU-GUI-023",
        "sinapiReferencia": "86888",
        "etapaId": "loucas",
        "etapaNome": "Louças, Metais & Bancadas",
        "titulo": "Bacia sanitária com caixa acoplada dupla descarga 3/6 L linha nobre c/ assento soft close",
        "unidade": "un",
        "normaAbnt": "NBR 15097 / NBR 15575",
        "descricaoTecnica": "Bacia sanitária cerâmica esmaltada branca, caixa acoplada com mecanismo economizador duplo acionamento 3 e 6 litros, anel de vedação com guia, conjunto de parafusos de fixação em latão, engate flexível inox 40 cm e assento termofixo soft close.",
        "insumos": [
            {"codigo": "00000456", "descricao": "Bacia sanitária cerâmica com caixa acoplada 3/6 L branca", "tipo": "material", "unidade": "un", "coeficiente": 1.00, "precoUnitario": 390.00},
            {"codigo": "00000458", "descricao": "Assento sanitário termofixo com fechamento suave soft-close", "tipo": "material", "unidade": "un", "coeficiente": 1.00, "precoUnitario": 125.00},
            {"codigo": "00000460", "descricao": "Ligação flexível trançada em aço inox 40 cm DN 1/2\"", "tipo": "material", "unidade": "un", "coeficiente": 1.00, "precoUnitario": 26.50},
            {"codigo": "00000462", "descricao": "Anel de vedação antibacteriano c/ guia para bacia sanitária", "tipo": "material", "unidade": "un", "coeficiente": 1.00, "precoUnitario": 18.00},
            {"codigo": "00088267", "descricao": "Encanador / Instalador com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 1.00, "precoUnitario": 28.50},
            {"codigo": "00088316", "descricao": "Servente com encargos", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.40, "precoUnitario": 21.80}
        ]
    },

    # 12. LIMPEZA & SERVIÇOS COMPLEMENTARES
    {
        "codigo": "CPU-GUI-024",
        "sinapiReferencia": "99814",
        "etapaId": "limpeza",
        "etapaNome": "Limpeza Pós-Obra & Entrega",
        "titulo": "Limpeza final pós-obra fina de piso, esquadrias, vidros e louças para entrega de chaves",
        "unidade": "m²",
        "normaAbnt": "Manual de Entrega de Obras CBIC / Guimarães Construtora",
        "descricaoTecnica": "Remoção de respingos de tinta e argamassa, desengraxe de vidros com detergente neutro, polimento de metais e louças com microfibra, aspiração e lavagem de porcelanatos com detergente desincrustante específico.",
        "insumos": [
            {"codigo": "00003780", "descricao": "Detergente desincrustante pós-obra pós-rejunte alcalino/ácido", "tipo": "material", "unidade": "l", "coeficiente": 0.05, "precoUnitario": 28.00},
            {"codigo": "00003781", "descricao": "Panos de microfibra, esponjas não abrasivas e sacos de lixo 100 L", "tipo": "material", "unidade": "un", "coeficiente": 0.20, "precoUnitario": 6.50},
            {"codigo": "00088316", "descricao": "Servente / Auxiliar de limpeza especializado pós-obra", "tipo": "mao_de_obra", "unidade": "h", "coeficiente": 0.35, "precoUnitario": 21.80}
        ]
    }
]

# Calcular totais e BDI para cada CPU
BDI_PADRAO_PCT = 22.50

for cpu in COMPOSICOES:
    custo_direto = 0.0
    for insumo in cpu["insumos"]:
        subtotal = round(insumo["coeficiente"] * insumo["precoUnitario"], 2)
        insumo["subtotal"] = subtotal
        custo_direto += subtotal
    
    cpu["custoDireto"] = round(custo_direto, 2)
    cpu["bdiPct"] = BDI_PADRAO_PCT
    cpu["bdiValor"] = round(custo_direto * (BDI_PADRAO_PCT / 100.0), 2)
    cpu["precoVendaUnitario"] = round(custo_direto + cpu["bdiValor"], 2)

destino_json = "/home/ubuntu/srguimaraes/packages/mod-construtora/dados/composicoes-engenharia-guimaraes.json"
os.makedirs(os.path.dirname(destino_json), exist_ok=True)
with open(destino_json, "w", encoding="utf-8") as f:
    json.dump(COMPOSICOES, f, indent=2, ensure_ascii=False)

print(f"Sucesso! Geradas {len(COMPOSICOES)} Composições Analíticas de Engenharia Guimarães em: {destino_json}")
