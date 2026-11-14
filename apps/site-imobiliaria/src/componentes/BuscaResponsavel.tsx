import type { ComponentProps } from "react";
import BuscaCadastro from "./BuscaCadastro";

export default function BuscaResponsavel({
  equipe,
  anterior,
  ...props
}: Omit<ComponentProps<typeof BuscaCadastro>, "opcoes" | "carregar" | "resolver"> & {
  equipe: { id: string; nome: string }[];
  anterior?: string | null;
}) {
  const opcoes = equipe.map(({ id, nome }) => ({ valor: id, rotulo: nome }));
  if (anterior && !equipe.some((u) => u.id === anterior))
    opcoes.unshift({ valor: anterior, rotulo: "Responsável anterior" });
  return <BuscaCadastro {...props} opcoes={opcoes} />;
}
