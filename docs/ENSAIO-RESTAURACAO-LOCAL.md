# Ensaio de recuperação local — onda 0 / G05

O comando `pnpm test:prd` agora cria um backup lógico do banco temporário e o restaura em outro banco, no mesmo cluster local descartável. Nenhuma URL de produção é recebida para esta etapa: o próprio runner cria o socket privado e os dois nomes de banco. O cluster não escuta TCP. O backup e os dados temporários são removidos no encerramento.

Antes e depois, compara todas as tabelas de aplicação por quantidade e impressão ordenada dos registros, políticas RLS, flags de RLS obrigatório, proprietários, concessões e estado/configuração das sequências. Divergência encerra o ensaio com falha. O recibo contém apenas contagem, impressão SHA-256 e duração desta etapa, sem conteúdo dos registros.

Depois da restauração, o servidor compilado inicia com o papel restrito `plataforma_app` conectado à cópia recuperada. A prontidão e as jornadas de computador/celular executam sobre essa cópia. `--sem-navegador` valida apenas preparação, equivalência e prontidão; seu recibo não comprova jornadas de interface.

O recibo `output/producao/smoke-local.json` distingue `restauracaoLocal` e `portalDesktopCelular`. Uma falha preserva a saída de erro, encerra o servidor e limpa o cluster. Duração de dump/restauração local não é RTO de produção.

## O que este ensaio não comprova

- Restauração de um backup do Cloud SQL, PITR, retenção ou recuperação em outra região.
- Recuperação de arquivos do Cloud Storage, suas versões, chaves criptográficas ou configurações de infraestrutura.
- Tempo de recuperação ou perda máxima aceitável do serviço real.
- Login real de uma pessoa inscrita em MFA: os dados locais são fictícios e a inscrição de produção continua pessoal.

Para concluir G05, o operador de produção deve restaurar um backup identificado em destino isolado; registrar origem, destino, responsáveis, início/fim e corte temporal; conferir contagens e invariantes de negócio sem expor dados pessoais; comprovar permissões, arquivos e acesso às chaves; executar jornadas autorizadas; ensaiar retorno compatível e eliminar o destino conforme a política de retenção. Não restaurar sobre o banco ativo. O recibo dessa operação deve ser associado ao inventário de versão. Backup com estado SUCCESSFUL, isoladamente, não é ensaio de restauração.
