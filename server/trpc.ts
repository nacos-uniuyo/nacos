import { initTRPC, TRPCError } from "@trpc/server";
import superjson from "superjson";
import { ZodError } from "zod";
import type { Context, Session } from "./context";

const t = initTRPC.context<Context>().create({
  transformer: superjson,
  errorFormatter({ shape, error }) {
    return {
      ...shape,
      data: {
        ...shape.data,
        zodError: error.cause instanceof ZodError ? error.cause.flatten() : null,
      },
    };
  },
});

export const router = t.router;
export const publicProcedure = t.procedure;

function requireSession(session: Session | null): Session {
  if (!session) {
    throw new TRPCError({ code: "UNAUTHORIZED", message: "Sign in to continue." });
  }
  return session;
}

export const protectedProcedure = t.procedure.use(({ ctx, next }) => {
  return next({ ctx: { ...ctx, session: requireSession(ctx.session) } });
});

export const adminProcedure = t.procedure.use(({ ctx, next }) => {
  const session = requireSession(ctx.session);
  if (session.role !== "admin") {
    throw new TRPCError({ code: "FORBIDDEN", message: "Administrators only." });
  }
  return next({ ctx: { ...ctx, session } });
});

export const departmentEditorProcedure = adminProcedure;

export function assertDepartmentScope(session: Session, _departmentSlug: string) {
  if (session.role === "admin") return;
  throw new TRPCError({
    code: "FORBIDDEN",
    message: "Administrators only.",
  });
}
