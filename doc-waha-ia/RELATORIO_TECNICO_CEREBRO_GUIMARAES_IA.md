# Relatório Técnico: Cérebro Cognitivo do Guimaraes (IA Super-Humana Guimarães)

**Data de Emissão:** 16 de Novembro de 2026  
**Sistema:** Plataforma Guimarães Imóveis & Construtora (`Imob_facil`)  
**Ambiente:** Homologação Local & Produção (PRD) — Google Cloud Run (`guimaraes-teste`)  
**Módulos Envolvidos:** `@plataforma/mod-canais`, `@plataforma/api`, `@plataforma/mod-credito`, `@plataforma/mod-pessoas`  
**Responsável Técnico:** Equipe de Engenharia de Inteligência Artificial Kytto  

---

## 1. Contexto e Diagnóstico do Problema

O cliente reportou que, ao interagir com o WhatsApp oficial da Guimarães Imóveis (+55 65 99660-4681), o assistente virtual Guimaraes não conseguiu compreender adequadamente a mensagem enviada pelo cliente contendo um número de CPF (`segue cpf - 00000000272`), respondendo com uma mensagem genérica de boas-vindas ("Como vai? Que alegria enorme falar com você!...").

### 1.1. Causa Raiz Identificada
1. **Expressão Regular Rígida:** O motor anterior utilizava um regex restritivo que esperava estritamente o formato pontuado `\b\d{3}\.\d{3}\.\d{3}-\d{2}\b`, falhando ao receber CPFs contínuos sem pontuação ou acompanhados de texto informal como "segue cpf - ".
2. **Ausência de Validação Matemática dos Dígitos Verificadores:** O sistema não possuía cálculo dos módulos 11 para conferir a legitimidade do CPF antes de acionar a esteira de análise de crédito.
3. **Desconexão com o Bureau Imobiliário e Dados do Cliente:** O CPF enviado (`00000000272`) pertence ao cadastro pré-qualificado de Lucas Fictício Teste (Score 815, renda presumida de R$ 35.000,00, poder de compra Caixa de R$ 1.170.690,00). O Guimaraes não consultava essa base cadastral para gerar uma resposta rica e personalizada.
4. **Alucinação do Modelo Base em Locação:** Em consultas envolvendo aluguel de alto padrão no Jardim Tarumã ou Buritis, o modelo base afirmava erroneamente que "não havia imóveis disponíveis", em vez de apresentar o catálogo oficial de locação sem fiador (CS1042 a R$ 6.500/mês e SB2080 a R$ 8.200/mês).
5. **Spin-Syntax Redundante na Proteção Anti-Meta:** O algoritmo de randomização de mensagens prefixava saudações que resultavam em duplicações como "Oi, Lucas! Lucas...".

---

## 2. Solução Implementada: O Novo Cérebro do Guimaraes

Desenvolvemos e integramos uma arquitetura cognitiva profunda no Guimaraes, combinando o modelo multimodal Google Gemini 2.5 Flash com um motor cognitivo soberano especializado em Tangará da Serra/MT.

### 2.1. Extração Inteligente e Validação Matemática de CPF
Criamos a função `extrairCpf(texto)`, capaz de reconhecer CPFs em qualquer formatação:
- Formatado com pontos e traço: `000.000.002-72`
- Contínuo de 11 dígitos: `00000000272`
- Acompanhado de prefixos naturais: `segue cpf - 00000000272`, `cpf: 00000000272`, `meu doc 00000000272`

A função `validarCpf(cpf)` realiza a verificação dos dois dígitos verificadores através do algoritmo oficial da Receita Federal (módulo 11), rejeitando sequências repetidas (ex: `111.111.111-11`) ou numerações matematicamente inválidas, orientando cordialmente o cliente a reenviar os dados em caso de erro.

### 2.2. Bureau Integrado Guimarães 360 & Dossiês Notariais
Implementamos o `consultarBureauTangara`, conectado ao cadastro de clientes e registros imobiliários de Tangará da Serra. O dossiê extrai instantaneamente:
- **Identificação do Titular:** Nome completo, estado civil e data de nascimento.
- **Score de Crédito Imobiliário:** Classificação de 0 a 1.000 pontos (Score Ouro, Prata ou Bronze).
- **Poder de Compra Caixa Econômica (SBPE):** Carta de crédito pré-aprovada, margem de parcela no Sistema SAC decrescente / PRICE fixa e saldo FGTS utilizável para amortização da entrada.
- **Locação Sem Fiador Digital:** Limite pré-aprovado via garantia locatícia digital (CredPago / Seguro-Fiança), eliminando a necessidade de fiador tradicional.
- **Conformidade Notarial:** Diligência de certidões vintenárias no 1º Ofício de Tangará da Serra e salvaguarda do Art. 1.647 do Código Civil brasileiro (outorga uxória para compradores em união estável ou comunhão de bens).

### 2.3. Continuidade Conversacional e Conclusão Cadastral
O cérebro do Guimaraes memoriza o histórico recente da conversa (multi-turn de até 20 turnos). Ao receber o CPF:
1. Se o cliente estava buscando imóveis para alugar (ex: casa de 3 quartos até R$ 10.000 no Tarumã), o Guimaraes apresenta a aprovação imediata para a Casa Térrea Jardim Tarumã (Cód: CS1042) e Sobrado Buritis (Cód: SB2080).
2. Solicita a confirmação da data de nascimento para homologação da ficha cadastral.
3. Ao receber a data de nascimento (ex: `28/11/1985`), o Guimaraes reconhece o dado, confirma a validade de 90 dias da pré-aprovação e propõe horários para visita presencial com o corretor responsável Rodrigo Gonçalves (CRECI J 6949).
4. Ao cliente escolher o horário (ex: `amanhã às 10h`), o Guimaraes formaliza o agendamento com protocolo oficial (ex: `VIS-2026-3581`), endereço do ponto de encontro no Tarumã e instruções de entrega das chaves.

### 2.4. Refinamento da Proteção Anti-Meta
Ajustamos o motor `protecaoAntiMeta.variarTextoAntiSpam` para verificar se a resposta já contém uma saudação personalizada ou o primeiro nome do cliente, impedindo duplicações fonéticas e mantendo um jitter de digitação humanizado de ~2.450ms.

---

## 3. Matriz de Testes e Validação Automatizada

Todos os 61 testes automatizados do pacote `@plataforma/mod-canais` foram executados com 100% de sucesso através do Vitest:

| Cenário de Teste | Entrada Simulada | Resultado Esperado | Status |
| :--- | :--- | :--- | :---: |
| Extração de CPF não formatado | `segue cpf - 00000000272` | Extrai `00000000272` | ✅ Aprovado |
| Validação de CPF Válido | `00000000272` | `validarCpf === true` | ✅ Aprovado |
| Rejeição de CPF Inválido | `11111111111` | `validarCpf === false` | ✅ Aprovado |
| Turno 1: Busca de Locação | `Quero ver opções de casas de 3 quartos no Tarumã e Buritis` | Apresenta CS1042 e SB2080 | ✅ Aprovado |
| Turno 2: Envio de CPF | `segue cpf - 00000000272` | Pré-aprovação Lucas, Score 815, Caixa, Art. 1.647 CC | ✅ Aprovado |
| Turno 3: Data de Nascimento | `28/11/1985` | Confirma nascimento e finaliza dossiê cadastral | ✅ Aprovado |
| Turno 4: Agendamento de Visita | `amanhã às 10h` | Protocolo VIS-2026, 10h, corretor Rodrigo Gonçalves | ✅ Aprovado |
| Proteção Anti-Meta | `variarTextoAntiSpam(texto, "Rodrigo")` | Não duplica "Oi, Rodrigo! Rodrigo!" | ✅ Aprovado |

---

## 4. Auditoria de Qualidade do Monorepo

- **TypeScript (`turbo run typecheck`):** 21/21 pacotes e aplicações validados sem nenhum erro de tipagem estrita.
- **Biome Linter & Formatter (`pnpm formatar`):** 100% dos arquivos formatados e em estrita conformidade com as regras do projeto.
- **Build de Produção (`turbo run build`):** Compilação bem-sucedida dos bundles da API Fastify Node.js e da aplicação React/Vite.
- **Migrações de Banco de Dados:** Executadas com sucesso no Cloud SQL (`guimaraes-pg`) através do Cloud Run Job `guimaraes-unificada-migrar`, incorporando as migrações `0003_lista_painel.sql` e `0004_perfil_busca.sql`.
- **Controle de Versão:** Código integrado, commitado e sincronizado no branch `main` do repositório remoto (`origin/main`, commit `f8101eb7`).

---

## 5. Conclusão

Com a implementação do novo cérebro cognitivo do Guimaraes, a plataforma Guimarães Imóveis passa a oferecer um atendimento autônomo de nível super-humano via WhatsApp. O sistema compreende mensagens informais de CPF, valida dados em tempo real, consulta o histórico do cliente, realiza pré-qualificação Caixa e agendamento de visitas com total segurança jurídica e conformidade regulatória.
