// Executar com Node >= 24: node --test scripts/verificar-fontes-abertas.mjs
import assert from "node:assert/strict";
import test from "node:test";
import { FontesAbertasConsulta360, normalizarCnpj } from "../packages/mod-consulta360/src/fontes-abertas.ts";

const registro = { cnpj: "53338003000104", razao_social: "EMPRESA TESTE", descricao_situacao_cadastral: "ATIVA", municipio: "TESTE", uf: "SP" };
const rejeita = (promessa, codigo) => assert.rejects(promessa, e => e.codigo === codigo);
test("valida CNPJ e rejeita entradas inválidas antes da rede", async () => {
  assert.equal(normalizarCnpj("53.338.003/0001-04"), registro.cnpj);
  const c = new FontesAbertasConsulta360({ transporte: async () => { throw new Error("Não deveria chamar"); } });
  for (const id of ["00000000000000", "53338003000105", "53338003000104abc"]) await rejeita(c.consultar("a", "cnpj", id), "INVALIDO");
  await rejeita(c.consultar("a", "cep", "0100100x"), "INVALIDO");
});
test("preserva campos ausentes e nunca produz score ou dívidas", async () => {
  const c = new FontesAbertasConsulta360({ transporte: async () => Response.json(registro) });
  const r = await c.consultar("a", "cnpj", registro.cnpj);
  assert.equal(r.dados.nomeFantasia, null);
  assert.equal(r.dados.cnaePrincipal, null);
  assert.ok(!("score" in r.dados));
  assert.ok(!("dividas" in r.dados));
  assert.equal(r.fonte, "BrasilAPI / Minha Receita");
  assert.ok(r.consultadoEm);
});
test("deduplica consultas simultâneas, respeita cache e isola organizações", async () => {
  let chamadas = 0, tempo = 1_000_000;
  const c = new FontesAbertasConsulta360({ agora: () => tempo, transporte: async () => { chamadas++; return Response.json(registro); } });
  await Promise.all([c.consultar("a", "cnpj", registro.cnpj), c.consultar("a", "cnpj", registro.cnpj)]);
  assert.equal(chamadas, 1);
  assert.equal((await c.consultar("a", "cnpj", registro.cnpj)).emCache, true);
  await c.consultar("b", "cnpj", registro.cnpj);
  assert.equal(chamadas, 2);
  tempo += 3_600_001;
  await c.consultar("a", "cnpj", registro.cnpj);
  assert.equal(chamadas, 3);
});
test("limita consultas por organização e reinicia janela", async () => {
  let tempo = 1_000_000;
  const c = new FontesAbertasConsulta360({ agora: () => tempo, transporte: async () => new Response(null, { status: 503 }) });
  for (let i=0;i<10;i++) await rejeita(c.consultar("a", "cnpj", registro.cnpj), "INDISPONIVEL");
  await rejeita(c.consultar("a", "cnpj", registro.cnpj), "LIMITE");
  await rejeita(c.consultar("b", "cnpj", registro.cnpj), "INDISPONIVEL");
  tempo += 60_001;
  await rejeita(c.consultar("a", "cnpj", registro.cnpj), "INDISPONIVEL");
});
test("trata falha, documento divergente e CEP inexistente sem dados inventados", async () => {
  for (const [corpo, status, codigo] of [[{},404,"NAO_ENCONTRADO"],[{},429,"LIMITE"],[{},503,"INDISPONIVEL"],[{...registro,cnpj:"00000000000000"},200,"INDISPONIVEL"],[null,200,"INDISPONIVEL"]]) {
    const c = new FontesAbertasConsulta360({ transporte: async () => Response.json(corpo,{status}) });
    await rejeita(c.consultar("a","cnpj",registro.cnpj),codigo);
  }
  const c = new FontesAbertasConsulta360({ transporte: async () => Response.json({erro:true}) });
  await rejeita(c.consultar("a","cep","99999999"),"NAO_ENCONTRADO");
});
test("normaliza endereço recebido do ViaCEP", async () => {
  const c = new FontesAbertasConsulta360({ transporte: async url => {
    assert.equal(url,"https://viacep.com.br/ws/01001000/json/");
    return Response.json({cep:"01001-000",localidade:"São Paulo",uf:"SP",logradouro:"Praça da Sé"});
  } });
  const r=await c.consultar("a","cep","01001-000");
  assert.equal(r.dados.logradouro,"Praça da Sé");
  assert.equal(r.dados.bairro,null);
});
test("retorna QSA, atividades e capital somente conforme recebidos", async () => {
  const c = new FontesAbertasConsulta360({ transporte: async () => Response.json({ ...registro,
    capital_social: 0, opcao_pelo_simples: false, qsa: [{nome_socio:"NOME TESTE",qualificacao_socio:"Sócio",cnpj_cpf_do_socio:"não exportar",percentual_capital_social:50}],
    cnaes_secundarios:[{codigo:6204000,descricao:"Consultoria"}], ddd_telefone_1:"",
  }) });
  const r = await c.consultar("a","cnpj",registro.cnpj);
  assert.equal(r.dados.capitalSocialReais,0);
  assert.equal(r.dados.opcaoSimples,false);
  assert.equal(r.dados.contato.telefone1,null);
  assert.deepEqual(r.dados.quadroSocietario,[{nome:"NOME TESTE",qualificacao:"Sócio",entradaSociedade:null}]);
  assert.deepEqual(r.dados.atividadesSecundarias,[{codigo:6204000,descricao:"Consultoria"}]);
});
