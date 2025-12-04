import { describe, expect, it } from "vitest";
import { appRouter } from "./routers";
import type { TrpcContext } from "./_core/context";

type AuthenticatedUser = NonNullable<TrpcContext["user"]>;

function createAdminContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 1,
    openId: "admin-user",
    email: "admin@example.com",
    name: "Admin User",
    loginMethod: "manus",
    role: "admin",
    stripeCustomerId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

function createUserContext(): TrpcContext {
  const user: AuthenticatedUser = {
    id: 2,
    openId: "regular-user",
    email: "user@example.com",
    name: "Regular User",
    loginMethod: "manus",
    role: "user",
    stripeCustomerId: null,
    createdAt: new Date(),
    updatedAt: new Date(),
    lastSignedIn: new Date(),
  };

  return {
    user,
    req: {
      protocol: "https",
      headers: {},
    } as TrpcContext["req"],
    res: {} as TrpcContext["res"],
  };
}

describe("products router", () => {
  it("should allow public access to list active products", async () => {
    const ctx: TrpcContext = {
      user: null,
      req: {
        protocol: "https",
        headers: {},
      } as TrpcContext["req"],
      res: {} as TrpcContext["res"],
    };

    const caller = appRouter.createCaller(ctx);
    const products = await caller.products.list();

    expect(Array.isArray(products)).toBe(true);
  });

  it("should allow admin to create product", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const newProduct = await caller.products.create({
      name: "Test Vegetable",
      description: "Fresh test vegetable",
      price: 500, // 500 yen in cents
      stock: 10,
      isActive: true,
    });

    expect(newProduct).toBeDefined();
    expect(newProduct.name).toBe("Test Vegetable");
    expect(newProduct.price).toBe(500);
  });

  it("should prevent regular user from creating product", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);

    await expect(
      caller.products.create({
        name: "Test Vegetable",
        description: "Fresh test vegetable",
        price: 500,
        stock: 10,
        isActive: true,
      })
    ).rejects.toThrow("Admin access required");
  });

  it("should allow admin to list all products including inactive", async () => {
    const ctx = createAdminContext();
    const caller = appRouter.createCaller(ctx);

    const products = await caller.products.listAll();

    expect(Array.isArray(products)).toBe(true);
  });

  it("should prevent regular user from listing all products", async () => {
    const ctx = createUserContext();
    const caller = appRouter.createCaller(ctx);

    await expect(caller.products.listAll()).rejects.toThrow("Admin access required");
  });
});
