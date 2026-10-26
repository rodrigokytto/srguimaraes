import { useRef, useState } from "react";
import type { api } from "../lib/api";

type Versao = Awaited<ReturnType<typeof api.ia.conhecimento.resumo.query>>["versoes"][number];
type Dados = Parameters<typeof api.ia.conhecimento.registrar.mutate>[0]["dados"];
export function ConhecimentoEditor({
  documento,
  ocupado,
  salvar,
  cancelar,
}: {
  documento?: Versao;
  ocupado: boolean;
  salvar: (dados: Dados) => Promise<boolean>;
  cancelar: () => void;
}) {
  const [paginas, setPaginas] = useState(() => [{ id: crypto.randomUUID(), numero: 1, texto: "" }]);
  const tentativa = useRef<{ conteudo: string; chave: string } | null>(null);
  return (
    <section className="grupo-cartao">
      <h2>{documento ? `Nova versão de ${documento.titulo}` : "Novo documento"}</h2>
      <p>Cole o texto e indique a página de origem. O conteúdo só ficará disponível para consulta após aprovação.</p>
      <form
        className="grupo-form"
        onSubmit={async (e) => {
          e.preventDefault();
          const f = new FormData(e.currentTarget);
          const dados = {
            titulo: String(f.get("titulo") ?? ""),
            origem: String(f.get("origem") ?? ""),
            visibilidade: String(f.get("visibilidade")) as "equipe" | "restrito",
            paginas: paginas.map(({ id, ...p }) => p),
            ...(documento ? { documentoId: documento.documentoId } : {}),
          };
          const conteudo = JSON.stringify(dados);
          if (tentativa.current?.conteudo !== conteudo) tentativa.current = { conteudo, chave: crypto.randomUUID() };
          await salvar({ ...dados, chave: tentativa.current.chave });
        }}
      >
        <label>
          Título do documento
          <input
            name="titulo"
            defaultValue={documento?.titulo}
            required
            minLength={3}
            maxLength={160}
            disabled={ocupado}
          />
        </label>
        <label>
          Referência de origem
          <input
            name="origem"
            defaultValue={documento?.origem}
            required
            minLength={3}
            maxLength={300}
            placeholder="Ex.: Manual interno, revisão de outubro"
            disabled={ocupado}
          />
        </label>
        <label>
          Quem pode consultar
          <select
            aria-label="Quem pode consultar"
            name="visibilidade"
            defaultValue={documento?.visibilidade ?? "restrito"}
            disabled={ocupado}
          >
            <option value="restrito">Gestores e leitores autorizados para conteúdo restrito</option>
            <option value="equipe">Equipe com permissão de leitura nesta empresa</option>
          </select>
        </label>
        {paginas.map((p, i) => (
          <fieldset key={p.id} className="conhecimento-pagina" disabled={ocupado}>
            <legend>Página {i + 1}</legend>
            <label>
              Número da página
              <input
                aria-label={`Número da página ${i + 1}`}
                type="number"
                min={1}
                max={1000}
                required
                value={p.numero}
                onChange={(e) =>
                  setPaginas(paginas.map((x, n) => (n === i ? { ...x, numero: Number(e.target.value) } : x)))
                }
              />
            </label>
            <label>
              Texto da página
              <textarea
                aria-label={`Texto da página ${i + 1}`}
                rows={7}
                minLength={10}
                maxLength={20000}
                required
                value={p.texto}
                onChange={(e) => setPaginas(paginas.map((x, n) => (n === i ? { ...x, texto: e.target.value } : x)))}
              />
            </label>
            {paginas.length > 1 && (
              <button
                className="plat-botao sec"
                type="button"
                onClick={() => setPaginas(paginas.filter((_, n) => n !== i))}
              >
                Remover página {i + 1}
              </button>
            )}
          </fieldset>
        ))}
        <div className="grupo-acoes">
          <button
            className="plat-botao sec"
            type="button"
            disabled={ocupado || paginas.length >= 50}
            onClick={() =>
              setPaginas([
                ...paginas,
                { id: crypto.randomUUID(), numero: Math.max(...paginas.map((p) => p.numero)) + 1, texto: "" },
              ])
            }
          >
            Adicionar página
          </button>
          <button className="plat-botao" type="submit" disabled={ocupado}>
            Salvar para revisão
          </button>
          <button className="plat-botao sec" type="button" disabled={ocupado} onClick={cancelar}>
            Cancelar cadastro
          </button>
        </div>
      </form>
    </section>
  );
}
