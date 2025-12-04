import { drizzle } from "drizzle-orm/mysql2";
import { adminPasswords } from "../drizzle/schema.js";
import * as bcrypt from "bcryptjs";

const db = drizzle(process.env.DATABASE_URL);

async function setDefaultPassword() {
  console.log("Setting default admin password...");
  
  const passwordHash = await bcrypt.hash("123456", 10);
  
  // Check if password exists
  const existing = await db.select().from(adminPasswords).limit(1);
  
  if (existing.length > 0) {
    console.log("Password already exists. Skipping...");
  } else {
    await db.insert(adminPasswords).values({ passwordHash });
    console.log("Default password (123456) has been set!");
  }
  
  process.exit(0);
}

setDefaultPassword().catch((error) => {
  console.error("Failed to set password:", error);
  process.exit(1);
});
