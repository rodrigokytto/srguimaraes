import { casitoBrain } from "./packages/mod-canais/src/casito-brain-orchestrator.ts";
import { iaKyttoCasanova } from "./packages/mod-canais/src/ia-kytto-casanova.ts";

async function main() {
  console.log("================================================================================");
  console.log("TESTE DOS CENARIOS DO CASITO (LOCACAO, SEGURO FIANCA, CAUCAO E REGRAS IMEDIATAS)");
  console.log("================================================================================");

  const cenarios = [
    {
      titulo: "1. Solicitacao de Locacao (3 quartos ate 10 mil reais/mes)",
      nome: "Rodrigo Gonçalves",
      msg: "gostaria de alugar uma casa de 3 quartos para mimm e minha familia ate 10 mil reais mes",
    },
    {
      titulo: "2. Venda Ativa de Seguro Fianca (Porto Seguro / Too)",
      nome: "Rodrigo Gonçalves",
      msg: "se eu quiser alugar sem fiador, voces aceitam seguro fianca? como funciona e quanto custa?",
    },
    {
      titulo: "3. Caucao Padrao de 3 Meses (Lei do Inquilinato e Restituicao)",
      nome: "Rodrigo Gonçalves",
      msg: "como funciona a caucao de 3 meses para alugar? o dinheiro e devolvido no final?",
    },
    {
      titulo: "4. Analise de Credito e Aprovacao Imediata",
      nome: "Rodrigo Gonçalves",
      msg: "quero fazer minha analise de credito para locacao imediata da casa CS1042",
    },
  ];

  let todosPassaram = true;

  for (const c of cenarios) {
    console.log(`\n--------------------------------------------------------------------------------`);
    console.log(`>>> CENARIO: ${c.titulo}`);
    console.log(`Cliente (${c.nome}): "${c.msg}"`);

    // 1. Resposta do Casito Brain
    const resBrain = casitoBrain.processarMensagem({
      mensagem: c.msg,
      telefoneCliente: "+5565996604681",
      nomeCliente: c.nome,
    });
    console.log(`\n[Casito Brain - Acao: ${resBrain.acaoDeterminada}]`);
    console.log(resBrain.respostaTexto);

    // 2. Resposta do Motor Soberano Kytto
    const resKytto = await iaKyttoCasanova.processarMensagem({
      mensagem: c.msg,
      telefoneCliente: "+5565996604681",
      nomeCliente: c.nome,
    });
    console.log(`\n[Motor Kytto - Acao: ${resKytto.acaoDeterminada} | Modelo: ${resKytto.modeloUtilizado}]`);
    console.log(resKytto.respostaTexto);

    // Verificações nos dois outputs
    for (const [motor, txt] of [
      ["Casito Brain", resBrain.respostaTexto],
      ["Motor Kytto", resKytto.respostaTexto],
    ]) {
      const temDuploNome = /(rodrigo[!?.,\s]+){2,}/i.test(txt);
      const temPontuacaoEstranha = /\?,|!,|,,|!!|\?\?/.test(txt);
      const temUisaOuNossaGente = /uisa|nossagente|dino/i.test(txt);

      console.log(`\nVerificacoes [${motor}]:`);
      console.log("- Nome duplicado ('Rodrigo! Rodrigo!'):", temDuploNome ? "FALHA ❌" : "PASSOU ✅ (Sem repeticao)");
      console.log(
        "- Pontuacao anomala ('?,' ou '!,'):",
        temPontuacaoEstranha ? "FALHA ❌" : "PASSOU ✅ (Pontuacao limpa)",
      );
      console.log(
        "- Mencao a terceiros (Uisa/NossaGente/Dino):",
        temUisaOuNossaGente ? "FALHA ❌" : "PASSOU ✅ (Higienizado)",
      );

      if (temDuploNome || temPontuacaoEstranha || temUisaOuNossaGente) {
        todosPassaram = false;
      }
    }
  }

  console.log("\n================================================================================");
  console.log(
    "RESULTADO FINAL DOS TESTES:",
    todosPassaram ? "TODOS OS CENÁRIOS HOMOLOGADOS COM SUCESSO! 🏆" : "HOUVE FALHAS!",
  );
  console.log("================================================================================");
}

main().catch(console.error);
