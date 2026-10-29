import { useEffect, useState } from "react";

type Alerta = { nivel: "vermelho" | "amarelo" | "nenhum"; motivo: string; avaliadoEm: string; validoAte: string };
/** A validade é conferida também na tela; uma projeção antiga não mantém urgência ativa. */
export function alertaVermelhoAtivo(alerta: Alerta | undefined, agora: number) {
  return alerta?.nivel === "vermelho" && Date.parse(alerta.avaliadoEm) <= agora && Date.parse(alerta.validoAte) > agora;
}
export function useRelogioMercado() {
  const [agora, setAgora] = useState(Date.now);
  useEffect(() => {
    const id = setInterval(() => setAgora(Date.now()), 30000);
    return () => clearInterval(id);
  }, []);
  return agora;
}
export default function AlertaMercado({ alerta, agora }: { alerta?: Alerta; agora: number }) {
  if (!alerta || alerta.nivel === "nenhum") return null;
  const ativo = Date.parse(alerta.avaliadoEm) <= agora && Date.parse(alerta.validoAte) > agora;
  const vermelho = alertaVermelhoAtivo(alerta, agora);
  return (
    <aside className={vermelho ? "mercado-alerta-vermelho" : "grupo-ajuda"} aria-label="Prioridade da oportunidade">
      <strong>
        {!ativo
          ? "Sinal vencido · atualizar evidências"
          : vermelho
            ? "Alerta vermelho · revisão prioritária"
            : "Sinal de oportunidade · revisar"}
      </strong>
      <p>{alerta.motivo}</p>
      <p>
        Validade da análise: {new Date(alerta.validoAte).toLocaleString("pt-BR", { timeZone: "America/Cuiaba" })}. Preço
        anunciado, sem confirmação de transação. Nenhuma compra ou contato automático.
      </p>
    </aside>
  );
}
