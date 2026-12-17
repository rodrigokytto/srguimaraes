path = "apps/site-imobiliaria/src/plataforma/RoteiroVisitasOtimizado.tsx"
with open(path, "r", encoding="utf-8") as f:
    c = f.read()

# 1. Adicionar import
import_target = 'import { type CoordenadaTGA, MapaTangaraRealista } from "./MapaTangaraRealista";'
import_repl = '''import { type CoordenadaTGA, MapaTangaraRealista } from "./MapaTangaraRealista";
import { otimizarOrdemViariaMaisRapida } from "./servicoRoteamentoTga";'''
assert import_target in c, "import target not found"
c = c.replace(import_target, import_repl, 1)

# 2. Localizar trecho de gerarRoteiro
marker_start = "      // 1. Gera imediatamente a rota local completa e rica"
marker_end = '      setMensagem("✓ Roteiro urbano otimizado em Tangará da Serra! Menor percurso e mapa Leaflet ativo.");'
idx1 = c.find(marker_start)
idx2 = c.find(marker_end)
assert idx1 != -1 and idx2 != -1, "markers not found"

sub_original = c[idx1 : idx2 + len(marker_end)]

sub_novo = '''      // 1. Gera imediatamente a rota local inicial
      const roteiroCalculado = construirRoteiroLocal(clienteAlvo, codigosFinais, catalogo);
      setRoteiro(roteiroCalculado);
      if (roteiroCalculado.imoveisOrdemOtimizada.length > 0) {
        setImovelOpinar(roteiroCalculado.imoveisOrdemOtimizada[0]!.imovelCodigo);
      }
      setMensagem("Calculando traçado viário real pelas ruas de Tangará da Serra (OSRM)...");

      // 2. Otimização viária real: calcula a ordem de menor tempo pelas ruas da cidade via OSRM TSP
      try {
        const resTSP = await otimizarOrdemViariaMaisRapida(
          SEDE_GUIMARAES_PADRAO,
          roteiroCalculado.imoveisOrdemOtimizada,
        );
        if (resTSP?.itensOrdenados?.length) {
          let minDia = 9 * 60; // 09:00 início da manhã
          const intervaloMin = Math.max(3, Math.round(resTSP.tempoTotalMinutos / (resTSP.itensOrdenados.length + 1)));
          const reordenadosComHorarios = resTSP.itensOrdenados.map((it, idx) => {
            minDia += intervaloMin;
            const hh = String(Math.floor(minDia / 60) % 24).padStart(2, "0");
            const mm = String(minDia % 60).padStart(2, "0");
            const hPrev = `${hh}:${mm}`;
            minDia += 35; // 35 min de visitação no imóvel
            return {
              ...it,
              sequencia: idx + 1,
              horarioPrevisto: hPrev,
            };
          });

          setRoteiro((prev) => ({
            ...prev,
            imoveisOrdemOtimizada: reordenadosComHorarios,
            distanciaTotalKm: resTSP.distanciaTotalKm,
            tempoTotalDeslocamentoMinutos: resTSP.tempoTotalMinutos,
          }));
          setMensagem(
            `✓ Traçado Viário Oficial pelas Ruas de Tangará da Serra! ${resTSP.distanciaTotalKm} km em ~${resTSP.tempoTotalMinutos} min pelas vias (menor tempo de trânsito).`,
          );
        }
      } catch (errTSP) {
        console.warn("Falha na otimização viária avançada, mantendo malha urbana:", errTSP);
      }'''

c = c[:idx1] + sub_novo + c[idx2 + len(marker_end):]

with open(path, "w", encoding="utf-8") as f:
    f.write(c)

print("RoteiroVisitasOtimizado.tsx atualizado com sucesso!")
