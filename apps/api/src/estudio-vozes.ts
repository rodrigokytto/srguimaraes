import { z } from "zod";

export const vozesEstudio = {
  francisca: {
    nome: "Francisca · Acolhedora",
    genero: "feminino",
    locutor: "Sulafat",
    direcao: "Timbre caloroso e acolhedor.",
  },
  camila: {
    nome: "Camila · Dinâmica",
    genero: "feminino",
    locutor: "Aoede",
    direcao: "Timbre expressivo, leve e envolvente.",
  },
  antonio: {
    nome: "Antônio · Conversacional",
    genero: "masculino",
    locutor: "Puck",
    direcao: "Timbre seguro e amistoso, como numa visita guiada.",
  },
  ricardo: {
    nome: "Ricardo · Sereno",
    genero: "masculino",
    locutor: "Charon",
    direcao: "Timbre encorpado, calmo e profissional.",
  },
  "mato-grosso-feminina": {
    nome: "Marina · Mato Grosso",
    genero: "feminino",
    locutor: "Kore",
    direcao: "Timbre acolhedor e próximo.",
  },
  "mato-grosso-masculina": {
    nome: "Rafael · Mato Grosso",
    genero: "masculino",
    locutor: "Schedar",
    direcao: "Timbre firme e conversacional.",
  },
} as const;
export const vozEstudioSchema = z.enum(Object.keys(vozesEstudio) as (keyof typeof vozesEstudio)[]);
export const tomVozSchema = z.enum(["acolhedor", "elegante", "dinamico", "calmo"]);
export const velocidadeVozSchema = z.number().min(0.7).max(1.4);
export const previaLocucaoSchema = z.object({
  texto: z.string().trim().min(1).max(420),
  voz: vozEstudioSchema.default("francisca"),
  tom: tomVozSchema.optional(),
  velocidade: velocidadeVozSchema.default(1),
});
export type VozEstudio = keyof typeof vozesEstudio;
