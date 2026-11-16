import { Home } from "lucide-react";
import { useState } from "react";

/** Foto do imóvel com carregamento preguiçoso e uma capa neutra quando falta ou falha. */
export function Foto({
  src,
  alt,
  prioridade = false,
  className = "",
}: {
  src?: string;
  alt: string;
  prioridade?: boolean;
  className?: string;
}) {
  const [falhou, setFalhou] = useState(false);
  if (!src || falhou) {
    return (
      <div className={`foto foto-vazia ${className}`} role="img" aria-label={`${alt} (foto em breve)`}>
        <Home aria-hidden="true" />
        <span>Fotos em breve</span>
      </div>
    );
  }
  return (
    <img
      className={`foto ${className}`}
      src={src}
      alt={alt}
      loading={prioridade ? "eager" : "lazy"}
      decoding="async"
      onError={() => setFalhou(true)}
    />
  );
}
