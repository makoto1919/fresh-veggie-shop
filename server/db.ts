import { eq, desc, and } from "drizzle-orm";
import * as bcrypt from "bcryptjs";
import { drizzle } from "drizzle-orm/node-postgres";
import { 
  InsertUser, 
  users, 
  products, 
  InsertProduct, 
  Product,
  settings,
  InsertSetting,
  Setting,
  sliderImages,
  InsertSliderImage,
  SliderImage,
  cartItems,
  InsertCartItem,
  CartItem,
  orders,
  InsertOrder,
  Order,
  adminPasswords,
  InsertAdminPassword,
  AdminPassword,
  shippingSettings,
  InsertShippingSetting,
  ShippingSetting
} from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    const { Client } = await import('pg');
    const client = new Client({
      connectionString: process.env.DATABASE_URL,
    });
    await client.connect();
    try {
      _db = drizzle(client);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    // PostgreSQL does not support onDuplicateKeyUpdate directly.
  // We will use a select and update/insert pattern.
  const existingUser = await db.select().from(users).where(eq(users.openId, values.openId)).limit(1);

  if (existingUser.length > 0) {
    await db.update(users).set(updateSet).where(eq(users.openId, values.openId));
  } else {
    await db.insert(users).values(values);
  }

  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Product queries
export async function getAllProducts(): Promise<Product[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(products).orderBy(desc(products.createdAt));
}

export async function getActiveProducts(): Promise<Product[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(products).where(eq(products.isActive, true)).orderBy(desc(products.createdAt));
}

export async function getProductById(id: number): Promise<Product | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(products).where(eq(products.id, id)).limit(1);
  return result[0];
}

export async function createProduct(product: InsertProduct): Promise<Product> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(products).values(product);
    const insertedId = result[0].id;
  const newProduct = await getProductById(insertedId);
  if (!newProduct) throw new Error("Failed to retrieve created product");
  return newProduct;
}

export async function updateProduct(id: number, product: Partial<InsertProduct>): Promise<Product> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(products).set(product).where(eq(products.id, id));
  const updated = await getProductById(id);
  if (!updated) throw new Error("Failed to retrieve updated product");
  return updated;
}

export async function deleteProduct(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(products).where(eq(products.id, id));
}

// Settings queries
export async function getSetting(key: string): Promise<string | null> {
  const db = await getDb();
  if (!db) return null;
  const result = await db.select().from(settings).where(eq(settings.key, key)).limit(1);
  return result[0]?.value ?? null;
}

export async function setSetting(key: string, value: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.insert(settings).values({ key, value }).onConflictDoUpdate({ target: settings.key, set: { value } });
}

export async function getAllSettings(): Promise<Setting[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(settings);
}

// Slider images queries
export async function getActiveSliderImages(): Promise<SliderImage[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(sliderImages).where(eq(sliderImages.isActive, true)).orderBy(sliderImages.displayOrder);
}

export async function getAllSliderImages(): Promise<SliderImage[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(sliderImages).orderBy(sliderImages.displayOrder);
}

export async function createSliderImage(image: InsertSliderImage): Promise<SliderImage> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(sliderImages).values(image);
    const insertedId = result[0].id;
  const newImage = await db.select().from(sliderImages).where(eq(sliderImages.id, insertedId)).limit(1);
  if (!newImage[0]) throw new Error("Failed to retrieve created slider image");
  return newImage[0];
}

export async function deleteSliderImage(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(sliderImages).where(eq(sliderImages.id, id));
}

export async function updateSliderImageOrder(id: number, displayOrder: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(sliderImages).set({ displayOrder }).where(eq(sliderImages.id, id));
}

// Cart queries
export async function getCartByUserId(userId: number): Promise<CartItem[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(cartItems).where(eq(cartItems.userId, userId));
}

export async function addToCart(item: InsertCartItem): Promise<CartItem> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  // Check if item already exists in cart
  const existing = await db.select().from(cartItems)
    .where(and(eq(cartItems.userId, item.userId), eq(cartItems.productId, item.productId)))
    .limit(1);
  
  if (existing[0]) {
    // Update quantity
    const newQuantity = existing[0].quantity + (item.quantity || 1);
    await db.update(cartItems).set({ quantity: newQuantity }).where(eq(cartItems.id, existing[0].id));
    const updated = await db.select().from(cartItems).where(eq(cartItems.id, existing[0].id)).limit(1);
    return updated[0]!;
  } else {
    // Insert new item
    const result = await db.insert(cartItems).values(item);
    const insertedId = result[0].id;
    const newItem = await db.select().from(cartItems).where(eq(cartItems.id, insertedId)).limit(1);
    if (!newItem[0]) throw new Error("Failed to retrieve created cart item");
    return newItem[0];
  }
}

export async function updateCartItemQuantity(id: number, quantity: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  if (quantity <= 0) {
    await db.delete(cartItems).where(eq(cartItems.id, id));
  } else {
    await db.update(cartItems).set({ quantity }).where(eq(cartItems.id, id));
  }
}

export async function removeFromCart(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(cartItems).where(eq(cartItems.id, id));
}

export async function clearCart(userId: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(cartItems).where(eq(cartItems.userId, userId));
}

// Order queries
export async function createOrder(order: InsertOrder): Promise<Order> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(orders).values(order);
    const insertedId = result[0].id;
  const newOrder = await db.select().from(orders).where(eq(orders.id, insertedId)).limit(1);
  if (!newOrder[0]) throw new Error("Failed to retrieve created order");
  return newOrder[0];
}

export async function getOrderById(id: number): Promise<Order | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(orders).where(eq(orders.id, id)).limit(1);
  return result[0];
}

export async function getOrdersByUserId(userId: number): Promise<Order[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(orders).where(eq(orders.userId, userId)).orderBy(desc(orders.createdAt));
}

export async function getAllOrders(): Promise<Order[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(orders).orderBy(desc(orders.createdAt));
}

export async function updateOrder(id: number, data: Partial<InsertOrder>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(orders).set(data).where(eq(orders.id, id));
}

export async function updateOrderStatus(id: number, status: "pending" | "completed" | "cancelled"): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(orders).set({ status }).where(eq(orders.id, id));
}

export async function getOrderByStripeSessionId(sessionId: string): Promise<Order | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(orders).where(eq(orders.stripeCheckoutSessionId, sessionId)).limit(1);
  return result[0];
}

// Admin password queries
export async function getAdminPassword(): Promise<AdminPassword | undefined> {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(adminPasswords).limit(1);
  return result[0];
}

export async function setAdminPassword(password: string): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  
  const passwordHash = await bcrypt.hash(password, 10);
  
  // Check if password exists
  const existing = await getAdminPassword();
  
  if (existing) {
    // Update existing password
    await db.update(adminPasswords).set({ passwordHash }).where(eq(adminPasswords.id, existing.id));
  } else {
    // Insert new password
    await db.insert(adminPasswords).values({ passwordHash });
  }
}

export async function verifyAdminPassword(password: string): Promise<boolean> {
  const adminPassword = await getAdminPassword();
  if (!adminPassword) return false;
  return bcrypt.compare(password, adminPassword.passwordHash);
}

// Shipping settings queries
export async function getShippingSettings(): Promise<ShippingSetting[]> {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(shippingSettings).where(eq(shippingSettings.isActive, true)).orderBy(shippingSettings.displayOrder);
}

export async function createShippingSetting(data: InsertShippingSetting): Promise<ShippingSetting> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const result = await db.insert(shippingSettings).values(data);
  const id = result[0]?.id as number;
  const created = await db.select().from(shippingSettings).where(eq(shippingSettings.id, id)).limit(1);
  return created[0]!;
}

export async function updateShippingSetting(id: number, data: Partial<InsertShippingSetting>): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.update(shippingSettings).set(data).where(eq(shippingSettings.id, id));
}

export async function deleteShippingSetting(id: number): Promise<void> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  await db.delete(shippingSettings).where(eq(shippingSettings.id, id));
}
