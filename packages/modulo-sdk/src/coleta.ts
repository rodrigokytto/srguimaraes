import { z } from "zod";
/** Declaração do dispositivo, não atestado de presença ou autenticidade. Nunca registrar coordenadas em log/URL. */
export const coletaDocumentoSchema = z
  .object({
    origem: z.enum(["camera", "arquivo"]),
    localizacao: z
      .object({
        latitude: z.number().finite().min(-90).max(90),
        longitude: z.number().finite().min(-180).max(180),
        precisaoMetros: z.number().finite().min(0).max(100000),
        obtidaEm: z.string().datetime({ offset: true }),
      })
      .strict(),
    imagem: z
      .object({
        largura: z.number().int().positive().max(30000),
        altura: z.number().int().positive().max(30000),
        brilhoMedio: z.number().min(0).max(255),
        contraste: z.number().min(0).max(255),
      })
      .strict()
      .optional(),
  })
  .strict();
export type ColetaDocumento = z.infer<typeof coletaDocumentoSchema>;
export function validarColetaDocumento(entrada: unknown, agora = new Date()): ColetaDocumento {
  const coleta = coletaDocumentoSchema.parse(entrada);
  const idade = agora.getTime() - Date.parse(coleta.localizacao.obtidaEm);
  if (idade < -5 * 60000 || idade > 24 * 60 * 60000)
    throw Error("Localização fora do prazo de coleta. Confirme a localização e selecione o documento novamente.");
  return coleta;
}
