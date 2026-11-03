/** Cota de IA por organização e instância, em memória e com expiração. A busca permanece disponível. */
export function criarLimiteDescoberta(agora = () => Date.now(), limite = 12, maximo = 10000) {
  const usos = new Map<string, { inicio: number; total: number }>();
  return (origem: string, quantidade = 1) => {
    const em = agora();
    for (const [chave, uso] of usos) if (em - uso.inicio >= 60000) usos.delete(chave);
    if (!Number.isInteger(quantidade) || quantidade < 1 || quantidade > limite) return false;
    const uso = usos.get(origem);
    if (!uso && usos.size >= maximo) return false;
    if ((uso?.total ?? 0) + quantidade > limite) return false;
    usos.set(origem, { inicio: uso?.inicio ?? em, total: (uso?.total ?? 0) + quantidade });
    return true;
  };
}
