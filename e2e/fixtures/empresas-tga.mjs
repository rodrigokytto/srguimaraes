// Exclusivo de testes locais: sem acesso a dados reais ou a produção.
const original = globalThis.fetch;
globalThis.fetch = async (input, init) => {
  const u = new URL(typeof input === "string" ? input : input instanceof URL ? input.href : input.url);
  if (u.hostname !== "minhareceita.org") return original(input, init);
  if (u.pathname === "/updated") return Response.json({ message: new Date().toISOString().slice(0, 7) });
  if (u.searchParams.get("municipio") !== "5107958") return new Response("", { status: 400 });
  return Response.json({
    data: [
      {
        cnpj: "11222333000181",
        razao_social: "Empresa Fictícia de Prospecção LTDA",
        codigo_municipio_ibge: 5107958,
        municipio: "TANGARA DA SERRA",
        uf: "MT",
        cnae_fiscal: 4120400,
        cnae_fiscal_descricao: "Construção de edifícios",
        situacao_cadastral: 2,
        data_inicio_atividade: "2020-01-01",
        bairro: "Centro",
        email: "descartar",
        qsa: [{ cpf: "descartar" }],
      },
    ],
  });
};
