import { z } from "zod";
export const escopoIASchema = z.object({ tenantId: z.string().uuid(), empresaId: z.string().uuid() });
export type EscopoIA = z.infer<typeof escopoIASchema>;
