import type { AppRouter } from "@plataforma/api/catalogo";
import { createTRPCClient, httpBatchLink } from "@trpc/client";

export function criarTransporte(lerToken: () => string | null) {
  return createTRPCClient<AppRouter>({
    links: [
      httpBatchLink({
        url: "/trpc",
        methodOverride: "POST",
        headers() {
          const token = lerToken();
          return token ? { authorization: `Bearer ${token}` } : {};
        },
      }),
    ],
  });
}
