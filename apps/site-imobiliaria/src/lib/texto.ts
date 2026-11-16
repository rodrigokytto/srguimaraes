/** "no Jardim Itália", "na Vila Alta" — mesma regra do módulo imobiliária. */
export function noBairro(bairro: string): string {
  const n = bairro.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();
  if (
    /^(vila|zona|linha|estrada|avenida|av\.|rua|comunidade|reserva|chacara|area|regiao|rodovia|fazenda|praca)\b/.test(n)
  )
    return `na ${bairro}`;
  if (
    /^(jardim|jd\.?|parque|centro|condominio|residencial|loteamento|setor|bairro|alto|distrito|assentamento|acentamento|recanto|conjunto|portal|morada)\b/.test(
      n,
    )
  )
    return `no ${bairro}`;
  return `em ${bairro}`;
}
