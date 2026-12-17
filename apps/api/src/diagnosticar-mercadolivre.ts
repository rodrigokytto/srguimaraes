/** Execução operacional privada e explícita; não habilita coleta nem grava monitoramentos. */
import { imobiliaria, oauthMercadoLivre, poolGrupo } from "./catalogo.ts";
import {
  coletarMercadoLivre,
  diagnosticarAplicacaoMercadoLivre,
  diagnosticarCenariosMercadoLivre,
  diagnosticarPrecoMercadoLivre,
  ErroLeituraLoja,
} from "./fontes-lojas.ts";

async function executar() {
  if (
    process.env.MERCADO_LIVRE_DIAGNOSTICO_CONFIRMADO !== "metadados-e-anuncio-publico" ||
    !process.env.DATABASE_URL ||
    !process.env.MERCADO_LIVRE_CLIENT_ID
  )
    throw Error("Diagnóstico privado não confirmado.");
  const site = await imobiliaria.repositorio.resolverSite("guimaraes");
  if (site?.chave !== "guimaraes") throw Error("Instalação não confirmada.");
  const token = await oauthMercadoLivre.credencial(site.tenantId);
  const d = await diagnosticarAplicacaoMercadoLivre(process.env.MERCADO_LIVRE_CLIENT_ID, token);
  console.log(JSON.stringify({ evento: "mercadolivre.diagnostico.metadados", ...d }));
  if (process.env.MERCADO_LIVRE_DIAGNOSTICO_CENARIOS === "leituras-oficiais") {
    const cenarios = await diagnosticarCenariosMercadoLivre(token);
    console.log(JSON.stringify({ evento: "mercadolivre.diagnostico.cenarios", cenarios }));
    return;
  }
  const preco = await diagnosticarPrecoMercadoLivre("MLB4477246229", token);
  console.log(JSON.stringify({ evento: "mercadolivre.diagnostico.preco", ...preco }));
  try {
    const c = await coletarMercadoLivre(
      [
        {
          provedor: "mercadolivre",
          codigo: "MLB4477246229",
          rotulo: "Anúncio público de material para homologação",
          cep: "78300000",
        },
      ],
      token,
    );
    const r = c.registros[0];
    console.log(
      JSON.stringify({
        evento: "mercadolivre.diagnostico.anuncio",
        leitura: true,
        precoInformado: r?.valorCentavos !== undefined,
        freteInformado: r?.freteEstimadoCentavos !== undefined,
        quantidade: c.registros.length,
      }),
    );
  } catch (e) {
    console.log(
      JSON.stringify({
        evento: "mercadolivre.diagnostico.anuncio",
        leitura: false,
        motivo: e instanceof ErroLeituraLoja ? e.motivo : "formato_ou_rede",
        etapa: e instanceof ErroLeituraLoja ? e.etapa : "resposta",
        statusHttp: e instanceof ErroLeituraLoja ? e.statusHttp : undefined,
        recusa: e instanceof ErroLeituraLoja ? e.recusa : "desconhecido",
      }),
    );
  }
}
try {
  await executar();
  await poolGrupo?.end();
  process.exit(0);
} catch {
  console.error(
    JSON.stringify({
      evento: "mercadolivre.diagnostico.falhou",
      erro: "Não foi possível concluir o diagnóstico privado. Nenhum erro bruto foi registrado.",
    }),
  );
  await poolGrupo?.end();
  process.exit(1);
}
