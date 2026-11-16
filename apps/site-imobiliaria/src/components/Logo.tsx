import { useSite } from "../lib/marca";

/** Logo oficial da imobiliária (versão clara para fundos escuros). */
export function Logo({ claro = false }: { claro?: boolean }) {
  const site = useSite();
  const url = claro ? (site.marca.logoClaroUrl ?? site.marca.logoUrl) : site.marca.logoUrl;
  if (url) return <img className="logo-img" src={url} alt={site.marca.nome} width={329} height={100} />;
  return <span className={`logo-texto-simples ${claro ? "claro" : ""}`}>{site.marca.nome}</span>;
}
