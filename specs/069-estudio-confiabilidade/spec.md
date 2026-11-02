# Estúdio — fidelidade da prévia e segurança das edições

Base publicada DD3. A frente de MFA e fiscal é independente; integração/publicação deve preservar o HEAD consolidado mais recente e suas proteções. Não habilitar provedores, publicar nas redes ou executar geração paga como parte desta correção.

## Falhas confirmadas
- Após carregar uma exportação e escolher outro projeto, a URL temporária do vídeo anterior permanecia no player. Reproduzido na interface real sem alterar projetos.
- O Estúdio só protegia fechamento/recarregamento da aba. Navegação interna e comentários em rascunho não participavam da proteção comum de edições.
- O caminho GPU de servidor dependia da configuração de dois conectores exclusivos do caminho pelo navegador, podendo bloquear uma capacidade independente já disponível.
- Um teste de conciliação dependia da data real: após 01/11, esperava cobrança aberta apesar de ela estar vencida. A correção fixa o relógio da fixture; produto financeiro inalterado.

## Entrega
1. Vincular a prévia ao projeto e ao identificador da exportação; ocultar/revogar ao trocar; cancelar leitura pendente.
2. Limpar comentário, consentimento, revisão visual e execução da prévia ao trocar de projeto.
3. Integrar roteiro, comentário e composição local à proteção comum de navegação. Interromper somente o processamento local ao sair; pedidos já enviados ao servidor continuam com sua política vigente.
4. Descartar edições explicitamente após confirmação e somente limpar o rascunho depois que a leitura da versão salva terminar com sucesso.
5. Diferenciar revisão da última exportação do roteiro em edição; preservar títulos atualizados no seletor.
6. Considerar a GPU do servidor independente dos conectores do navegador.
7. Adicionar ao CI oito casos dirigidos em computador/celular: exportação H264 real e troca de projeto, rascunhos/comentários, dois motores e produção GPU simulada no servidor. Não representa execução de modelos GPU reais nem ativação social.

## Aceite
Tipos/testes, Biome, arquitetura e licenças aprovados. Regressões de identidade da prévia e disponibilidade da GPU. Conferência visual local com dados fictícios. CI do SHA exato; incorporação sem perder MFA/fiscal; revisão e candidata pelo único publicador antes de produção. Nenhuma migration ou dependência nova de produto.
