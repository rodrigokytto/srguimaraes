import { describe, expect, it } from "vitest";
import { commitDoArtefato, identidadeDoArtefato, revisaoDoArtefato } from "./versao.ts";

describe("identidade do artefato", () => {
  it("usa o commit e a revisão do Cloud Run quando presentes", () => {
    const ambiente = {
      K_REVISION: "guimaraes-teste-00042-abc",
      RELEASE_SHA: "9f1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f708192",
    };
    expect(revisaoDoArtefato(ambiente)).toBe("guimaraes-teste-00042-abc");
    expect(commitDoArtefato(ambiente)).toBe("9f1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f708192");
    expect(identidadeDoArtefato(ambiente)).toBe("guimaraes-teste-00042-abc:9f1c2d3e4f5a6b7c8d9e0f1a2b3c4d5e6f708192");
  });

  it("usa o commit do Render quando não há RELEASE_SHA", () => {
    const ambiente = { RENDER: "true", RENDER_GIT_COMMIT: "f7674b0b0a0e9e783082d619799b72e24195e90b" };
    expect(revisaoDoArtefato(ambiente)).toBe("produção");
    expect(commitDoArtefato(ambiente)).toBe("f7674b0b0a0e9e783082d619799b72e24195e90b");
    expect(identidadeDoArtefato(ambiente)).toBe("produção:f7674b0b0a0e9e783082d619799b72e24195e90b");
  });

  it("ignora o RELEASE_SHA placeholder da imagem e prefere o commit do Render", () => {
    const ambiente = { RENDER: "true", RELEASE_SHA: "desconhecida", RENDER_GIT_COMMIT: "e2835345abc123" };
    expect(commitDoArtefato(ambiente)).toBe("e2835345abc123");
    expect(identidadeDoArtefato(ambiente)).toBe("produção:e2835345abc123");
    expect(commitDoArtefato({ RELEASE_SHA: "desconhecida" })).toBe("nao-informado");
  });

  it("cai em valores neutros fora das plataformas", () => {
    expect(revisaoDoArtefato({})).toBe("local");
    expect(commitDoArtefato({})).toBe("nao-informado");
    expect(identidadeDoArtefato({ RELEASE_SHA: "   " })).toBe("local:nao-informado");
  });
});
