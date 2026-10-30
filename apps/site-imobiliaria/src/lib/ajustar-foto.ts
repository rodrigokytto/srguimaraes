export type MargensFoto = { superior: number; inferior: number; esquerda: number; direita: number };
export function calcularRecorte(largura: number, altura: number, giro: number, m: MargensFoto) {
  if (
    ![largura, altura].every((n) => Number.isFinite(n) && n > 0) ||
    largura * altura > 36000000 ||
    ![0, 90, 180, 270].includes(giro) ||
    Object.values(m).some((n) => !Number.isFinite(n) || n < 0 || n > 30)
  )
    throw Error("Dimensões ou margens de recorte inválidas.");
  const larguraGirada = giro % 180 ? altura : largura,
    alturaGirada = giro % 180 ? largura : altura;
  const x = Math.floor((larguraGirada * m.esquerda) / 100),
    y = Math.floor((alturaGirada * m.superior) / 100),
    w = Math.floor((larguraGirada * (100 - m.esquerda - m.direita)) / 100),
    h = Math.floor((alturaGirada * (100 - m.superior - m.inferior)) / 100);
  if (Math.min(w, h) < 400 || Math.max(w, h) < 600)
    throw Error("O recorte deixa pouca resolução. Reduza as margens ou fotografe novamente.");
  return { larguraGirada, alturaGirada, x, y, largura: w, altura: h };
}
export async function ajustarFoto(original: File, giro: number, margens: MargensFoto): Promise<File> {
  const url = URL.createObjectURL(original),
    imagem = new Image();
  try {
    imagem.src = url;
    await imagem.decode();
    const r = calcularRecorte(imagem.naturalWidth, imagem.naturalHeight, giro, margens),
      girada = document.createElement("canvas");
    const escala = Math.min(1, 2400 / Math.max(r.larguraGirada, r.alturaGirada));
    if (Math.min(r.largura, r.altura) * escala < 400)
      throw Error("A imagem é muito estreita para leitura. Fotografe com o documento ocupando a tela.");
    girada.width = Math.round(r.larguraGirada * escala);
    girada.height = Math.round(r.alturaGirada * escala);
    const g = girada.getContext("2d");
    if (!g) throw Error("Não foi possível preparar a imagem.");
    g.fillStyle = "white";
    g.fillRect(0, 0, girada.width, girada.height);
    g.translate(girada.width / 2, girada.height / 2);
    g.rotate((giro * Math.PI) / 180);
    g.drawImage(
      imagem,
      (-imagem.naturalWidth * escala) / 2,
      (-imagem.naturalHeight * escala) / 2,
      imagem.naturalWidth * escala,
      imagem.naturalHeight * escala,
    );
    const recorte = document.createElement("canvas");
    recorte.width = Math.round(r.largura * escala);
    recorte.height = Math.round(r.altura * escala);
    const ctx = recorte.getContext("2d");
    if (!ctx) throw Error("Não foi possível recortar a imagem.");
    ctx.drawImage(
      girada,
      r.x * escala,
      r.y * escala,
      r.largura * escala,
      r.altura * escala,
      0,
      0,
      recorte.width,
      recorte.height,
    );
    const blob = await new Promise<Blob>((resolve, reject) =>
      recorte.toBlob(
        (b) => (b ? resolve(b) : reject(Error("Não foi possível gerar a cópia de leitura."))),
        "image/jpeg",
        0.92,
      ),
    );
    if (blob.size > 8 * 1024 * 1024) throw Error("A cópia ajustada ficou acima de 8 MB. Reduza a resolução da foto.");
    return new File([blob], original.name.replace(/\.[^.]+$/, "") + "-leitura.jpg", {
      type: "image/jpeg",
      lastModified: original.lastModified,
    });
  } finally {
    URL.revokeObjectURL(url);
  }
}
