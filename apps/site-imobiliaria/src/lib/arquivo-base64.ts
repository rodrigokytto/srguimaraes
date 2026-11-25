/** Leitura de arquivo escolhido pela pessoa para envio à API. */

/** Conteúdo do arquivo em base64 (sem o prefixo data:). */
export function base64DoArquivo(arquivo: File): Promise<string> {
  return new Promise((ok, falha) => {
    const r = new FileReader();
    r.onload = () => ok(String(r.result).split(",")[1] ?? "");
    r.onerror = () => falha(new Error("Não foi possível ler o arquivo."));
    r.readAsDataURL(arquivo);
  });
}
