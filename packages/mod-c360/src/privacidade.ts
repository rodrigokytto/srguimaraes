/** Mascaramento das identidades para quem não tem `c360.identidade.ver`. */

function mascararDocumento(doc: string): string {
  if (doc.length === 11) return `•••.•••.•${doc.slice(7, 9)}-${doc.slice(9)}`;
  if (doc.length === 14) return `••.•••.•••/${doc.slice(8, 12)}-${doc.slice(12)}`;
  return "••••";
}

function mascararTelefone(e164: string): string {
  const d = e164.replace(/^\+55/, "");
  return `(${d.slice(0, 2)}) •••••-${d.slice(-4)}`;
}

function mascararEmail(email: string): string {
  const [local = "", dominio = ""] = email.split("@");
  return `${local.slice(0, 1)}•••@${dominio}`;
}

function mascarar(tipo: "documento" | "email" | "telefone", valor: string): string {
  if (tipo === "documento") return mascararDocumento(valor);
  if (tipo === "telefone") return mascararTelefone(valor);
  return mascararEmail(valor);
}

/** Telefone para leitura humana (+5565999991234 → (65) 99999-1234). */
function formatarTelefone(e164: string): string {
  const d = e164.replace(/^\+55/, "");
  return d.length === 11
    ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`
    : `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}`;
}

function formatarDocumento(doc: string): string {
  if (doc.length === 11) return `${doc.slice(0, 3)}.${doc.slice(3, 6)}.${doc.slice(6, 9)}-${doc.slice(9)}`;
  if (doc.length === 14)
    return `${doc.slice(0, 2)}.${doc.slice(2, 5)}.${doc.slice(5, 8)}/${doc.slice(8, 12)}-${doc.slice(12)}`;
  return doc;
}

export function exibir(tipo: "documento" | "email" | "telefone", valor: string, podeVer: boolean): string {
  if (!podeVer) return mascarar(tipo, valor);
  if (tipo === "documento") return formatarDocumento(valor);
  if (tipo === "telefone") return formatarTelefone(valor);
  return valor;
}
