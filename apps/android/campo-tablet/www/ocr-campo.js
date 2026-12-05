import { normalizarBusca } from "./logica.js";

const campos = {
  "form-captacao": [
    ["proprietarioNome", "Nome do proprietário", ["proprietario", "nome do proprietario", "nome"]],
    ["endereco", "Endereço do imóvel", ["endereco do imovel", "endereco", "logradouro"]],
    ["bairro", "Bairro", ["bairro"]],
  ],
  "form-cliente": [["nome", "Nome", ["nome", "nome completo"]]],
};

export function sugerirCamposOcr(formulario, texto) {
  const linhas = new Map();
  for (const linha of texto.split(/\r?\n/)) {
    const [, rotulo, valor] = /^\s*([^:]{2,35}):\s*(.{3,})$/.exec(linha) ?? [];
    if (rotulo) linhas.set(normalizarBusca(rotulo), valor.trim());
  }
  return (campos[formulario] ?? []).flatMap(([nome, rotulo, chaves]) => {
    const valor = chaves.map((chave) => linhas.get(chave)).find(Boolean);
    return valor ? [{ nome, rotulo, valor }] : [];
  });
}

export function ligarLeituraDocumento(form, lerArquivos) {
  const painel = form.querySelector("[data-leitura-documentos]");
  const paginas = painel.querySelector(".ocr-pagina");
  const ler = painel.querySelector(".ocr-ler");
  const cancelar = painel.querySelector(".ocr-cancelar");
  const status = painel.querySelector(".ocr-status");
  const revisao = painel.querySelector(".ocr-revisao");
  const texto = painel.querySelector(".ocr-texto");
  const sugestoes = painel.querySelector(".ocr-sugestoes");
  let operacao;

  function limpar() {
    operacao?.abort();
    operacao = undefined;
    status.textContent = "";
    texto.value = "";
    sugestoes.replaceChildren();
    revisao.hidden = true;
    cancelar.hidden = true;
    ler.disabled = false;
    paginas.disabled = false;
  }

  function atualizar() {
    limpar();
    const arquivos = lerArquivos();
    painel.hidden = arquivos.length === 0;
    paginas.replaceChildren(...arquivos.map((_, i) => new Option(`Página ${i + 1}`, String(i))));
  }

  cancelar.addEventListener("click", () => {
    limpar();
    status.textContent = "Leitura cancelada.";
  });
  paginas.addEventListener("change", limpar);
  form.addEventListener("reset", () => setTimeout(atualizar, 0));
  form.documentos._atualizarOcr = atualizar;

  function oferecerCampos() {
    sugestoes.replaceChildren(
      ...sugerirCamposOcr(form.id, texto.value).flatMap(({ nome, rotulo, valor }) => {
        const campo = form.elements[nome];
        if (campo.value.trim() || (campo.maxLength > 0 && valor.length > campo.maxLength)) return [];
        const botao = document.createElement("button");
        botao.type = "button";
        botao.className = "botao botao-pequeno";
        botao.textContent = `Preencher ${rotulo.toLowerCase()}: ${valor}`;
        botao.addEventListener("click", () => {
          if (campo.value.trim()) {
            oferecerCampos();
            return;
          }
          campo.value = valor;
          campo.dispatchEvent(new Event("input", { bubbles: true }));
          campo.dispatchEvent(new Event("change", { bubbles: true }));
          oferecerCampos();
          campo.focus();
        });
        return [botao];
      }),
    );
  }

  texto.addEventListener("input", oferecerCampos);
  ler.addEventListener("click", async () => {
    const arquivo = lerArquivos()[Number(paginas.value)];
    if (!arquivo) return;
    limpar();
    const atual = new AbortController();
    operacao = atual;
    ler.disabled = true;
    paginas.disabled = true;
    cancelar.hidden = false;
    status.textContent = "Preparando a leitura no aparelho…";
    try {
      // O build do site publica o leitor na origem HTTPS usada pelo app e pelo APK.
      const leitor = new URL("/ocr/campo.js", window.location.origin);
      const { prepararImagemOcr, reconhecerImagemLocal } = await import(leitor.href);
      const imagem = await prepararImagemOcr(arquivo);
      if (operacao !== atual) return;
      const resultado = await reconhecerImagemLocal(
        imagem,
        (valor) => {
          if (operacao === atual) status.textContent = `Lendo a página… ${valor}%`;
        },
        atual.signal,
      );
      if (operacao !== atual) return;
      texto.value = resultado.texto.trim();
      revisao.hidden = !texto.value;
      status.textContent = texto.value
        ? `Confiança estimada em ${Math.round(resultado.confianca)}%. Confira o texto na foto antes de usar.`
        : "Nenhum texto legível. Tire outra foto com boa luz e o documento plano.";
      oferecerCampos();
    } catch (e) {
      if (operacao === atual)
        status.textContent = navigator.onLine
          ? `Leitura indisponível. ${e.message} Você pode preencher manualmente e manter a foto.`
          : "Conecte-se para carregar o leitor. A foto permanece no aparelho.";
    } finally {
      if (operacao === atual) {
        operacao = undefined;
        ler.disabled = false;
        paginas.disabled = false;
        cancelar.hidden = true;
      }
    }
  });
}
