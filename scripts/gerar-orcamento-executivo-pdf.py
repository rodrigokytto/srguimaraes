import os
import weasyprint

logo_path = "/home/ubuntu/srguimaraes/apps/site-imobiliaria/public/marcas/guimaraes/logo-oficial-atual.png"

html_content = f"""<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <title>Orçamento Executivo Oficial · Guimarães Construtora</title>
  <style>
    @page {{
      size: A4 portrait;
      margin: 14mm 14mm 16mm 14mm;
      @bottom-right {{
        content: "Página " counter(page) " de " counter(pages);
        font-size: 8pt;
        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
        color: #64748b;
      }}
      @bottom-left {{
        content: "Guimarães Construtora · Solidez que constrói. Confiança que realiza.";
        font-size: 8pt;
        font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
        color: #E0531A;
        font-weight: bold;
      }}
    }}

    body {{
      font-family: 'Helvetica Neue', Helvetica, Arial, sans-serif;
      color: #1e293b;
      line-height: 1.45;
      font-size: 9pt;
      margin: 0;
      padding: 0;
    }}

    .header {{
      display: flex;
      justify-content: space-between;
      align-items: center;
      border-bottom: 2.5pt solid #E0531A;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }}

    .logo-container {{
      display: flex;
      align-items: center;
      gap: 14px;
    }}

    .logo-img {{
      height: 48px;
      width: auto;
    }}

    .company-title {{
      margin: 0;
      font-size: 15pt;
      font-weight: 900;
      color: #0B192C;
      letter-spacing: 0.5px;
    }}

    .company-slogan {{
      font-size: 9pt;
      font-weight: bold;
      color: #E0531A;
      margin-top: 1px;
    }}

    .company-data {{
      font-size: 7.5pt;
      color: #64748b;
      margin-top: 2px;
    }}

    .doc-badge {{
      text-align: right;
    }}

    .badge-tag {{
      display: inline-block;
      background: #FFF7ED;
      color: #E0531A;
      border: 1px solid #FED7AA;
      padding: 3px 8px;
      border-radius: 4px;
      font-size: 7.5pt;
      font-weight: 900;
      text-transform: uppercase;
      letter-spacing: 0.5px;
    }}

    .doc-num {{
      margin: 3px 0 0;
      font-size: 13pt;
      font-weight: 900;
      color: #0B192C;
    }}

    .section-title {{
      font-size: 10pt;
      font-weight: 900;
      color: #0B192C;
      text-transform: uppercase;
      letter-spacing: 0.5px;
      border-left: 3pt solid #E0531A;
      padding-left: 8px;
      margin: 14px 0 8px;
    }}

    .grid-2 {{
      display: flex;
      gap: 12px;
      margin-bottom: 12px;
    }}

    .card {{
      flex: 1;
      background: #F8FAFC;
      border: 1px solid #E2E8F0;
      border-radius: 6px;
      padding: 10px 12px;
    }}

    .card-title {{
      font-size: 8pt;
      font-weight: 900;
      color: #E0531A;
      text-transform: uppercase;
      margin-bottom: 4px;
    }}

    .card p {{
      margin: 0;
      font-size: 8.5pt;
      color: #334155;
      line-height: 1.4;
    }}

    table {{
      width: 100%;
      border-collapse: collapse;
      margin: 10px 0;
      font-size: 8pt;
    }}

    th {{
      background: #0B192C;
      color: #ffffff;
      padding: 6px 8px;
      text-align: left;
      font-weight: 800;
      font-size: 7.5pt;
      text-transform: uppercase;
      letter-spacing: 0.4px;
    }}

    td {{
      padding: 5px 8px;
      border-bottom: 1px solid #E2E8F0;
      color: #334155;
    }}

    tr:nth-child(even) td {{
      background: #F8FAFC;
    }}

    .text-right {{
      text-align: right;
    }}

    .total-box {{
      background: #0B192C;
      color: #ffffff;
      border-radius: 6px;
      padding: 12px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      margin: 12px 0;
    }}

    .total-val {{
      font-size: 16pt;
      font-weight: 900;
      color: #ffffff;
    }}

    .total-unit {{
      font-size: 9pt;
      color: #FED7AA;
      font-weight: bold;
    }}

    .page-break {{
      page-break-before: always;
    }}

    .signatures {{
      display: flex;
      gap: 30px;
      margin-top: 30px;
      padding-top: 15px;
    }}

    .sig-block {{
      flex: 1;
      text-align: center;
    }}

    .sig-line {{
      border-bottom: 1px solid #94a3b8;
      height: 35px;
      margin-bottom: 6px;
    }}

    .sig-name {{
      font-weight: 800;
      font-size: 8.5pt;
      color: #0B192C;
    }}

    .sig-sub {{
      font-size: 7.5pt;
      color: #64748b;
    }}
  </style>
</head>
<body>

  <!-- CABEÇALHO -->
  <div class="header">
    <div class="logo-container">
      <img src="{logo_path}" class="logo-img" alt="Guimarães Construtora">
      <div>
        <div class="company-title">GUIMARÃES CONSTRUTORA</div>
        <div class="company-slogan">Solidez que constrói. Confiança que realiza.</div>
        <div class="company-data">
          Engenharia Civil & Construção · CNPJ: 14.289.412/0001-90 · CREA-MT Nº 2026.1102<br>
          Av. Brasil, 1250, Ed. Executive Tower, Sala 804, Centro · Tangará da Serra - MT
        </div>
      </div>
    </div>
    <div class="doc-badge">
      <span class="badge-tag">Proposta Executiva Oficial</span>
      <div class="doc-num">ORC-GUI-2026-089</div>
      <div style="font-size: 7.5pt; color: #64748b; margin-top: 2px;">Data: 12/12/2026 · Validade: 30 dias</div>
    </div>
  </div>

  <!-- SEÇÃO 1: DADOS GERAIS -->
  <div class="grid-2">
    <div class="card">
      <div class="card-title">1. Dados do Contratante</div>
      <p>
        <strong>Cliente:</strong> Dr. Rodrigo Ribeiro Gonçalves<br>
        <strong>Documento:</strong> CPF 024.***.***-**<br>
        <strong>E-mail:</strong> rodrigo.goncalves@uisa.com.br<br>
        <strong>Telefone / WhatsApp:</strong> (65) 99988-1234
      </p>
    </div>
    <div class="card">
      <div class="card-title">2. Identificação da Obra</div>
      <p>
        <strong>Empreendimento:</strong> Residencial Tarumã · Casa Padrão A<br>
        <strong>Localização:</strong> Rua 19-A, nº 450, Residencial Tarumã · Tangará da Serra/MT<br>
        <strong>Área Total Construída:</strong> 245,50 m²<br>
        <strong>Responsável Técnico:</strong> Eng. Civil Rodrigo Guimarães (CREA-MT 120448/D)
      </p>
    </div>
  </div>

  <!-- SEÇÃO 2: MEMORIAL DESCRITIVO SUCINTO -->
  <div class="section-title">3. Memorial Descritivo & Especificações de Engenharia</div>
  <p style="font-size: 8pt; color: #475569; margin: 0 0 8px;">
    Construção integral residencial executada sob as normas ABNT vigentes e rigoroso controle tecnológico em canteiro:
  </p>
  <div style="font-size: 8pt; color: #334155; line-height: 1.45; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 8px 12px; margin-bottom: 10px;">
    • <strong>Serviços Preliminares:</strong> Locação de obra a laser, tapume metálico e sondagem SPT (NBR 6484).<br>
    • <strong>Fundações & Contenções:</strong> Estacas perfuradas mecanicamente diâmetro 25/30 cm, blocos de coroamento e vigas baldrame impermeabilizadas com tinta asfáltica e lona plástica 200 micras (NBR 6122 / NBR 9575).<br>
    • <strong>Estrutura:</strong> Concreto armado usinado bombeável FCK 30 MPa com controle de corpos de prova (NBR 6118 / NBR 12655) e armação em aço CA-50/CA-60 corte e dobra homologado Gerdau/ArcelorMittal.<br>
    • <strong>Alvenarias & Vedações:</strong> Tijolos cerâmicos furados 9x19x19 cm assentados com argamassa mista e telas eletrosoldadas anti-fissura nas amarrações estruturais (NBR 15270).<br>
    • <strong>Cobertura & Proteção:</strong> Telhas termoacústicas sanduíche galvalume PU 30 mm acabamento branco, com rufos, pingadeiras e calhas galvanizadas corte 33 (NBR 14513).<br>
    • <strong>Instalações Hidrossanitárias:</strong> Tubulações e conexões Tigre/Amanco PVC soldável para água fria e PPR para água quente com pressurizador, esgoto série normal e caixa sifonada inox (NBR 5626 / NBR 8160).<br>
    • <strong>Instalações Elétricas & Dados:</strong> Fiação flexível antichama Prysmian/Sil 750V, quadros com barramento em cobre, dispositivos DR de proteção contra choque e DPS contra surtos atmosféricos (NBR 5410).<br>
    • <strong>Revestimentos Nobres:</strong> Porcelanato acetinado retificado 84x84 cm Portinari/Eliane com argamassa AC-III e rejunte resinado impermeabilizado (NBR 13753).<br>
    • <strong>Pintura:</strong> Emassamento acrílico lixado a máquina e 3 demãos de tinta acrílica acetinada lavável Suvinil/Coral.<br>
    • <strong>Esquadrias:</strong> Linha Suprema em alumínio anodizado preto fosco com vidros temperados 6 mm e 8 mm.
  </div>

  <!-- SEÇÃO 3: PLANILHA ORÇAMENTÁRIA SINTÉTICA -->
  <div class="section-title">4. Planilha Orçamentária Sintética por Etapas</div>
  <table>
    <thead>
      <tr>
        <th style="width: 35px;">Item</th>
        <th>Macroetapa Construtiva</th>
        <th style="width: 60px;">Ref. Base</th>
        <th class="text-right" style="width: 60px;">Peso %</th>
        <th class="text-right" style="width: 100px;">Custo Direto</th>
        <th class="text-right" style="width: 100px;">Total com BDI</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td>01</td>
        <td>Serviços Preliminares, Locação & Canteiro</td>
        <td>SINAPI-MT</td>
        <td class="text-right">4.50%</td>
        <td class="text-right">R$ 25.265,31</td>
        <td class="text-right"><strong>R$ 30.950,00</strong></td>
      </tr>
      <tr>
        <td>02</td>
        <td>Movimento de Terra, Estacas & Fundações</td>
        <td>SINAPI-MT</td>
        <td class="text-right">11.80%</td>
        <td class="text-right">R$ 66.244,90</td>
        <td class="text-right"><strong>R$ 81.150,00</strong></td>
      </tr>
      <tr>
        <td>03</td>
        <td>Estrutura em Concreto Armado FCK 30 MPa & Aço CA-50</td>
        <td>SINAPI-MT</td>
        <td class="text-right">24.50%</td>
        <td class="text-right">R$ 137.551,02</td>
        <td class="text-right"><strong>R$ 168.500,00</strong></td>
      </tr>
      <tr>
        <td>04</td>
        <td>Alvenarias de Vedação Cerâmica & Vergas/Contravergas</td>
        <td>SINAPI-MT</td>
        <td class="text-right">13.20%</td>
        <td class="text-right">R$ 74.081,63</td>
        <td class="text-right"><strong>R$ 90.750,00</strong></td>
      </tr>
      <tr>
        <td>05</td>
        <td>Cobertura Termoacústica Sanduíche & Impermeabilizações</td>
        <td>SINAPI-MT</td>
        <td class="text-right">8.80%</td>
        <td class="text-right">R$ 49.387,76</td>
        <td class="text-right"><strong>R$ 60.500,00</strong></td>
      </tr>
      <tr>
        <td>06</td>
        <td>Instalações Hidrossanitárias, Pluviais e Gás</td>
        <td>SINAPI-MT</td>
        <td class="text-right">7.60%</td>
        <td class="text-right">R$ 42.653,06</td>
        <td class="text-right"><strong>R$ 52.250,00</strong></td>
      </tr>
      <tr>
        <td>07</td>
        <td>Instalações Elétricas, Telecomunicações e DR/DPS</td>
        <td>SINAPI-MT</td>
        <td class="text-right">8.40%</td>
        <td class="text-right">R$ 47.142,86</td>
        <td class="text-right"><strong>R$ 57.750,00</strong></td>
      </tr>
      <tr>
        <td>08</td>
        <td>Revestimentos Cerâmicos, Porcelanatos 84x84 cm & Granitos</td>
        <td>SINAPI-MT</td>
        <td class="text-right">11.50%</td>
        <td class="text-right">R$ 64.571,43</td>
        <td class="text-right"><strong>R$ 79.100,00</strong></td>
      </tr>
      <tr>
        <td>09</td>
        <td>Pintura Acrílica Acetinada Lavável & Texturas</td>
        <td>SINAPI-MT</td>
        <td class="text-right">4.80%</td>
        <td class="text-right">R$ 26.938,78</td>
        <td class="text-right"><strong>R$ 33.000,00</strong></td>
      </tr>
      <tr>
        <td>10</td>
        <td>Esquadrias de Alumínio Preto Fosco & Vidros 6/8 mm</td>
        <td>SINAPI-MT</td>
        <td class="text-right">4.10%</td>
        <td class="text-right">R$ 23.020,41</td>
        <td class="text-right"><strong>R$ 28.200,00</strong></td>
      </tr>
      <tr>
        <td>11</td>
        <td>Limpeza Fina Pós-Obra, Testes e Entrega das Chaves</td>
        <td>SINAPI-MT</td>
        <td class="text-right">0.80%</td>
        <td class="text-right">R$ 4.489,80</td>
        <td class="text-right"><strong>R$ 5.500,00</strong></td>
      </tr>
    </tbody>
  </table>

  <!-- TOTAL GERAL -->
  <div class="total-box">
    <div>
      <span style="font-size: 8.5pt; text-transform: uppercase; color: #94a3b8; display: block;">Valor Total Global do Contrato (com BDI):</span>
      <div class="total-val">R$ 687.650,00</div>
    </div>
    <div class="text-right">
      <span class="total-unit">R$ 2.801,02 / m² de construção</span>
      <div style="font-size: 8pt; color: #cbd5e1; margin-top: 2px;">Custo Direto: R$ 561.346,94 · BDI (22,50%): R$ 126.303,06</div>
    </div>
  </div>

  <!-- QUEBRA PARA A PÁGINA 2 -->
  <div class="page-break"></div>

  <!-- CABEÇALHO PÁGINA 2 -->
  <div class="header">
    <div class="logo-container">
      <img src="{logo_path}" class="logo-img" alt="Guimarães Construtora">
      <div>
        <div class="company-title" style="font-size: 13pt;">GUIMARÃES CONSTRUTORA</div>
        <div class="company-slogan" style="font-size: 8pt;">Solidez que constrói. Confiança que realiza.</div>
      </div>
    </div>
    <div class="doc-badge">
      <div class="doc-num" style="font-size: 11pt;">ORC-GUI-2026-089 · Fls. 02</div>
      <div style="font-size: 7.5pt; color: #64748b;">Obra: Residencial Tarumã · 245,50 m²</div>
    </div>
  </div>

  <!-- SEÇÃO 4: BDI TCU -->
  <div class="section-title">5. Memória de Cálculo do BDI (Acórdão 2622/2013-TCU Plenário)</div>
  <p style="font-size: 8pt; color: #475569; margin: 0 0 6px;">
    Taxa de Bonificação e Despesas Indiretas (BDI) parametrizada conforme a fórmula oficial de auditoria da engenharia pública e privada:
  </p>
  <div style="background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 10px 14px; margin-bottom: 12px;">
    <div style="display: flex; justify-content: space-between; font-size: 8pt; margin-bottom: 6px;">
      <span><strong>Administração Central (AC):</strong> 4,00%</span>
      <span><strong>Seguro e Garantia (S):</strong> 0,80%</span>
      <span><strong>Risco e Contingências (R):</strong> 1,20%</span>
      <span><strong>Despesas Financeiras (DF):</strong> 1,00%</span>
      <span><strong>Lucro Operacional (L):</strong> 7,50%</span>
    </div>
    <div style="display: flex; justify-content: space-between; font-size: 8pt; border-top: 1px dashed #cbd5e1; padding-top: 6px;">
      <span><strong>Tributos (I):</strong> 11,65% (PIS 0,65% + COFINS 3,00% + ISSQN Tangará da Serra 3,50% + CPRB Folha 4,50%)</span>
      <span style="color: #E0531A; font-weight: 900;">BDI RESULTANTE: 22,50%</span>
    </div>
  </div>

  <!-- SEÇÃO 5: CRONOGRAMA FÍSICO-FINANCEIRO & CURVA S -->
  <div class="section-title">6. Cronograma Físico-Financeiro Preliminar (10 Meses)</div>
  <table>
    <thead>
      <tr>
        <th style="width: 45px;">Mês</th>
        <th>Fases Executivas em Andamento</th>
        <th class="text-right" style="width: 65px;">% Mês</th>
        <th class="text-right" style="width: 70px;">% Acum.</th>
        <th class="text-right" style="width: 95px;">Desembolso Mês</th>
        <th class="text-right" style="width: 105px;">Desembolso Acum.</th>
      </tr>
    </thead>
    <tbody>
      <tr>
        <td><strong>Mês 01</strong></td>
        <td>Canteiro, Sondagem SPT, Locação e Escavações</td>
        <td class="text-right">3.50%</td>
        <td class="text-right" style="color: #E0531A; font-weight: bold;">3.50%</td>
        <td class="text-right">R$ 24.067,75</td>
        <td class="text-right">R$ 24.067,75</td>
      </tr>
      <tr>
        <td><strong>Mês 02</strong></td>
        <td>Estacas Hélice, Blocos e Vigas Baldrame Impermeabilizadas</td>
        <td class="text-right">6.50%</td>
        <td class="text-right" style="color: #E0531A; font-weight: bold;">10.00%</td>
        <td class="text-right">R$ 44.697,25</td>
        <td class="text-right">R$ 68.765,00</td>
      </tr>
      <tr>
        <td><strong>Mês 03</strong></td>
        <td>Pilares Térreo, Formas e Primeira Etapa de Estrutura</td>
        <td class="text-right">11.00%</td>
        <td class="text-right" style="color: #E0531A; font-weight: bold;">21.00%</td>
        <td class="text-right">R$ 75.641,50</td>
        <td class="text-right">R$ 144.406,50</td>
      </tr>
      <tr>
        <td><strong>Mês 04</strong></td>
        <td>Laje Maciça/Treliçada, Vigas Superiores e Alvenarias Iniciais</td>
        <td class="text-right">15.00%</td>
        <td class="text-right" style="color: #E0531A; font-weight: bold;">36.00%</td>
        <td class="text-right">R$ 103.147,50</td>
        <td class="text-right">R$ 247.554,00</td>
      </tr>
      <tr>
        <td><strong>Mês 05</strong></td>
        <td>Alvenarias de Vedação, Platibandas e Cobertura Sanduíche</td>
        <td class="text-right">18.00%</td>
        <td class="text-right" style="color: #E0531A; font-weight: bold;">54.00%</td>
        <td class="text-right">R$ 123.777,00</td>
        <td class="text-right">R$ 371.331,00</td>
      </tr>
      <tr>
        <td><strong>Mês 06</strong></td>
        <td>Instalações Hidráulicas, Esgoto, Conduítes e Fiação Elétrica</td>
        <td class="text-right">16.00%</td>
        <td class="text-right" style="color: #E0531A; font-weight: bold;">70.00%</td>
        <td class="text-right">R$ 110.024,00</td>
        <td class="text-right">R$ 481.355,00</td>
      </tr>
      <tr>
        <td><strong>Mês 07</strong></td>
        <td>Chapisco, Reboco Paulista e Regularização de Contrapisos</td>
        <td class="text-right">13.00%</td>
        <td class="text-right" style="color: #E0531A; font-weight: bold;">83.00%</td>
        <td class="text-right">R$ 89.394,50</td>
        <td class="text-right">R$ 570.749,50</td>
      </tr>
      <tr>
        <td><strong>Mês 08</strong></td>
        <td>Assentamento de Porcelanatos 84x84 cm e Esquadrias Alumínio</td>
        <td class="text-right">9.00%</td>
        <td class="text-right" style="color: #E0531A; font-weight: bold;">92.00%</td>
        <td class="text-right">R$ 61.888,50</td>
        <td class="text-right">R$ 632.638,00</td>
      </tr>
      <tr>
        <td><strong>Mês 09</strong></td>
        <td>Pintura Acrílica Acetinada, Bancadas Granito e Louças/Metais</td>
        <td class="text-right">5.50%</td>
        <td class="text-right" style="color: #E0531A; font-weight: bold;">97.50%</td>
        <td class="text-right">R$ 37.820,75</td>
        <td class="text-right">R$ 670.458,75</td>
      </tr>
      <tr>
        <td><strong>Mês 10</strong></td>
        <td>Limpeza Fina Pós-Obra, Testes Finais, Vistoria e Entrega</td>
        <td class="text-right">2.50%</td>
        <td class="text-right" style="color: #E0531A; font-weight: bold;">100.00%</td>
        <td class="text-right">R$ 17.191,25</td>
        <td class="text-right"><strong>R$ 687.650,00</strong></td>
      </tr>
    </tbody>
  </table>

  <!-- SEÇÃO 6: CONDIÇÕES COMERCIAIS E GARANTIAS -->
  <div class="section-title">7. Condições Comerciais & Garantias Legais</div>
  <div style="font-size: 8pt; color: #334155; line-height: 1.45; background: #F8FAFC; border: 1px solid #E2E8F0; border-radius: 6px; padding: 10px 14px;">
    • <strong>Forma de Pagamento:</strong> Sinal de 20% no ato da assinatura contratual e o saldo remanescente dividido conforme medições mensais de avanço físico homologadas pelo responsável técnico.<br>
    • <strong>Prazo de Execução:</strong> 10 (dez) meses corridos a contar da emissão do Alvará de Construção e liberação do canteiro.<br>
    • <strong>Garantia Quinquenal:</strong> 5 (cinco) anos para solidez e segurança estrutural (Código Civil Brasileiro, Art. 618) e conformidade integral com a NBR 15575 (Desempenho de Edificações Habitacionais).<br>
    • <strong>Reajuste Contratual:</strong> Em caso de prorrogação decorrente de alterações de projeto solicitadas pelo contratante, aplicação do INCC (FGV).<br>
    • <strong>Foro de Eleição:</strong> Comarca de Tangará da Serra, Estado de Mato Grosso.
  </div>

  <!-- ASSINATURAS -->
  <div class="signatures">
    <div class="sig-block">
      <div class="sig-line"></div>
      <div class="sig-name">GUIMARÃES CONSTRUTORA LTDA.</div>
      <div class="sig-sub">Eng. Civil Rodrigo Guimarães · CREA-MT 120448/D<br>Responsável Técnico / Contratada</div>
    </div>
    <div class="sig-block">
      <div class="sig-line"></div>
      <div class="sig-name">DR. RODRIGO RIBEIRO GONÇALVES</div>
      <div class="sig-sub">CPF 024.***.***-**<br>Contratante / Proprietário</div>
    </div>
  </div>

</body>
</html>
"""

html_path = "/home/ubuntu/srguimaraes/docs/propostas/orcamento_executivo_padrao.html"
pdf_path = "/home/ubuntu/srguimaraes/docs/propostas/ORCAMENTO_EXECUTIVO_PROPOSTA_GUIMARAES_PADRAO.pdf"

os.makedirs(os.path.dirname(html_path), exist_ok=True)
with open(html_path, "w", encoding="utf-8") as f:
    f.write(html_content)

print("HTML gerado com sucesso. Convertendo para PDF com WeasyPrint...")
weasyprint.HTML(html_path).write_pdf(pdf_path)
print(f"Sucesso! PDF executivo gerado em: {pdf_path}")
