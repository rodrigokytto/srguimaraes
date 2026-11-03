import { criarCofre } from "./avisos-equipe.ts";

/** Escritas exigem segredo próprio. A chave antiga serve somente para leitura do legado. */
export function criarCofreCertificado(config: {
  segredo?: string;
  chaveId?: string;
  segredoLegado?: string;
  anteriores?: Readonly<Record<string, string>>;
}) {
  const id = config.chaveId ?? "certificado-v1";
  if (!/^[a-zA-Z0-9_-]{1,80}$/.test(id)) throw Error("Identificador de chave do cofre inválido.");
  const atual = criarCofre(
    config.segredo && config.segredo.length >= 32 ? config.segredo : undefined,
    "certificado-icp",
  );
  return {
    disponivel: atual.disponivel,
    cifrar(texto: string) {
      if (!atual.disponivel) throw Error("Configure o segredo próprio do cofre antes de enviar certificados.");
      return `k1:${id}:${atual.cifrar(texto)}`;
    },
    decifrar(valor: string) {
      if (!valor.startsWith("k1:")) return criarCofre(config.segredoLegado, "certificado-icp").decifrar(valor);
      const partes = /^k1:([a-zA-Z0-9_-]{1,80}):(.+)$/.exec(valor);
      if (!partes) throw Error("Formato do cofre inválido.");
      const [, chaveId, conteudo] = partes;
      const cofre = chaveId === id ? atual : criarCofre(config.anteriores?.[chaveId!], "certificado-icp");
      return cofre.decifrar(conteudo!);
    },
  };
}
