import crypto from "node:crypto";
import fs from "node:fs";

const rawKey = process.env.GCP_SA_KEY;
if (!rawKey) {
  console.error("ERRO: Variavel de ambiente GCP_SA_KEY nao encontrada.");
  process.exit(1);
}

let sa;
try {
  sa = JSON.parse(rawKey);
} catch (e) {
  console.error("ERRO: GCP_SA_KEY nao e um JSON valido:", e.message);
  process.exit(1);
}

const now = Math.floor(Date.now() / 1000);
const header = { alg: "RS256", typ: "JWT", kid: sa.private_key_id };
const claim = {
  iss: sa.client_email,
  scope: "https://www.googleapis.com/auth/cloud-platform",
  aud: "https://oauth2.googleapis.com/token",
  exp: now + 3600,
  iat: now - 30,
};

function b64url(obj) {
  return Buffer.from(JSON.stringify(obj)).toString("base64url");
}

const sign = crypto.createSign("RSA-SHA256");
const input = `${b64url(header)}.${b64url(claim)}`;
sign.update(input);
const signature = sign.sign(sa.private_key, "base64url");
const jwt = `${input}.${signature}`;

const res = await fetch("https://oauth2.googleapis.com/token", {
  method: "POST",
  headers: { "Content-Type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({
    grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
    assertion: jwt,
  }),
});

const data = await res.json();

if (!data.access_token) {
  console.error("ERRO ao obter access token do Google OAuth2:", data);
  process.exit(1);
}

console.log(`Access token obtido com sucesso para ${sa.client_email} (projeto: ${sa.project_id})`);

// Exportar para o GitHub Actions Output se disponivel
const githubOutput = process.env.GITHUB_OUTPUT;
if (githubOutput) {
  fs.appendFileSync(githubOutput, `access_token=${data.access_token}\n`);
  fs.appendFileSync(githubOutput, `project_id=${sa.project_id}\n`);
}
