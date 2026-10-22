# feat(grupo): integrar portal, operações e preparação de produção

## O que muda

Clientes passam a consultar contratos, documentos privados, cobranças, repasses, extratos e atendimento em conta própria. A equipe gerencia o portal e pode emitir cobrança Asaas com reserva persistida: um timeout deixa o resultado em conferência, e a repetição consulta a referência sem enviar outra emissão. Crédito continua como simulação e acompanhamento, sujeito à decisão da instituição.

A consolidação mantém a ótica e as oportunidades mais recentes da branch do Cérebro, integra o agendamento/conclusão de próximas ações do Claude (`e50cc5f`) e acrescenta a operação da construtora. Correções impedem vínculos entre empresas, custos repetidos e evento duplicado ao aprovar novamente uma medição. Receita oftalmológica continua isolada, sem permissão automática ao administrador do grupo.

O perfil de produção exige persistência, migrações prévias e usuário de banco restrito. Migração, bootstrap e permissões são executáveis separados; imagem, candidato sem tráfego, promoção e retorno ficam preparados em etapas próprias. A branch é independente e não substitui as pastas de trabalho dos outros agentes.

Especificações: `008-portal-cliente-bancos`, `009-preparacao-producao` e `010-consolidacao-e-cobrancas`. Situação atual: `docs/CONTINUACAO-PRODUCAO.md`.

## Como foi testado

- [x] `pnpm verificar`: 303 testes, tipos, arquitetura e licenças em 17 workspaces.
- [x] PostgreSQL real local: cinco testes, com papel restrito, isolamento, concorrência, persistência, rollback e recuperação da emissão incerta.
- [x] Playwright: seis jornadas do portal/gestão/construtora em modo de produção e seis do site, computador/celular.
- [x] Bootstrap repetido preserva configuração e acesso existentes.
- [x] Plano de produção: dois testes; Biome nos arquivos alterados; Knip.
- [x] Quatro testes dependentes de Docker executados no CI; 307 testes gerais aprovados.
- [x] CI remoto, imagem real com PostgreSQL descartável, Trivy e SBOM aprovados.
- [ ] Candidato de produção depende de destino/base próprios e validação posterior do responsável.

## Cuidados

- [x] Persistência por tenant; schemas próprios e RLS.
- [x] Nenhuma cobrança ou transferência bancária real feita; segredos não incluídos na proposta.
- [x] Emissão em produção exige conta/cliente do provedor e homologação com opt-in da conexão.
- [x] Banco, serviço, tag e tráfego da frente paralela preservados.
- [ ] Revisão humana do diff antes de aprovar/mesclar.

O envio foi autorizado pelo usuário. Proposta publicada no PR #9; imagem imutável e evidências em `docs/LIBERACAO-IMAGEM-20261021.md`. Nenhum merge ou mudança de banco/tráfego foi executado. Revisão por IA permanece pendente por credencial inválida; revisão humana também é necessária. Outros bancos e pagamentos externos continuam exigindo conectores, contratos e homologação.
