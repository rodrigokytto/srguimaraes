import crypto from "node:crypto";
import fs from "node:fs";
import { execSync } from "node:child_process";

const rawKey = process.env.GCP_SA_KEY;
let sa = null;
if (rawKey) {
  try {
    sa = JSON.parse(rawKey);
  } catch (e) {
    console.warn("Aviso: GCP_SA_KEY nao e um JSON valido:", e.message);
  }
}

let token = process.env.GCP_ACCESS_TOKEN ? process.env.GCP_ACCESS_TOKEN.trim() : null;
if (!token && (process.env.GCP_TOKEN_PART1 || process.env.GCP_TOKEN_PART2)) {
  token = ((process.env.GCP_TOKEN_PART1 || "") + (process.env.GCP_TOKEN_PART2 || "")).trim();
}
if (token) {
  console.log("Access token fornecido diretamente via GCP_ACCESS_TOKEN!");
}

// Tentativa 1: JWT assinado diretamente
if (!token && sa?.private_key) {
  try {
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
    if (data.access_token) {
      token = data.access_token;
      console.log(`Access token obtido via JWT com sucesso para ${sa.client_email}`);
    } else {
      console.warn("Aviso ao tentar JWT:", data);
    }
  } catch (err) {
    console.warn("Aviso: falha na geracao via JWT, tentando fallback gcloud...", err.message);
  }
}

// Fallback: gcloud auth print-access-token (runner ja autenticado no step anterior pelo google-github-actions/auth)
if (!token) {
  try {
    console.log("Tentando obter access token via gcloud CLI autenticado...");
    token = execSync("gcloud auth print-access-token", { encoding: "utf8" }).trim();
    if (token) {
      console.log("Access token obtido com sucesso via gcloud CLI!");
    }
  } catch (e) {
    console.error("ERRO ao obter token via gcloud CLI:", e.message);
  }
}

if (!token) {
  console.error("ERRO: Nao foi possivel obter access token por nenhum dos metodos.");
  process.exit(1);
}

const projectId = sa?.project_id || process.env.CLOUDSDK_CORE_PROJECT || process.env.GCP_PROJECT || "avd-uisa-sistema-vision";
console.log(`Token pronto para uso no projeto ${projectId}`);

if (process.argv.includes("--print")) {
  console.log(token);
}

const githubOutput = process.env.GITHUB_OUTPUT;
if (githubOutput) {
  fs.appendFileSync(githubOutput, `access_token=${token}\n`);
  fs.appendFileSync(githubOutput, `project_id=${projectId}\n`);
}
