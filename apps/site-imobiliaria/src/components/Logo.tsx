import { useSite } from "../lib/marca";

/** Logo da imobiliária: imagem cadastrada ou a marca desenhada (casa com sorriso). */
export function Logo({ claro = false }: { claro?: boolean }) {
  const site = useSite();
  if (site.marca.logoUrl) return <img className="logo-img" src={site.marca.logoUrl} alt={site.marca.nome} />;
  const [primeira, ...resto] = site.marca.nomeCurto.split(" ");
  return (
    <span className={`logo ${claro ? "logo-claro" : ""}`} aria-label={site.marca.nome}>
      <svg viewBox="0 0 48 40" aria-hidden="true" className="logo-icone">
        <path d="M24 3 3 20h6v15a3 3 0 0 0 3 3h24a3 3 0 0 0 3-3V20h6z" fill="currentColor" />
        <path d="M16 25c4.5 5 11.5 5 16 0" fill="none" stroke="var(--logo-sorriso)" strokeWidth="3.6" strokeLinecap="round" />
        <rect x="33" y="6" width="5" height="9" rx="1" fill="currentColor" />
      </svg>
      <span className="logo-texto">
        <span className="logo-nome">
          {primeira?.toLowerCase()} {resto.join(" ").toLowerCase()}
        </span>
        <span className="logo-sub">imóveis</span>
      </span>
    </span>
  );
}
