import { router, publicProcedure, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import * as db from "./db";
import { TRPCError } from "@trpc/server";

export const adminAuthRouter = router({
  // Check if admin password is set
  hasPassword: publicProcedure.query(async () => {
    const password = await db.getAdminPassword();
    return { hasPassword: !!password };
  }),

  // Set admin password (only for owner or if no password exists)
  setPassword: protectedProcedure
    .input(z.object({ password: z.string().min(6) }))
    .mutation(async ({ ctx, input }) => {
      const existing = await db.getAdminPassword();
      
      // Only allow owner to set password, or allow setting if no password exists
      if (existing && ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Only admin can change password',
        });
      }

      await db.setAdminPassword(input.password);
      return { success: true };
    }),

  // Verify admin password
  verifyPassword: publicProcedure
    .input(z.object({ password: z.string() }))
    .mutation(async ({ input }) => {
      const isValid = await db.verifyAdminPassword(input.password);
      if (!isValid) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Invalid password',
        });
      }
      return { success: true };
    }),

  // Change admin password (admin only)
  changePassword: protectedProcedure
    .input(z.object({
      currentPassword: z.string(),
      newPassword: z.string().min(6),
    }))
    .mutation(async ({ input, ctx }) => {
      if (ctx.user.role !== 'admin') {
        throw new TRPCError({
          code: 'FORBIDDEN',
          message: 'Admin access required',
        });
      }

      const isValid = await db.verifyAdminPassword(input.currentPassword);
      if (!isValid) {
        throw new TRPCError({
          code: 'UNAUTHORIZED',
          message: 'Current password is incorrect',
        });
      }

      await db.setAdminPassword(input.newPassword);
      return { success: true };
    }),
});
