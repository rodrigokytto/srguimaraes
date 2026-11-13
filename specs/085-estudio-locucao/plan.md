# Implementação

Reaproveitar o Gemini-TTS do Google Cloud, já usado pelo processador. Centralizar perfis, normalização e síntese na API. Limitar a prévia por empresa e entregá-la em WAV, sem gravar seu texto ou áudio. Entregar ao executor autenticado a locução correspondente à versão do trabalho, preservando o caminho anterior durante a transição.

Concentrar geração, conferência e aprovação no rodapé e manter o seletor de projetos. A geração salva primeiro o roteiro e usa a revisão retornada. O servidor recusa aprovação de filme desatualizado. Validar o catálogo e o isolamento, ensaiar a UI em tela móvel e conferir os áudios de exemplo.
