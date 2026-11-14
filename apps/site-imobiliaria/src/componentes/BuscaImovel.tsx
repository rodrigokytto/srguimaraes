import type { ComponentProps } from "react";
import { api, SITE } from "../lib/api";
import BuscaCadastro from "./BuscaCadastro";

const rotulo = (i: { codigo: string; titulo: string; cidade: string; bairro: string; status: string }) =>
  [i.codigo, i.titulo, i.bairro, i.cidade, i.status.replaceAll("_", " ")].filter(Boolean).join(" · ");
type Status = NonNullable<Parameters<typeof api.imobiliaria.admin.imoveis.opcoes.query>[0]["status"]>;
const filtros = { visita: ["publicado", "reservado"], proposta: ["publicado"] } satisfies Record<string, Status>;

const carregar = (porCodigo: boolean, status?: Status) => async (texto: string) =>
  (await api.imobiliaria.admin.imoveis.opcoes.query({ site: SITE, texto, status })).map((i) => ({
    valor: porCodigo ? i.codigo : i.id,
    rotulo: rotulo(i),
  }));
const acervo = carregar(false);
const codigos = carregar(true);
const visitas = carregar(true, filtros.visita);
const propostas = carregar(true, filtros.proposta);
const resolver = async (id: string) => {
  const { imovel } = await api.imobiliaria.admin.imoveis.obter.query({ site: SITE, id });
  return { valor: imovel.id, rotulo: rotulo(imovel) };
};

export default function BuscaImovel({
  porCodigo: usarCodigo,
  pedido,
  ...props
}: Omit<ComponentProps<typeof BuscaCadastro>, "carregar" | "resolver" | "opcoes"> & {
  porCodigo?: boolean;
  pedido?: "visita" | "proposta";
}) {
  return (
    <BuscaCadastro
      {...props}
      carregar={pedido === "proposta" ? propostas : pedido === "visita" ? visitas : usarCodigo ? codigos : acervo}
      resolver={usarCodigo ? undefined : resolver}
      dicaBusca="Código, título, bairro ou cidade"
      rotuloBusca={
        props.rotuloBusca ?? `Buscar ${props.rotulo.toLocaleLowerCase("pt-BR")} por código, título, bairro ou cidade`
      }
    />
  );
}
