/** Logs HTTP não recebem query, corpo, cabeçalhos nem IP de quem consulta. */
export function serializarRequisicao(req: { method?: string; url?: string }) {
  return { method: req.method, url: req.url?.split("?")[0] };
}
