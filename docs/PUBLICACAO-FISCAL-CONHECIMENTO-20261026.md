# Publicação integrada — fiscal e conhecimento — 26/10/2026

## Base e preservação

Base exata que atendia o domínio: commit `4f4a0a65bdf0c56c69ebbdab2131782ee4230af8`, revisão `guimaraes-teste-00146-duh`, imagem `sha256:81f72d25cdd860d499ddadb393265bce9a2cd223d1e100e7a3a85b9511a517ff`.
A cópia inicial de desenvolvimento estava atrás dos módulos publicados. A entrega foi conciliada em pasta isolada sobre essa base. CRM, construtora, mercados, canais, ótica, crédito, portal e o painel atual de IA são preservados.

## Funcionalidades desta entrega

- Recibos: cadastro canônico, preenchimento de pagador, confirmação de pagamento, numeração, PDF, histórico e cancelamento.
- Automação: vínculo explícito entre cliente do portal e cadastro; pagamentos liquidados geram recibos sem duplicação; corte de data e perfil por empresa; estorno impede novo envio.
- NFS-e: rascunhos, classificação de serviço, processamento pelo adaptador Focus, homologação e trava própria para produção; anexos PDF/XML de origens permitidas.
- E-mail: caixa de saída persistente, destinatário conferido, SMTP com TLS e opção Resend via HTTP, confirmação assinada, estados de entrega e reenvio controlado. Sem remetente/configuração não há entrega externa.
- Documentos adicionais: PDF com destinatário do cadastro, revisão e entrada na fila de entrega.
- Base de conhecimento: cadastro de texto já extraído, páginas, versões, aprovação, retirada e pesquisa em português no PostgreSQL; cada resultado mostra fonte, página e versão. Acesso por tenant, empresa e permissão, incluindo conteúdo restrito; consulta enviada por POST e resposta sem cache.
- Dependências: Drizzle 0.45.2 e React Router 7.18.2; auditoria de produção sem vulnerabilidades conhecidas na conferência local.

## Limites concretos

A publicação não equivale à homologação fiscal municipal. O ambiente consultado não possui credenciais de emissão Focus nem remetente fiscal de e-mail. Nenhuma nota ou mensagem real é emitida como teste desta entrega. O processamento periódico fiscal depende de ativação explícita depois de configurar perfil, cadastros, contatos e fornecedor.

Não inclui NF-e/NFC-e, OCR automático de PDF, extração binária de documentos ou respostas generativas automáticas baseadas nos documentos. O mecanismo entrega trechos verificáveis. Projetos públicos pesquisados permanecem candidatos quando ainda não integrados; nenhum é declarado funcional por mera inclusão na pesquisa.

O Cérebro publicado já possui governança, instruções, avaliações e registros persistentes próprios. Esta publicação preserva seu contrato e suas telas. A substituição integral desse contrato pela memória experimental da cópia antiga não foi aplicada, para não remover a governança já publicada; a pesquisa documental nova usa persistência própria no mesmo módulo.

## Banco e implantação

Somente nova migration `ia/0003_pesquisa_documental.sql`, que cria índice parcial de busca textual. As migrations anteriores são preservadas byte a byte. O runtime mantém papel restrito, sem DDL ou bypass de RLS; migration executada pelo job existente com credencial própria, após backup. Publicação candidata precede promoção de tráfego. Reversão usa a revisão anterior; o índice aditivo não exige desfazer dados.

## Validações locais

- Verificação geral: 40 tarefas; arquitetura sem violações; licenças de 20 workspaces.
- Build do site e API.
- Perfil real de produção: migrations, bootstrap preservando configuração, papel restrito e 62 jornadas aprovadas em computador/celular; quatro casos condicionais não executados.
- Fiscal com PostgreSQL real: seis jornadas aprovadas.
- Conhecimento: duas jornadas aprovadas; três testes PostgreSQL nativo para busca, isolamento e identificadores SQL.
- Construção em nuvem: smoke da imagem, scanner de vulnerabilidades e inventário de componentes antes da publicação. Resultado e identificadores registrados no manifesto de liberação ao concluir.

## Conciliação da publicação paralela

Antes da promoção, a proteção por revisão detectou a atualização `guimaraes-teste-00150-fax`, commit `d2d654256e05d9bef811194c9fa9a0f040ab86b3`. A promoção foi impedida sem alterar o tráfego. Os 20 arquivos dessa atualização foram incorporados: acompanhamento regional, novas coletas, inteligência da construtora e testes correspondentes. Nenhuma migration adicional. A revisão de reversão passa a ser `guimaraes-teste-00150-fax`. A imagem final é novamente construída e examinada sobre essa conciliação.
