import {
  type ColumnDef,
  flexRender,
  getCoreRowModel,
  getPaginationRowModel,
  getSortedRowModel,
  type SortingState,
  useReactTable,
} from "@tanstack/react-table";
import { useState } from "react";

/** TanStack Table v8 (MIT): apresentação e acessibilidade continuam sob controle do produto. */
export function TabelaGestao<T>({ dados, colunas, nome }: { dados: T[]; colunas: ColumnDef<T>[]; nome: string }) {
  const [ordenacao, setOrdenacao] = useState<SortingState>([]);
  const tabela = useReactTable({
    data: dados,
    columns: colunas,
    state: { sorting: ordenacao },
    onSortingChange: setOrdenacao,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
    getPaginationRowModel: getPaginationRowModel(),
    initialState: { pagination: { pageSize: 20 } },
  });
  return (
    <>
      <div className="tabela-rolagem">
        <table className="tabela">
          <caption className="so-leitor">{nome}</caption>
          <thead>
            {tabela.getHeaderGroups().map((grupo) => (
              <tr key={grupo.id}>
                {grupo.headers.map((cabecalho) => {
                  const ordem = cabecalho.column.getIsSorted();
                  return (
                    <th
                      key={cabecalho.id}
                      scope="col"
                      aria-sort={
                        ordem === "asc"
                          ? "ascending"
                          : ordem === "desc"
                            ? "descending"
                            : cabecalho.column.getCanSort()
                              ? "none"
                              : undefined
                      }
                    >
                      {cabecalho.isPlaceholder ? null : cabecalho.column.getCanSort() ? (
                        <button className="gestao-ordenar" onClick={cabecalho.column.getToggleSortingHandler()}>
                          {flexRender(cabecalho.column.columnDef.header, cabecalho.getContext())}{" "}
                          <span aria-hidden="true">{ordem === "asc" ? "↑" : ordem === "desc" ? "↓" : "↕"}</span>
                        </button>
                      ) : (
                        flexRender(cabecalho.column.columnDef.header, cabecalho.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {tabela.getRowModel().rows.map((linha) => (
              <tr key={linha.id}>
                {linha.getVisibleCells().map((celula) => (
                  <td key={celula.id}>{flexRender(celula.column.columnDef.cell, celula.getContext())}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <nav className="gestao-paginacao" aria-label={`Paginação: ${nome}`}>
        <label>
          Por página{" "}
          <select
            value={tabela.getState().pagination.pageSize}
            onChange={(e) => tabela.setPageSize(Number(e.target.value))}
          >
            {[20, 50, 100].map((n) => (
              <option key={n} value={n}>
                {n}
              </option>
            ))}
          </select>
        </label>
        <span role="status">
          Página {tabela.getState().pagination.pageIndex + 1} de {Math.max(1, tabela.getPageCount())} · {dados.length}{" "}
          registros
        </span>
        <button
          className="botao botao-contorno botao-pequeno"
          disabled={!tabela.getCanPreviousPage()}
          onClick={() => tabela.previousPage()}
        >
          Anterior
        </button>
        <button
          className="botao botao-contorno botao-pequeno"
          disabled={!tabela.getCanNextPage()}
          onClick={() => tabela.nextPage()}
        >
          Próxima
        </button>
      </nav>
    </>
  );
}
