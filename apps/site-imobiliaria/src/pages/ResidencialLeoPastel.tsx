import { VideosImovel } from "../components/VideosImovel";

const midia =
  "https://storage.googleapis.com/avd-uisa-sistema-vision-casanova-fotos/casanova/compartilhar/estudio";

export function ResidencialLeoPastel() {
  return (
    <div className="container">
      <h1>Residencial Léo Pastel</h1>
      <p>Perspectivas do projeto em Tangará da Serra, com narração de Marina.</p>
      <VideosImovel
        videos={[
          {
            titulo: "Vídeo principal · 23 segundos",
            url: `${midia}/c15b75cf-d96c-4dbe-bb26-e97641afce91/23s.mp4`,
            ordem: 0,
          },
          {
            titulo: "Versão completa · 47 segundos",
            url: `${midia}/9d8cd737-ae3d-4a00-bb63-32049d3d7a4e/47s.mp4`,
            ordem: 1,
          },
        ]}
      />
    </div>
  );
}
