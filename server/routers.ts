import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { TRPCError } from "@trpc/server";
import { z } from "zod";
import * as db from "./db";
import { storagePut } from "./storage";
import Stripe from "stripe";
import { ENV } from "./_core/env";
import { notifyOwner } from "./_core/notification";
import { adminAuthRouter } from "./adminAuth";
import { shippingRouter } from "./shippingRouter";

// Admin-only procedure
const adminProcedure = protectedProcedure.use(({ ctx, next }) => {
  if (ctx.user.role !== 'admin') {
    throw new TRPCError({ code: 'FORBIDDEN', message: 'Admin access required' });
  }
  return next({ ctx });
});

// Initialize Stripe (will use API key from settings when available)
async function getStripeInstance(): Promise<Stripe | null> {
  const apiKey = await db.getSetting('stripe_secret_key');
  if (!apiKey) {
    // Fallback to env variable if available
    if (ENV.stripeSecretKey) {
      return new Stripe(ENV.stripeSecretKey, { apiVersion: '2025-11-17.clover' });
    }
    return null;
  }
  return new Stripe(apiKey, { apiVersion: '2025-11-17.clover' });
}

export const appRouter = router({
    // if you need to use socket.io, read and register route in server/_core/index.ts, all api should start with '/api/' so that the gateway can route correctly
  system: systemRouter,
  adminAuth: adminAuthRouter,
  shipping: shippingRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
  }),

  // Product management (admin only for mutations, public for queries)
  products: router({
    list: publicProcedure.query(async () => {
      return db.getActiveProducts();
    }),
    listAll: adminProcedure.query(async () => {
      return db.getAllProducts();
    }),
    getById: publicProcedure.input(z.object({ id: z.number() })).query(async ({ input }) => {
      return db.getProductById(input.id);
    }),
    create: adminProcedure.input(z.object({
      name: z.string(),
      description: z.string().optional(),
      price: z.number(),
      stock: z.number(),
      imageUrl: z.string().optional(),
      isActive: z.boolean().default(true),
    })).mutation(async ({ input }) => {
      return db.createProduct(input);
    }),
    update: adminProcedure.input(z.object({
      id: z.number(),
      name: z.string().optional(),
      description: z.string().optional(),
      price: z.number().optional(),
      stock: z.number().optional(),
      imageUrl: z.string().optional(),
      isActive: z.boolean().optional(),
    })).mutation(async ({ input }) => {
      const { id, ...data } = input;
      return db.updateProduct(id, data);
    }),
    delete: adminProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteProduct(input.id);
      return { success: true };
    }),
  }),

  // Settings management (admin only)
  settings: router({
    get: adminProcedure.input(z.object({ key: z.string() })).query(async ({ input }) => {
      return db.getSetting(input.key);
    }),
    getAll: adminProcedure.query(async () => {
      return db.getAllSettings();
    }),
    set: adminProcedure.input(z.object({
      key: z.string(),
      value: z.string(),
    })).mutation(async ({ input }) => {
      await db.setSetting(input.key, input.value);
      return { success: true };
    }),
    updateSetting: adminProcedure.input(z.object({
      key: z.string(),
      value: z.string(),
    })).mutation(async ({ input }) => {
      await db.setSetting(input.key, input.value);
      return { success: true };
    }),
    getDesignTemplate: publicProcedure.query(async () => {
      const template = await db.getSetting('design_template');
      return template || 'default';
    }),
  }),

  // Slider images management
  sliders: router({
    list: publicProcedure.query(async () => {
      return db.getActiveSliderImages();
    }),
    listAll: adminProcedure.query(async () => {
      return db.getAllSliderImages();
    }),
    create: adminProcedure.input(z.object({
      imageUrl: z.string(),
      displayOrder: z.number().default(0),
    })).mutation(async ({ input }) => {
      return db.createSliderImage({ ...input, isActive: true });
    }),
    delete: adminProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.deleteSliderImage(input.id);
      return { success: true };
    }),
    updateOrder: adminProcedure.input(z.object({
      id: z.number(),
      displayOrder: z.number(),
    })).mutation(async ({ input }) => {
      await db.updateSliderImageOrder(input.id, input.displayOrder);
      return { success: true };
    }),
  }),

  // Image upload
  upload: router({
    image: adminProcedure.input(z.object({
      fileName: z.string(),
      fileData: z.string(), // base64 encoded
      mimeType: z.string(),
    })).mutation(async ({ input }) => {
      const buffer = Buffer.from(input.fileData, 'base64');
      const randomSuffix = Math.random().toString(36).substring(2, 15);
      const fileKey = `images/${input.fileName}-${randomSuffix}`;
      const { url } = await storagePut(fileKey, buffer, input.mimeType);
      return { url };
    }),
  }),

  // Cart management
  cart: router({
    get: protectedProcedure.query(async ({ ctx }) => {
      const items = await db.getCartByUserId(ctx.user.id);
      // Fetch product details for each cart item
      const itemsWithProducts = await Promise.all(
        items.map(async (item) => {
          const product = await db.getProductById(item.productId);
          return { ...item, product };
        })
      );
      return itemsWithProducts;
    }),
    add: protectedProcedure.input(z.object({
      productId: z.number(),
      quantity: z.number().default(1),
    })).mutation(async ({ ctx, input }) => {
      return db.addToCart({
        userId: ctx.user.id,
        productId: input.productId,
        quantity: input.quantity,
      });
    }),
    updateQuantity: protectedProcedure.input(z.object({
      id: z.number(),
      quantity: z.number(),
    })).mutation(async ({ input }) => {
      await db.updateCartItemQuantity(input.id, input.quantity);
      return { success: true };
    }),
    remove: protectedProcedure.input(z.object({ id: z.number() })).mutation(async ({ input }) => {
      await db.removeFromCart(input.id);
      return { success: true };
    }),
    clear: protectedProcedure.mutation(async ({ ctx }) => {
      await db.clearCart(ctx.user.id);
      return { success: true };
    }),
  }),

  // Order and checkout
  orders: router({
    list: protectedProcedure.query(async ({ ctx }) => {
      return db.getOrdersByUserId(ctx.user.id);
    }),
    listAll: adminProcedure.query(async () => {
      return db.getAllOrders();
    }),
    getById: protectedProcedure.input(z.object({ id: z.number() })).query(async ({ input, ctx }) => {
      const order = await db.getOrderById(input.id);
      // Ensure user can only view their own orders (unless admin)
      if (order && order.userId !== ctx.user.id && ctx.user.role !== 'admin') {
        throw new TRPCError({ code: 'FORBIDDEN' });
      }
      return order;
    }),
    createCheckoutSession: protectedProcedure.input(z.object({
      items: z.array(z.object({
        productId: z.number(),
        quantity: z.number(),
      })),
    })).mutation(async ({ ctx, input }) => {
      const stripe = await getStripeInstance();
      if (!stripe) {
        throw new TRPCError({ 
          code: 'PRECONDITION_FAILED', 
          message: 'Stripe is not configured. Please contact the administrator.' 
        });
      }

      // Fetch product details and calculate total
      const lineItems = await Promise.all(
        input.items.map(async (item) => {
          const product = await db.getProductById(item.productId);
          if (!product) {
            throw new TRPCError({ code: 'NOT_FOUND', message: `Product ${item.productId} not found` });
          }
          if (product.stock < item.quantity) {
            throw new TRPCError({ 
              code: 'PRECONDITION_FAILED', 
              message: `Insufficient stock for ${product.name}` 
            });
          }
          return {
            price_data: {
              currency: 'jpy',
              product_data: {
                name: product.name,
                description: product.description || undefined,
                images: product.imageUrl ? [product.imageUrl] : undefined,
              },
              unit_amount: product.price,
            },
            quantity: item.quantity,
          };
        })
      );

      const totalAmount = input.items.reduce((sum, item, idx) => {
        const product = lineItems[idx];
        return sum + (product?.price_data.unit_amount || 0) * item.quantity;
      }, 0);

      // Create order in database
      const order = await db.createOrder({
        userId: ctx.user.id,
        totalAmount,
        status: 'pending',
        customerName: ctx.user.name || undefined,
        customerEmail: ctx.user.email || undefined,
        orderData: JSON.stringify(input.items),
      });

      // Create Stripe checkout session
      const origin = ctx.req.headers.origin || 'http://localhost:3000';
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        line_items: lineItems,
        mode: 'payment',
        success_url: `${origin}/order-success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: `${origin}/cart`,
        customer_email: ctx.user.email || undefined,
        client_reference_id: ctx.user.id.toString(),
        metadata: {
          user_id: ctx.user.id.toString(),
          order_id: order.id.toString(),
          customer_email: ctx.user.email || '',
          customer_name: ctx.user.name || '',
        },
        allow_promotion_codes: true,
      });

      // Update order with Stripe session ID
      await db.updateOrder(order.id, { stripeCheckoutSessionId: session.id });

      // Send notification email to admin (after Stripe session created)
      const notificationEmail = await db.getSetting('notification_email');
      if (notificationEmail) {
        try {
          await notifyOwner({
            title: '新しい注文がありました',
            content: `注文ID: ${order.id}\n連絡先: ${ctx.user.email || '不明'}\n合計金額: \u00a5${(totalAmount / 100).toLocaleString()}`,
          });
        } catch (error) {
          console.error('Failed to send notification:', error);
        }
      }

      return { sessionUrl: session.url, orderId: order.id };
    }),
    completeOrder: publicProcedure.input(z.object({
      sessionId: z.string(),
    })).mutation(async ({ input }) => {
      const order = await db.getOrderByStripeSessionId(input.sessionId);
      if (!order) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'Order not found' });
      }

      // Update order status
      await db.updateOrderStatus(order.id, 'completed');

      // Notify owner
      await notifyOwner({
        title: '新しい注文が完了しました',
        content: `注文ID: ${order.id}\n合計金額: ¥${(order.totalAmount / 100).toFixed(0)}\n顧客: ${order.customerName || '不明'} (${order.customerEmail || '不明'})`,
      });

      // Reduce stock for ordered items
      const orderItems = JSON.parse(order.orderData || '[]') as Array<{ productId: number; quantity: number }>;
      await Promise.all(
        orderItems.map(async (item) => {
          const product = await db.getProductById(item.productId);
          if (product) {
            await db.updateProduct(product.id, { stock: product.stock - item.quantity });
          }
        })
      );

      return { success: true, order };
    }),
  }),
});

export type AppRouter = typeof appRouter;
