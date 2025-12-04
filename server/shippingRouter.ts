import { router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { TRPCError } from "@trpc/server";

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  return next({ ctx });
});

export const shippingRouter = router({
  list: adminProcedure.query(async () => {
    return db.getShippingSettings();
  }),

  create: adminProcedure
    .input(z.object({
      name: z.string().min(1),
      type: z.enum(["included", "separate", "regional"]),
      price: z.number().int().nonnegative(),
      region: z.string().optional(),
      displayOrder: z.number().int().default(0),
    }))
    .mutation(async ({ input }) => {
      return db.createShippingSetting({
        name: input.name,
        type: input.type,
        price: input.price,
        region: input.region,
        displayOrder: input.displayOrder,
        isActive: true,
      });
    }),

  update: adminProcedure
    .input(z.object({
      id: z.number().int(),
      name: z.string().min(1).optional(),
      type: z.enum(["included", "separate", "regional"]).optional(),
      price: z.number().int().nonnegative().optional(),
      region: z.string().optional(),
      displayOrder: z.number().int().optional(),
      isActive: z.boolean().optional(),
    }))
    .mutation(async ({ input }) => {
      const { id, ...data } = input;
      await db.updateShippingSetting(id, data);
      return { success: true };
    }),

  delete: adminProcedure
    .input(z.object({ id: z.number().int() }))
    .mutation(async ({ input }) => {
      await db.deleteShippingSetting(input.id);
      return { success: true };
    }),
});
