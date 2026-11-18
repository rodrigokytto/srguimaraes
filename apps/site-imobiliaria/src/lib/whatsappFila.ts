const ROTA_FILA_WHATSAPP = "/plataforma/whatsapp-fila";

/**
 * Evita que um telefone seja usado como identificador de conversa na URL.
 * IDs opacos podem conter letras, hífens ou outros separadores; valores
 * compostos somente por caracteres de telefone e 10+ dígitos são recusados.
 */
function pareceTelefone(valor: string): boolean {
  const somenteCaracteresDeTelefone = /^[+\d\s().-]+$/.test(valor);
  const quantidadeDeDigitos = valor.replace(/\D/g, "").length;
  return somenteCaracteresDeTelefone && quantidadeDeDigitos >= 10;
}

/**
 * Gera a rota do atendimento interno da Resolve.
 * O identificador opcional é o ID opaco da OS usado para localizar a
 * conversa Resolve — nunca o telefone do cliente.
 */
export function gerarRotaAtendimentoResolve(identificadorConversa?: string): string {
  const parametros = new URLSearchParams({ empresa: "resolve" });
  const identificador = identificadorConversa?.trim();

  if (identificador && !pareceTelefone(identificador)) {
    parametros.set("osId", identificador);
  }

  return `${ROTA_FILA_WHATSAPP}?${parametros.toString()}`;
}
