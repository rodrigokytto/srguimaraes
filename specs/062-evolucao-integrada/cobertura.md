# Cobertura da evolução integrada — 31/10/2026

Esta matriz distingue implementação, reaproveitamento e dependências. Não representa ativação de todos os serviços externos nem homologação em aparelhos físicos.

| Item | Entrega e evidência | Limite ou próxima dependência |
|---|---|---|
| EV01 Versões e contagens | Base PR87/89 preservada; publicação deverá comparar revisão, imagem e contagens antes/depois. | Recibo da produção ainda pendente nesta versão do documento. |
| EV02 Eventos de busca | Identificador por evento, idempotência na chave persistida; buscas iguais distintas contam separadamente. Testes de memória, PostgreSQL e interface. | Eventos históricos não são reconstruídos. |
| EV03 Estimativa | Município, UF, situação e limite de 180 dias nos comparáveis; método de mediana explícito. Testes de exclusão e amostra insuficiente. | Estimativa de anúncios não comprova preço de transação. |
| EV04 CRM | Fluxo existente de pedidos, próxima ação, visita e vínculo de pessoa preservado; seleções privadas acrescentam retorno do cliente. | Não há envio externo implícito. |
| EV05 Mapa gerencial | Múltiplos tipos, finalidade, preços, dormitórios, período inclusive personalizado, camadas de oferta/demanda e comparação. | Período anterior fora da retenção aparece indisponível. |
| EV06 Vendas confirmadas | Histórico próprio do portal agregado por região/tipo, contratos deduplicados e imóveis distintos; valores dependem da permissão financeira. | Apenas contratos registrados e confirmados; ausência de acesso não vira zero. |
| EV07 Campanhas | Primeira/última campanha opcional na aba, expiração em 30 minutos, revogação e campos permitidos. Teste unitário e jornada em cinco formatos. | Sem identificação de pessoa, IP, URL completa ou localização. |
| EV08 Ficha pública | Melhorias da PR89 preservadas; aviso de arredondamento de área compatível sem apagar medidas. | Conteúdo depende do cadastro e da confirmação humana. |
| EV09 Projeções | Reconciliação existente do módulo Dados preservada. | Não foi executada recomposição remota sem diagnóstico; contagens de projeções e registros operacionais têm definições diferentes. |
| EV10 Campo/PWA | Testes automatizados de Android, iPhone e iPad nas duas orientações; corrigido transbordamento dos campos do atendimento. | Câmera, GPS, suspensão e armazenamento em aparelhos físicos continuam exigindo homologação física. |
| EV11 Qualidade | Pendências de qualidade entram na fila comercial com vínculo ao imóvel, permissões e histórico. | Fechar ação não aprova automaticamente a sugestão cadastral. |
| EV12 Fontes diárias | Coletores existentes preservam último resultado válido, concorrência e tratamento de falhas. | Agenda externa ativa e saúde real de cada fonte devem ser verificadas; bloqueios e contratos não são contornados. |
| EV13 Responsáveis | Atribuição manual versionada, distribuição por menor carga após prazo e equipe elegível; configuração desligada por padrão. Testes de pausa, idempotência e reconciliação. | Gestor deve escolher equipe e prazo; distribuição acontece na reavaliação, não é prometido cronômetro contínuo. |
| EV14 Seleção privada | Até 20 imóveis, segredo armazenado só como hash, validade, revogação, favoritos/recusa/interesse em visita e auditoria. Jornada completa sintética. | Link privado deve ser compartilhado pelo responsável; não inclui dados pessoais. |
| EV15 Documentos/OCR | Fluxo existente de extração, revisão, conflitos, antivírus e origem preservado; importação manual sem GPS agora explícita. | Arquivo sem GPS não recebe evidência de localização; OCR não confirma identidade nem dispensa revisão. |
| EV16 Mapa público | Consulta conjunto filtrado além da página, área visível, agrupamentos, todos os links do agrupamento e limite de 1.000 pontos. Teste de contrato e interface. | Coordenadas aproximadas; imóveis sem coordenadas permanecem na lista. |
| EV17 Origem geográfica | Não há coleta silenciosa de localização de visitantes. | Pendente fonte apropriada e definição de finalidade, precisão e retenção; não é possível fabricar mapa de origem. |
| EV18 Novidades | Cliente solicita/cancela novidades na seleção; preferência auditada e visível à equipe, invalidada ao expirar/revogar. | Motor de envio automático externo e canal/frequência não estão habilitados por esta entrega. |
| EV19 Vídeos | Reenvio em blocos existente mais retomada após recarregar ao selecionar o mesmo arquivo; metadados mínimos por aba, contexto e prazo. | Geração automática de miniaturas e versões leves de todos os vídeos permanece pendente. |
| EV20 Locação/financeiro | Contratos, cobranças, pagamentos e repasses existentes preservados; testes dos módulos e ensaio de produção local. | Serviços bancários/fiscais dependem das credenciais e contratos válidos já configurados. |
| EV21 Construtora | Nova reserva com prazo de 1 a 168 horas; vencida não pode ser aprovada; liberação explícita e auditada, sem duplicação. | Reservas antigas sem prazo não recebem prazo inventado. |
| EV22 Acessos | Permissões, tenant, empresa e auditoria verificados nos novos contratos. Sessões individuais existentes preservadas. | MFA foi identificado como evolução pendente; não foi apresentado como ativado. |
| EV23 Território | Camadas e referências IBGE/OSM existentes preservadas. | Novas bases locais exigem fonte, licença, data e cobertura verificadas. |
| EV24 Viabilidade | Simulador com premissas explícitas, cenários, fluxo mensal, VPL, resultado e necessidade de capital; sem gravação e sem decisão automática; mudar premissas invalida resultado e respostas atrasadas. | Não substitui estudo formal nem representa previsão de mercado. |

## Evidências disponíveis antes da publicação

- `pnpm verificar`: tipos e testes de todos os módulos, arquitetura (931 módulos e 3.184 dependências), licenças de 20 workspaces aprovados.
- Jornada de seleção e origem mais mapa gerencial: 20 testes aprovados em cinco formatos.
- Nova seleção: criação, respostas, autorização, isolamento, revogação e validade testados com dados exclusivamente fictícios.
- Verificação completa de PWA, diagnóstico, PostgreSQL local e CI registrada separadamente em `validacao.md` após execução.
- Varredura ampliada de exports acusa avisos preexistentes; o novo tipo público de seleção é necessário para emitir o contrato TypeScript do módulo e permanece exportado. Arquivo duplicado não versionado de outra entrega permanece intacto.
