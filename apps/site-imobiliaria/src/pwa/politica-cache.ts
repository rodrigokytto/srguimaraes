/** Lista fechada da construção. Rotas privadas, consultas e requisições autorizadas nunca entram no cache. */
export function podeGuardarEstatico(url: URL, origem: string, autorizada: boolean, arquivos: readonly string[]) {
  return url.origin === origem && !autorizada && !url.search && arquivos.includes(url.pathname);
}
