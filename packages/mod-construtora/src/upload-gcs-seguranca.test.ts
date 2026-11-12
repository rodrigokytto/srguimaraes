import { afterEach, expect, it, vi } from "vitest";

const { assinar } = vi.hoisted(() => ({ assinar: vi.fn() }));
vi.mock("@google-cloud/storage", () => ({
  Storage: class {
    bucket() {
      return { file: (nome: string) => ({ getSignedUrl: (op: unknown) => assinar(nome, op) }) };
    }
  },
}));

import { ServicosGcpIntegrados as S } from "./servicos-gcp-integrados.ts";

const entrada = {
  nomeArquivo: "teste.pdf",
  tamanhoBytes: 123,
  tipoMime: "application/pdf",
  pastaDestino: "../outra-empresa",
};
afterEach(() => {
  vi.unstubAllEnvs();
  vi.clearAllMocks();
});
it("recusa ausência de configuração sem fabricar assinatura", async () => {
  vi.stubEnv("CONSTRUTORA_UPLOAD_BUCKET", "");
  expect(await S.gerarSignedUrlUploadGcs(entrada, "empresa-a")).toMatchObject({
    sucesso: false,
    urlUploadAssinada: "",
  });
  expect(assinar).not.toHaveBeenCalled();
});
it("usa SDK V4, objeto privado isolado, prazo e tamanho restritos", async () => {
  vi.stubEnv("CONSTRUTORA_UPLOAD_BUCKET", "bucket-teste");
  assinar.mockResolvedValue(["https://storage.googleapis.com/url-de-teste"]);
  const r = await S.gerarSignedUrlUploadGcs(entrada, "empresa-a");
  expect(r).toMatchObject({ sucesso: true, urlAcessoPublico: "", expiraEmSegundos: 900 });
  expect(assinar).toHaveBeenCalledWith(
    expect.stringMatching(/^quarentena\/empresa-a\/[^/]+\/teste.pdf$/),
    expect.objectContaining({
      version: "v4",
      action: "write",
      contentType: "application/pdf",
      extensionHeaders: { "content-length": "123", "x-goog-if-generation-match": "0" },
    }),
  );
});
it("falha de IAM não vira sucesso", async () => {
  vi.stubEnv("CONSTRUTORA_UPLOAD_BUCKET", "bucket-teste");
  assinar.mockRejectedValue(new Error("IAM"));
  expect(await S.gerarSignedUrlUploadGcs(entrada, "empresa-a")).toMatchObject({
    sucesso: false,
    urlUploadAssinada: "",
  });
});
it.each([0, -1, 1.5, 501 * 1024 * 1024])("rejeita tamanho %s", async (tamanhoBytes) => {
  vi.stubEnv("CONSTRUTORA_UPLOAD_BUCKET", "bucket-teste");
  expect(await S.gerarSignedUrlUploadGcs({ ...entrada, tamanhoBytes }, "empresa-a")).toMatchObject({ sucesso: false });
  expect(assinar).not.toHaveBeenCalled();
});
