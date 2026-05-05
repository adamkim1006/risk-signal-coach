import { initTRPC } from "@trpc/server";
import superjson from "superjson";

export async function createTRPCContext(opts?: { headers?: Headers }) {
  return {
    tenantSlug:
      opts?.headers?.get("x-tenant-slug") ??
      process.env.DEFAULT_TENANT_SLUG ??
      "northstar-finance"
  };
}

type Context = Awaited<ReturnType<typeof createTRPCContext>>;

const t = initTRPC.context<Context>().create({
  transformer: superjson
});

export const createTRPCRouter = t.router;
export const publicProcedure = t.procedure;
