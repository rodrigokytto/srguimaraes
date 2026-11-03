# Empresa informada nas entradas documentais — onda 0 / G04

As entradas de upload, criação de dossiê, continuidade de numeração e abertura de captação pelo serviço verificam a empresa no serviço Core antes de gravar. Empresa recusada ou serviço de verificação ausente resulta em negação. A permissão de administrador não dispensa o pertencimento ao tenant.

O Core aceita uma identidade confirmada pelo adaptador operacional confiável sem exigir cadastro duplicado. Se o adaptador não confirmar, a consulta ao Core continua protegida por tenant. Não há autorização baseada apenas no UUID enviado pelo navegador.

Documentos legados sem empresa permanecem sem atribuição. Essa compatibilidade não significa autorização de acesso por empresa: escopo de cada operador, classificação dos legados e regras de leitura/exportação continuam pendentes e G04 permanece aberto. Serviços internos que recebem identidade já resolvida no servidor mantêm seus controles próprios.

A verificação inclui rejeição antes de arquivo, dossiê e evento; empresa autorizada; ausência do verificador; integração PostgreSQL com papel restrito e empresa de outro tenant/inexistente; captação de venda e locação em computador/celular. Armazenamento dos testes é fictício em memória; o teste não certifica recuperação do bucket real.
