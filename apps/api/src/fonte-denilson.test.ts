import { expect, it } from "vitest";
import { lerRecentesDenilson } from "./fonte-denilson.ts";

it("extrai somente anúncios recentes públicos sem inventar bairro ou área", () => {
  const h =
    '<tr class="c49-statistic-recent_row"><td><a href="https://www.denilsonimobiliaria.com.br/123/imoveis/venda-terreno-tangara-da-serra-mt" class="c49-statistic-info"><div class="c49-statistic-info_type">Terreno</div><div class="c49-statistic-info_neighbourhood"></div><div class="c49-statistic-info_value"><span class="c49-currency">R$</span> 150.000,00</div></a></td></tr>';
  expect(lerRecentesDenilson(h, new Date())[0]).toMatchObject({
    fonte: "denilson",
    preco: 150000,
    bairro: "",
    area: null,
    baseArea: null,
    tipo: "terreno",
  });
});
