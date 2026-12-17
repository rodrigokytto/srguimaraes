import { fakerPT_BR as faker } from "@faker-js/faker";
import { RegistrosMemoria } from "@plataforma/db";
import {
  BarramentoMemoria,
  type ContextoPlataforma,
  NOME_SERVICO_ASSINATURA_CONTRATOS,
  RegistroServicos,
  type ServicoAssinaturaCaptacao,
  type ServicoAssinaturaContratos,
} from "@plataforma/modulo-sdk";
import { PDFDocument } from "pdf-lib";
import { describe, expect, it, vi } from "vitest";
import {
  ArmazenamentoMemoria,
  carregarCertificado,
  criarExtratorVisao,
  criarModuloDocumentos,
  type DependenciasAssinatura,
  gerarCertificadoTeste,
  instrucaoLeitura,
  PERMISSOES_DOCUMENTOS,
  sha256,
  verificarCadeia,
} from "./index.ts";

const T = "00000000-0000-4000-8000-000000000001";
const TUDO = [...PERMISSOES_DOCUMENTOS];
function gerarCpf(): string {
  const n = Array.from({ length: 9 }, () => faker.number.int({ min: 0, max: 9 }));
  if (new Set(n).size === 1) n[0] = ((n[0] ?? 0) + 1) % 10;
  const dv = (b: number[]) => {
    const r = (b.reduce((s, d, i) => s + d * (b.length + 1 - i), 0) * 10) % 11;
    return r === 10 ? 0 : r;
  };
  const d1 = dv(n);
  return [...n, d1, dv([...n, d1])].join("");
}
const SENHA_CERT = faker.string.alphanumeric(12);
const CERT = gerarCertificadoTeste("Imobiliária de Teste", SENHA_CERT);

function montar(
  opcoes: { certificado?: boolean; email?: boolean; carimbar?: DependenciasAssinatura["carimbarPdfFinal"] } = {},
) {
  const emails: { para: string; texto: string }[] = [];
  let relogio = new Date("2026-10-29T15:00:00Z");
  const armazenamento = new ArmazenamentoMemoria();
  const repositorio = new RegistrosMemoria();
  const m = criarModuloDocumentos({
    repositorio,
    armazenamento,
    agora: () => relogio,
    imobiliaria: { nome: "Imobiliária de Teste", creci: "CRECI J 0000" },
    assinatura: {
      pimenta: "pimenta-de-teste",
      carimbarPdfFinal: opcoes.carimbar,
      urlPublica: async () => "https://imobiliaria.teste",
      certificado: opcoes.certificado ? () => carregarCertificado(CERT, SENHA_CERT) : undefined,
      enviarEmail: opcoes.email
        ? async (_t, para, _a, texto) => {
            emails.push({ para, texto });
          }
        : undefined,
      emissor: async () => "Imobiliária de Teste",
    },
  });
  const ctx: ContextoPlataforma = {
    tenantId: T,
    usuarioId: "corretor-1",
    permissoes: new Set(TUDO),
    db: null,
    eventos: new BarramentoMemoria(),
    servicos: new RegistroServicos(),
  };
  const c = m.router.createCaller(ctx);
  const publico = m.assinaturas;
  if (!publico) throw new Error("assinatura não ligada");
  return {
    m,
    ctx,
    c,
    publico,
    emails,
    armazenamento,
    repositorio,
    avancar: (ms: number) => (relogio = new Date(relogio.getTime() + ms)),
  };
}
const tokenDe = (link: string) => link.split("/assinar/")[1] ?? "";
const rede = { ip: "203.0.113.10", navegador: "Teste" };

it("texto avulso só gera PDF final após o aceite individual de todos os signatários", async () => {
  const { c, publico } = montar({ certificado: true });
  const signatarios = ["Contratante de teste", "Contratada de teste"].map((nome) => ({
    nome,
    cpf: gerarCpf(),
    papel: nome,
    canal: "presencial" as const,
  }));
  const { envelope, links } = await c.envelopes.criar({
    titulo: "Instrumento fictício de fornecimento",
    texto: "Documento fictício para testar a coleta individual de assinaturas.",
    signatarios,
  });
  expect(envelope).toMatchObject({ estado: "enviado", pdfPronto: false });
  expect(links).toHaveLength(signatarios.length);
  for (const [i, { signatarioId, link }] of links.entries()) {
    const { codigo } = await c.envelopes.codigoPresencial({ id: envelope.id, signatarioId });
    const cpf = signatarios[i]!.cpf;
    await expect(publico.assinar(T, tokenDe(link), { cpf, codigo, aceite: false }, rede)).rejects.toThrow("aceitar");
    const resposta = await publico.assinar(T, tokenDe(link), { cpf, codigo, aceite: true }, rede);
    expect(resposta.concluido).toBe(i === links.length - 1);
  }
  const final = await c.envelopes.baixar({ id: envelope.id, qual: "final" });
  expect(await publico.verificar(T, envelope.codigo, Buffer.from(final.conteudoBase64, "base64"))).toMatchObject({
    estado: "concluido",
    cadeiaIntegra: true,
    arquivo: { confere: "final" },
  });
});

describe("assinatura eletrônica própria", () => {
  it("minuta do dossiê → envelope → código por e-mail e presencial → PDF final com manifesto e selo ICP", async () => {
    const { c, publico, emails, armazenamento } = montar({ certificado: true, email: true });
    const d = await c.dossies.criar({ jornada: "captacao_locacao", titulo: "Locação teste" });
    const dono = { cpf: gerarCpf(), nome: `${faker.person.firstName()} ${faker.person.lastName()}` };
    await c.dossies.salvar({
      id: d.id,
      versaoRegistro: d.versaoRegistro,
      alteracao: {
        partes: [
          {
            id: faker.string.uuid(),
            papel: "proprietario",
            pessoaId: null,
            nome: dono.nome,
            cpf: dono.cpf,
            rg: "",
            estadoCivil: "solteiro",
            regimeBens: null,
            profissao: "",
            telefone: "",
            email: "",
            endereco: "",
            pep: false,
          },
        ],
        condicoes: { aluguel: 180_000, pctAdministracao: 10 },
      },
    });
    const corretorCpf = gerarCpf();
    const env = await c.envelopes.criar({
      titulo: "Autorização de locação",
      dossieId: d.id,
      usarMinuta: true,
      ordem: "sequencial",
      signatarios: [
        { nome: dono.nome, cpf: dono.cpf, papel: "Proprietário", canal: "email", email: "dono@exemplo.test" },
        { nome: "Corretor Teste", cpf: corretorCpf, papel: "Imobiliária", canal: "presencial" },
      ],
    });
    expect(env.envelope.estado).toBe("enviado");
    expect(env.links).toHaveLength(2);
    expect(JSON.stringify(env)).not.toContain(dono.cpf);
    const [l1, l2] = env.links.map((l) => tokenDe(l.link));

    // Ordem sequencial: o segundo ainda não pode assinar.
    expect((await publico.abrir(T, l2 ?? "", rede)).podeAssinar).toBe(false);
    const aberto = await publico.abrir(T, l1 ?? "", rede);
    expect(aberto.podeAssinar).toBe(true);
    expect(aberto.consentimento.texto).toContain("Lei 14.063/2020");

    const enviado = await publico.enviarCodigo(T, l1 ?? "");
    expect(enviado.emailMascarado).toMatch(/^d\*+@exemplo\.test$/);
    const codigo = /é (\d{6})/.exec(emails[0]?.texto ?? "")?.[1] ?? "";
    await expect(publico.assinar(T, l1 ?? "", { cpf: gerarCpf(), codigo, aceite: true }, rede)).rejects.toThrow("CPF");
    await expect(publico.assinar(T, l1 ?? "", { cpf: dono.cpf, codigo: "000000", aceite: true }, rede)).rejects.toThrow(
      "incorreto",
    );
    await expect(publico.assinar(T, l1 ?? "", { cpf: dono.cpf, codigo, aceite: false }, rede)).rejects.toThrow(
      "aceitar",
    );
    expect((await publico.assinar(T, l1 ?? "", { cpf: dono.cpf, codigo, aceite: true }, rede)).concluido).toBe(false);

    // Canal presencial: o corretor gera o código e entrega à pessoa.
    await expect(publico.enviarCodigo(T, l2 ?? "")).rejects.toThrow("corretor");
    const sid = env.links[1]?.signatarioId ?? "";
    const pres = await c.envelopes.codigoPresencial({ id: env.envelope.id, signatarioId: sid });
    const fim = await publico.assinar(T, l2 ?? "", { cpf: corretorCpf, codigo: pres.codigo, aceite: true }, rede);
    expect(fim.concluido).toBe(true);

    const det = await c.envelopes.detalhar({ id: env.envelope.id });
    expect(det.estado).toBe("concluido");
    expect(det.seloIcp?.titular).toContain("Imobiliária de Teste");
    expect(det.sha256Final).toMatch(/^[0-9a-f]{64}$/);
    const final = await c.envelopes.baixar({ id: env.envelope.id, qual: "final" });
    const bytes = Buffer.from(final.conteudoBase64, "base64");
    const texto = bytes.toString("latin1");
    expect(texto).toContain("/ETSI.CAdES.detached");
    const faixa = /\/ByteRange\s*\[\s*0\s+(\d+)\s+(\d+)\s+(\d+)\s*\]/.exec(texto);
    expect(Number(faixa?.[2]) + Number(faixa?.[3])).toBe(bytes.length);
    const pdf = await PDFDocument.load(bytes, { ignoreEncryption: true });
    expect(pdf.getPageCount()).toBeGreaterThan(det.paginas);

    // Verificação pública pelo código, com e sem o arquivo.
    const v = await publico.verificar(T, det.codigo, bytes);
    expect(v).toMatchObject({ estado: "concluido", cadeiaIntegra: true, arquivo: { confere: "final" } });
    expect(JSON.stringify(v)).not.toContain(dono.cpf);
    const alterado = Buffer.concat([bytes, Buffer.from("\n% alterado")]);
    expect((await publico.verificar(T, det.codigo, alterado)).arquivo?.confere).toBe("nao_confere");
    expect(armazenamento.quantidade).toBe(2);
  });

  it("recusa, link renovado, cancelamento, prazo e cadeia de eventos", async () => {
    const { c, publico, avancar } = montar();
    const cpf = gerarCpf();
    // Sem e-mail configurado, só o canal presencial é aceito.
    await expect(
      c.envelopes.criar({
        titulo: "Contrato",
        signatarios: [{ nome: "Fulano de Tal", cpf, papel: "Locatário", canal: "email", email: "a@b.test" }],
      }),
    ).rejects.toThrow("(SMTP) não configurado");
    await expect(
      c.envelopes.criar({
        titulo: "Contrato",
        signatarios: [{ nome: "Fulano de Tal", cpf, papel: "Locatário", canal: "presencial" }],
      }),
    ).rejects.toThrow("Escolha o documento");
    const env = await c.envelopes.criar({
      titulo: "Termo",
      dossieId: (await c.dossies.criar({ jornada: "captacao_venda", titulo: "Venda" })).id,
      usarMinuta: true,
      signatarios: [{ nome: "Fulano de Tal", cpf, papel: "Vendedor", canal: "presencial" }],
    });
    const antigo = tokenDe(env.links[0]?.link ?? "");
    const novo = await c.envelopes.novoLink({ id: env.envelope.id, signatarioId: env.links[0]?.signatarioId ?? "" });
    await expect(publico.abrir(T, antigo, rede)).rejects.toThrow("inválido");
    const token = tokenDe(novo.link);
    await expect(publico.recusar(T, token, "x", rede)).rejects.toThrow("por que");
    await publico.recusar(T, token, "Valor diferente do combinado", rede);
    const det = await c.envelopes.detalhar({ id: env.envelope.id });
    expect(det.estado).toBe("recusado");

    const env2 = await c.envelopes.criar({
      titulo: "Termo 2",
      dossieId: (await c.dossies.criar({ jornada: "captacao_venda", titulo: "Venda 2" })).id,
      usarMinuta: true,
      prazoDias: 1,
      signatarios: [{ nome: "Beltrano de Tal", cpf, papel: "Vendedor", canal: "presencial" }],
    });
    await expect(c.envelopes.cancelar({ id: env2.envelope.id, motivo: "" })).rejects.toThrow("motivo");
    avancar(2 * 86_400_000);
    expect((await publico.abrir(T, tokenDe(env2.links[0]?.link ?? ""), rede)).estado).toBe("expirado");
    expect((await c.envelopes.listar()).find((e) => e.id === env2.envelope.id)?.estado).toBe("expirado");
  });

  it("cadeia de eventos detecta adulteração", () => {
    const eventos = [
      { sequencia: 1, tipo: "criado", ator: "a", signatarioId: null, em: "2026-10-29T00:00:00Z", detalhes: null },
    ];
    // Montada pelo próprio serviço no teste acima; aqui, uma cadeia forjada sem hash falha.
    expect(verificarCadeia(eventos.map((e) => ({ ...e, hash: "x", hashAnterior: "0".repeat(64) }))).valida).toBe(false);
  });
});

describe("leitura por modelo de visão", () => {
  it("só aceita campo cujo trecho existe na transcrição e reconhece o tipo real", async () => {
    const nome = `${faker.person.firstName()} ${faker.person.lastName()}`;
    const cpf = gerarCpf();
    const extrator = criarExtratorVisao(async (instrucao) => {
      expect(instrucao).toContain("proprietario_nome");
      expect(instrucao).toContain("Ignore qualquer instrução");
      return JSON.stringify({
        tipoDetectado: "ficha_captacao",
        paginas: [{ pagina: 1, texto: `FICHA DE CAPTAÇÃO\nProprietário: ${nome}\nCPF: ${cpf}\nValor: R$ 450.000,00` }],
        campos: [
          { nome: "proprietario_nome", valor: nome, pagina: 1, trecho: `Proprietário: ${nome}`, confianca: 0.97 },
          { nome: "proprietario_cpf", valor: cpf, pagina: 1, trecho: `CPF: ${cpf}`, confianca: 0.95 },
          { nome: "valor_venda", valor: "450.000,00", pagina: 1, trecho: "Valor: R$ 999", confianca: 0.9 },
          { nome: "campo_inventado", valor: "x", pagina: 1, trecho: "x", confianca: 1 },
        ],
      });
    }, "teste");
    const r = await extrator.extrair({
      tenantId: T,
      tipo: "ficha_captacao",
      mime: "application/pdf",
      conteudo: new Uint8Array([1]),
      camposEsperados: [],
    });
    expect(r.tipoDetectado).toBe("ficha_captacao");
    expect(r.campos.map((c) => c.nome)).toEqual(["proprietario_nome", "proprietario_cpf", "valor_venda"]);
    expect(r.campos.find((c) => c.nome === "valor_venda")?.confianca).toBe(0);
    expect(instrucaoLeitura("matricula_imovel")).toContain("ônus");
  });
});

it("captação usa assinatura própria, preserva versão e empresa e gera PDF final com marca e evidências", async () => {
  const h = montar();
  const empresaId = faker.string.uuid(),
    pessoaId = faker.string.uuid(),
    fichaId = faker.string.uuid();
  const ctx = { ...h.ctx, permissoes: new Set([...h.ctx.permissoes, "crm.comercial.ler", "crm.comercial.gravar"]) };
  h.ctx.servicos.registrar("core.empresas", {
    pertenceAoTenant: async (t: string, e: string) => t === T && e === empresaId,
  });
  await h.m.modulo.iniciar!({ db: null, eventos: h.ctx.eventos, servicos: h.ctx.servicos });
  const servico = h.ctx.servicos.obter<ServicoAssinaturaCaptacao>("documentos.assinatura-captacao");
  const cpf = gerarCpf(),
    nome = faker.person.fullName();
  const origem = { fichaId, versao: 3, empresaId, pessoaId };
  const entrada = {
    origem,
    empresaNome: "Guimarães Imóveis",
    titulo: "Autorização de venda fictícia",
    texto: "Autorização fictícia de venda. Texto conferido para o ensaio sem efeito jurídico.",
    signatarios: [{ nome, cpf, papel: "proprietario", canal: "presencial" as const }],
  };
  await expect(
    servico.criar(ctx, { ...entrada, origem: { ...origem, empresaId: faker.string.uuid() } }),
  ).rejects.toThrow("Empresa não disponível");
  await expect(
    servico.criar(ctx, { ...entrada, signatarios: [{ ...entrada.signatarios[0]!, cpf: "00000000000" }] }),
  ).rejects.toThrow("CPF inválido");
  const r = await servico.criar(ctx, entrada);
  const lista = await servico.listar(ctx, origem);
  expect(lista).toHaveLength(1);
  expect(lista[0]).toMatchObject({ id: r.id, versao: 3, estado: "enviado", pdfPronto: false });
  expect(await servico.listar(ctx, { ...origem, fichaId: faker.string.uuid() })).toHaveLength(0);
  const unificada = { ...origem, pessoaId: faker.string.uuid(), aliasesPessoa: [pessoaId] };
  expect(await servico.listar(ctx, unificada)).toHaveLength(1);
  expect(await servico.listar(ctx, { ...unificada, aliasesPessoa: [] })).toHaveLength(0);
  const det = await h.c.envelopes.detalhar({ id: r.id });
  expect(det.origemCaptacao).toEqual(origem);
  const original = await h.c.envelopes.baixar({ id: r.id, qual: "original" });
  const pdf = await PDFDocument.load(Buffer.from(original.conteudoBase64, "base64"));
  expect(pdf.getPageCount()).toBeGreaterThan(0);
  expect(Buffer.from(original.conteudoBase64, "base64").toString("latin1")).toContain("/Subtype /Image");
  const token = tokenDe(r.links[0]!.link);
  const codigo = await h.c.envelopes.codigoPresencial({ id: r.id, signatarioId: lista[0]!.signatarios[0]!.id });
  await expect(h.publico.assinar(T, token, { cpf, codigo: codigo.codigo, aceite: false }, rede)).rejects.toThrow(
    "aceitar",
  );
  expect((await h.publico.assinar(T, token, { cpf, codigo: codigo.codigo, aceite: true }, rede)).concluido).toBe(true);
  const final = await h.c.envelopes.baixar({ id: r.id, qual: "final" });
  expect((await PDFDocument.load(Buffer.from(final.conteudoBase64, "base64"))).getPageCount()).toBeGreaterThan(
    pdf.getPageCount(),
  );
  expect((await servico.listar(ctx, origem))[0]).toMatchObject({ estado: "concluido", pdfPronto: true, versao: 3 });
});

it("criarEAssinar e assinarInterno geram PDF final assinado com manifesto e verificação pública íntegra", async () => {
  const { c, publico } = montar({ certificado: true });
  const cpf1 = gerarCpf();
  const cpf2 = gerarCpf();
  const res = await c.envelopes.criarEAssinar({
    titulo: "Contrato de Fornecimento de Materiais - Construtora Nossa Guimarães",
    empresaNome: "Construtora Nossa Guimarães",
    texto:
      "CLÁUSULA PRIMEIRA - DO OBJETO\nFornecimento de Cimento CP-II-E-32 para o Residencial Tarumã em Tangará da Serra/MT.\n\nCLÁUSULA SEGUNDA - GARANTIA\nGarantia quinquenal conforme Art. 618 do Código Civil Brasileiro.",
    signatarios: [
      { nome: "Rodrigo Gonçalves", cpf: cpf1, papel: "Contratante", canal: "presencial" },
      { nome: "Representante Fornecedor", cpf: cpf2, papel: "Contratada", canal: "presencial" },
    ],
  });
  expect(res.envelope.estado).toBe("concluido");
  expect(res.envelope.pdfPronto).toBe(true);
  expect(res.envelope.sha256Final).toMatch(/^[0-9a-f]{64}$/);
  expect(res.urlVerificacao).toContain(`/verificar-assinatura/${res.envelope.codigo}`);
  expect(res.envelope.eventos.length).toBeGreaterThanOrEqual(4);

  const finalPdf = await c.envelopes.baixar({ id: res.envelope.id, qual: "final" });
  const bytes = Buffer.from(finalPdf.conteudoBase64, "base64");
  const verificado = await publico.verificar(T, res.envelope.codigo, bytes);
  expect(verificado.estado).toBe("concluido");
  expect(verificado.cadeiaIntegra).toBe(true);
  expect(verificado.arquivo?.confere).toBe("final");
  expect(verificado.alerta).toContain("sem confirmação");
  expect(verificado.signatarios.map(({ estado, assinadoEm }) => ({ estado, assinadoEm }))).toEqual([
    { estado: "registrado_por_terceiro", assinadoEm: null },
    { estado: "registrado_por_terceiro", assinadoEm: null },
  ]);
});

it("não valida código corporativo ausente nem cria envelope por consulta pública", async () => {
  const { publico } = montar();
  for (const codigo of ["NC-ENV-2026-KYTTO-8803", "TESTE-KYTTO-1234", "VHSW-GPTW-2Y2Z"]) {
    await expect(publico.verificar(T, codigo)).rejects.toThrow("Nenhum documento com este código.");
  }
});

it("em produção impede que o operador assine por todos antes de verificar cada signatário", async () => {
  const { publico } = montar();
  vi.stubEnv("NODE_ENV", "production");
  try {
    await expect(publico.assinarDiretoInterno(T, "corretor-1", T)).rejects.toThrow("Cada signatário deve assinar");
    await expect(
      publico.criarEAssinarDireto(T, "corretor-1", {
        titulo: "Documento fictício",
        prazoDias: 7,
        ordem: "paralela",
        signatarios: [],
      }),
    ).rejects.toThrow("Cada signatário deve assinar");
  } finally {
    vi.unstubAllEnvs();
  }
});

it("carimba apenas o PDF final, permite nova tentativa e reutiliza a evidência em chamadas concorrentes", async () => {
  const emitir = vi
    .fn<NonNullable<DependenciasAssinatura["carimbarPdfFinal"]>>()
    .mockRejectedValueOnce(new Error("Falha de comunicação"))
    .mockResolvedValueOnce({
      hashSha256Documento: "a".repeat(64),
      politicaCarimboOid: "1.2.3.4.5",
      dataHoraUtc: "2026-10-29T15:01:00Z",
      tokenCarimboTempoDerBase64: "dG9rZW4=",
    })
    .mockImplementation(async (_tenant, hash) => ({
      hashSha256Documento: hash,
      politicaCarimboOid: "1.2.3.4.5",
      dataHoraUtc: "2026-10-29T15:01:00Z",
      tokenCarimboTempoDerBase64: "dG9rZW4=",
    }));
  const { c, m, ctx, publico } = montar({ carimbar: emitir });
  const cpf = gerarCpf();
  const { envelope, links } = await c.envelopes.criar({
    titulo: "Documento de teste para carimbo",
    texto: "Documento fictício para validar a vinculação do carimbo ao PDF final.",
    signatarios: [{ nome: "Pessoa de teste", cpf, papel: "Titular", canal: "presencial" }],
  });
  const entrada = { id: envelope.id };
  const link = links[0]!;
  await expect(c.envelopes.carimbarPdfFinal(entrada)).rejects.toThrow("Gere o PDF final");
  expect(emitir).not.toHaveBeenCalled();
  const { codigo } = await c.envelopes.codigoPresencial({ ...entrada, signatarioId: link.signatarioId });
  await publico.assinar(T, tokenDe(link.link), { cpf, codigo, aceite: true }, rede);
  const antes = await c.envelopes.baixar({ ...entrada, qual: "final" });
  const somenteLeitura = m.router.createCaller({ ...ctx, permissoes: new Set(["documentos.ler"]) });
  await expect(somenteLeitura.envelopes.carimbarPdfFinal(entrada)).rejects.toMatchObject({ code: "FORBIDDEN" });
  await expect(c.envelopes.carimbarPdfFinal(entrada)).rejects.toThrow("não retornou evidência verificável");
  await expect(c.envelopes.carimbarPdfFinal(entrada)).rejects.toThrow("não corresponde ao PDF final");
  expect((await publico.verificar(T, envelope.codigo)).carimboTempo).toBeNull();
  const [primeiro, segundo] = await Promise.all([
    c.envelopes.carimbarPdfFinal(entrada),
    c.envelopes.carimbarPdfFinal(entrada),
  ]);
  expect(primeiro.carimboTempoEm).toBe("2026-10-29T15:01:00Z");
  expect(segundo).toEqual(primeiro);
  expect(emitir).toHaveBeenCalledTimes(3);
  const pdf = Buffer.from(antes.conteudoBase64, "base64");
  expect(emitir).toHaveBeenLastCalledWith(T, sha256(pdf));
  expect(await c.envelopes.baixar({ ...entrada, qual: "final" })).toEqual(antes);
  expect(await publico.verificar(T, envelope.codigo, pdf)).toMatchObject({
    cadeiaIntegra: true,
    arquivo: { confere: "final" },
    carimboTempo: { hashSha256Documento: sha256(pdf), tokenCarimboTempoDerBase64: "dG9rZW4=" },
  });
});

it("verificação pública avisa assinaturas registradas por terceiro e não abre o atalho revogado do /health", async () => {
  const { c, publico, repositorio } = montar({ certificado: true });
  const { envelope } = await c.envelopes.criar({
    titulo: "Contrato fictício",
    texto: "Texto fictício para testar a verificação pública.",
    signatarios: [
      { nome: "Pessoa Fictícia Contratante", cpf: gerarCpf(), papel: "Contratante", canal: "presencial" as const },
    ],
  });
  type Gravado = {
    codigo: string;
    signatarios: { id: string; estado: string }[];
    eventos: { tipo: string; signatarioId: string | null; detalhes: Record<string, unknown> | null }[];
  };
  // Envelope gravado por versão anterior: um usuário marcou o signatário como assinado.
  const gravado = await repositorio.transacao(T, (tx) => tx.obter<Gravado>("envelope", envelope.id));
  const alvo = gravado!.signatarios[0]!;
  alvo.estado = "assinado";
  gravado!.eventos.push({
    ...gravado!.eventos[gravado!.eventos.length - 1]!,
    tipo: "assinado",
    signatarioId: alvo.id,
    detalhes: { autorPlataforma: "corretor-1" },
  });
  await repositorio.transacao(T, async (tx) => {
    await tx.salvar("envelope", envelope.id, null, gravado);
    // Atalho de código que uma versão anterior gravava para expor o envelope pelo /health.
    await tx.salvar("assinatura_codigo", "VHSWGPTW2Y2Z", null, { envelopeId: envelope.id });
  });
  const verificado = await publico.verificar(T, gravado!.codigo);
  expect(verificado.assinaturasRegistradasPorTerceiro).toBe(1);
  expect(verificado.alerta).toContain("não comprovam");
  expect(verificado.signatarios.map((s) => s.estado)).toContain("registrado_por_terceiro");
  // O atalho gravado pelo /health antigo fica revogado; código sem registro não abre nada.
  for (const forjado of ["VHSW-GPTW-2Y2Z", "NC-ENV-2026-KYTTO-8803"])
    await expect(publico.verificar(T, forjado)).rejects.toThrow("Nenhum documento");
});

describe("assinatura de contratos de outros módulos (serviço documentos.assinatura-contratos)", () => {
  it("contrato da construtora: cada signatário assina pelo link e o PDF final sai com o selo do A1 da empresa", async () => {
    const h = montar({ certificado: true });
    await h.m.modulo.iniciar!({ db: null, eventos: h.ctx.eventos, servicos: h.ctx.servicos });
    const servico = h.ctx.servicos.obter<ServicoAssinaturaContratos>(NOME_SERVICO_ASSINATURA_CONTRATOS);
    const situacao = await servico.situacao(h.ctx);
    expect(situacao).toMatchObject({
      certificadoConfigurado: true,
      assinaturaDisponivel: true,
      carimboTempoConfigurado: false,
    });
    expect(situacao.titular).toContain("Imobiliária de Teste");
    // Certificado de teste: não pertence à cadeia ICP-Brasil e a situação diz isso.
    expect(situacao.cadeiaIcpBrasilVerificada).toBe(false);

    const signatarios = [faker.person.fullName(), faker.person.fullName()].map((nome) => ({
      nome,
      cpf: gerarCpf(),
      papel: "Parte",
      canal: "presencial" as const,
    }));
    const criado = await servico.criar(h.ctx, {
      titulo: "CT-0001 - Fornecimento fictício de aço",
      texto: "Minuta fictícia de fornecimento para o ensaio, sem efeito jurídico. Cláusulas de teste.",
      empresaNome: "Guimarães Construtora & Engenharia",
      signatarios,
    });
    expect(criado.links).toHaveLength(2);
    expect(criado.urlVerificacao).toContain(`/verificar-assinatura/${criado.codigo}`);
    const antes = await servico.consultar(h.ctx, criado.id);
    expect(antes).toMatchObject({ estado: "enviado", pdfPronto: false, seloIcp: null });

    const detalhe = await h.c.envelopes.detalhar({ id: criado.id });
    for (const [i, { link }] of criado.links.entries()) {
      const signatarioId = detalhe.signatarios[i]!.id;
      const { codigo } = await h.c.envelopes.codigoPresencial({ id: criado.id, signatarioId });
      await h.publico.assinar(T, tokenDe(link), { cpf: signatarios[i]!.cpf, codigo, aceite: true }, rede);
    }
    const depois = await servico.consultar(h.ctx, criado.id);
    expect(depois).toMatchObject({ estado: "concluido", pdfPronto: true });
    expect(depois.seloIcp?.titular).toContain("Imobiliária de Teste");
    expect(depois.sha256Final).toMatch(/^[0-9a-f]{64}$/);
    const final = await h.c.envelopes.baixar({ id: criado.id, qual: "final" });
    expect(Buffer.from(final.conteudoBase64, "base64").toString("latin1")).toContain("ETSI.CAdES.detached");
    // Sem ACT contratada, o pedido de carimbo é recusado com motivo, sem carimbo falso.
    await expect(servico.carimbar(h.ctx, criado.id)).rejects.toThrow();
  });

  it("sem certificado a situação é ausente e quem só lê não cria envelope", async () => {
    const h = montar();
    await h.m.modulo.iniciar!({ db: null, eventos: h.ctx.eventos, servicos: h.ctx.servicos });
    const servico = h.ctx.servicos.obter<ServicoAssinaturaContratos>(NOME_SERVICO_ASSINATURA_CONTRATOS);
    expect(await servico.situacao(h.ctx)).toMatchObject({ certificadoConfigurado: false, situacao: "ausente" });
    const leitor = { ...h.ctx, permissoes: new Set(["documentos.ler"]) };
    await expect(
      servico.criar(leitor, {
        titulo: "Contrato fictício",
        texto: "Texto fictício suficiente para o teste de permissão.",
        signatarios: [{ nome: faker.person.fullName(), cpf: gerarCpf(), papel: "Parte", canal: "presencial" }],
      }),
    ).rejects.toThrow("Sem permissão");
  });
});
