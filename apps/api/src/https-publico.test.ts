import { expect, it } from "vitest";
import { enderecoHttpsPublico, resolverIpv4Publico } from "./https-publico.ts";

it("recusa IPs privados, metadados, reservados, IPv6 e URLs com credenciais", () => {
  for (const host of [
    "127.0.0.1",
    "0x7f000001",
    "2130706433",
    "10.1.1.1",
    "169.254.169.254",
    "100.64.0.1",
    "172.16.0.1",
    "192.168.1.1",
    "224.0.0.1",
    "192.0.0.1",
    "[::ffff:127.0.0.1]",
    "[::1]",
    "localhost.",
    "metadata.google.internal",
  ])
    expect(enderecoHttpsPublico(`https://${host}`)).toBe(false);
  expect(enderecoHttpsPublico("https://usuario:senha@exemplo.com")).toBe(false);
  expect(enderecoHttpsPublico("https://waha.exemplo.com")).toBe(true);
});
it("DNS com IP privado, inclusive misturado a IP público, nunca vira conexão", async () => {
  for (const ips of [["169.254.169.254"], ["8.8.8.8", "127.0.0.1"], ["::1"]])
    await expect(
      resolverIpv4Publico("exemplo.com", async () =>
        ips.map((address) => ({ address, family: address.includes(":") ? 6 : 4 })),
      ),
    ).rejects.toThrow(/não permitido/);
  expect(await resolverIpv4Publico("exemplo.com", async () => [{ address: "8.8.8.8", family: 4 }])).toBe("8.8.8.8");
});
