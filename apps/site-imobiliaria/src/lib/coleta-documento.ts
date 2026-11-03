import type { api } from "./api";
export type ColetaDocumento = Parameters<typeof api.crm.fichas.anexarDocumento.mutate>[0]["coleta"];
export function obterLocalizacaoDocumento(): Promise<ColetaDocumento["localizacao"]> {
  if (!window.isSecureContext || !navigator.geolocation)
    return Promise.reject(Error("A localização exige HTTPS e um navegador com GPS/localização disponível."));
  return new Promise((resolve, reject) =>
    navigator.geolocation.getCurrentPosition(
      (p) => {
        const { latitude, longitude, accuracy } = p.coords;
        if (
          !Number.isFinite(latitude) ||
          !Number.isFinite(longitude) ||
          !Number.isFinite(accuracy) ||
          accuracy < 0 ||
          accuracy > 100000
        )
          return reject(Error("O aparelho não forneceu uma localização válida. Tente novamente."));
        // Algumas implementações WebKit retornam o timestamp em microssegundos.
        const instante = p.timestamp > 100_000_000_000_000 ? p.timestamp / 1000 : p.timestamp;
        if (!Number.isFinite(instante) || Math.abs(Date.now() - instante) > 5 * 60000)
          return reject(
            Error("O aparelho forneceu um horário de localização inválido. Confirme data e hora e tente novamente."),
          );
        resolve({ latitude, longitude, precisaoMetros: accuracy, obtidaEm: new Date(instante).toISOString() });
      },
      (e) =>
        reject(
          Error(
            e.code === 1
              ? "Localização negada. Autorize a localização deste site nas configurações do navegador para registrar o documento."
              : "Não foi possível obter a localização. Confira o sinal e tente novamente.",
          ),
        ),
      { enableHighAccuracy: true, timeout: 20000, maximumAge: 0 },
    ),
  );
}
export async function conferirArquivoColeta(arquivo: File, aceitarTexto = false): Promise<ColetaDocumento["imagem"]> {
  if (!arquivo.size || arquivo.size > 8 * 1024 * 1024) throw Error("Arquivo vazio ou acima de 8 MB.");
  if (aceitarTexto && /\.(txt|json)$/i.test(arquivo.name)) return undefined;
  if (arquivo.type === "application/pdf") return undefined; // O servidor abre o PDF e confere a estrutura antes de guardar.
  if (!["image/jpeg", "image/png"].includes(arquivo.type))
    throw Error("Use JPEG, PNG ou PDF. Para HEIC/HEIF, fotografe pela câmera do formulário ou exporte em JPEG/PDF.");
  const url = URL.createObjectURL(arquivo),
    imagem = new Image();
  try {
    imagem.src = url;
    await imagem.decode();
    const largura = imagem.naturalWidth,
      altura = imagem.naturalHeight;
    if (Math.min(largura, altura) < 400 || Math.max(largura, altura) < 600)
      throw Error("Imagem com resolução insuficiente. Fotografe novamente com o documento inteiro.");
    if (largura * altura > 36_000_000) throw Error("Use a resolução padrão da câmera, até 36 megapixels.");
    const canvas = document.createElement("canvas");
    canvas.width = 64;
    canvas.height = 64;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) throw Error("Não foi possível conferir a imagem neste navegador.");
    ctx.drawImage(imagem, 0, 0, 64, 64);
    const pixels = ctx.getImageData(0, 0, 64, 64).data;
    let soma = 0,
      soma2 = 0;
    for (let i = 0; i < pixels.length; i += 4) {
      const n = 0.2126 * pixels[i]! + 0.7152 * pixels[i + 1]! + 0.0722 * pixels[i + 2]!;
      soma += n;
      soma2 += n * n;
    }
    const brilhoMedio = soma / 4096,
      contraste = Math.sqrt(Math.max(0, soma2 / 4096 - brilhoMedio * brilhoMedio));
    return { largura, altura, brilhoMedio, contraste };
  } catch (e) {
    if (e instanceof Error && /resolução|padrão|navegador/.test(e.message)) throw e;
    throw Error("Imagem ilegível ou danificada. Fotografe novamente.");
  } finally {
    URL.revokeObjectURL(url);
  }
}
export type DocumentoParaFicha = {
  arquivo: File;
  coleta: ColetaDocumento;
  adicionais?: { arquivo: File; coleta: ColetaDocumento }[];
};
