// Contas de demonstração descontinuadas. Use novos acessos nominais para a revisão.
const loginsLegados = new Set(["corretor.apple@casanova.com.br", "cliente.apple@casanova.com.br"]);

export function contaAppleLegada(login: string) {
  return loginsLegados.has(login.trim().toLowerCase());
}
