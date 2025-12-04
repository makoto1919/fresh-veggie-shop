import { drizzle } from "drizzle-orm/mysql2";
import mysql from "mysql2/promise";
import { products, sliderImages } from "../drizzle/schema.js";

// Parse DATABASE_URL
const url = new URL(process.env.DATABASE_URL);
const connection = await mysql.createConnection({
  host: url.hostname,
  user: url.username,
  password: url.password,
  database: url.pathname.slice(1),
});
const db = drizzle(connection);

const sampleProducts = [
  {
    name: "新鮮トマト",
    description: "甘みと酸味のバランスが絶妙な完熟トマトです。サラダやパスタに最適です。",
    price: 350,
    stock: 50,
    imageUrl: "https://images.unsplash.com/photo-1546094096-0df4bcaaa337?w=800&auto=format&fit=crop",
    isActive: true,
  },
  {
    name: "有機レタス",
    description: "農薬不使用で育てた新鮮なレタス。シャキシャキの食感をお楽しみください。",
    price: 280,
    stock: 40,
    imageUrl: "https://images.unsplash.com/photo-1622206151226-18ca2c9ab4a1?w=800&auto=format&fit=crop",
    isActive: true,
  },
  {
    name: "きゅうり",
    description: "みずみずしくて歯ごたえ抜群のきゅうり。サラダや漬物に最適です。",
    price: 200,
    stock: 60,
    imageUrl: "https://images.unsplash.com/photo-1604977042946-1eecc30f269e?w=800&auto=format&fit=crop",
    isActive: true,
  },
  {
    name: "にんじん",
    description: "甘みが強く栄養豊富なにんじん。煮物やジュースに最適です。",
    price: 250,
    stock: 45,
    imageUrl: "https://images.unsplash.com/photo-1598170845058-32b9d6a5da37?w=800&auto=format&fit=crop",
    isActive: true,
  },
  {
    name: "じゃがいも",
    description: "ホクホクで美味しいじゃがいも。カレーやコロッケに最適です。",
    price: 300,
    stock: 55,
    imageUrl: "https://images.unsplash.com/photo-1518977676601-b53f82aba655?w=800&auto=format&fit=crop",
    isActive: true,
  },
  {
    name: "ほうれん草",
    description: "鉄分豊富で栄養満点のほうれん草。おひたしや炒め物に最適です。",
    price: 220,
    stock: 35,
    imageUrl: "https://images.unsplash.com/photo-1576045057995-568f588f82fb?w=800&auto=format&fit=crop",
    isActive: true,
  },
  {
    name: "ブロッコリー",
    description: "ビタミンCたっぷりの新鮮ブロッコリー。茹でてサラダやシチューに。",
    price: 320,
    stock: 30,
    imageUrl: "https://images.unsplash.com/photo-1459411621453-7b03977f4bfc?w=800&auto=format&fit=crop",
    isActive: true,
  },
  {
    name: "玉ねぎ",
    description: "甘みが強く料理の基本となる玉ねぎ。炒め物や煮物に欠かせません。",
    price: 180,
    stock: 70,
    imageUrl: "https://images.unsplash.com/photo-1508747703725-719777637510?w=800&auto=format&fit=crop",
    isActive: true,
  },
  {
    name: "ピーマン",
    description: "肉厚でジューシーなピーマン。炒め物や肉詰めに最適です。",
    price: 240,
    stock: 40,
    imageUrl: "https://images.unsplash.com/photo-1563565375-f3fdfdbefa83?w=800&auto=format&fit=crop",
    isActive: true,
  },
  {
    name: "なす",
    description: "柔らかくて美味しいなす。焼きなすや煮浸しに最適です。",
    price: 260,
    stock: 38,
    imageUrl: "https://images.unsplash.com/photo-1659261200833-ec8761558af7?w=800&auto=format&fit=crop",
    isActive: true,
  },
];

const sampleSliders = [
  {
    imageUrl: "https://images.unsplash.com/photo-1540420773420-3366772f4999?w=1200&auto=format&fit=crop",
    displayOrder: 1,
    isActive: true,
  },
  {
    imageUrl: "https://images.unsplash.com/photo-1488459716781-31db52582fe9?w=1200&auto=format&fit=crop",
    displayOrder: 2,
    isActive: true,
  },
  {
    imageUrl: "https://images.unsplash.com/photo-1610348725531-843dff563e2c?w=1200&auto=format&fit=crop",
    displayOrder: 3,
    isActive: true,
  },
];

async function seed() {
  console.log("Starting seed...");

  // Insert products
  console.log("Inserting products...");
  for (const product of sampleProducts) {
    await db.insert(products).values(product);
  }
  console.log(`Inserted ${sampleProducts.length} products`);

  // Insert slider images
  console.log("Inserting slider images...");
  for (const slider of sampleSliders) {
    await db.insert(sliderImages).values(slider);
  }
  console.log(`Inserted ${sampleSliders.length} slider images`);

  console.log("Seed completed!");
  process.exit(0);
}

seed().catch((error) => {
  console.error("Seed failed:", error);
  process.exit(1);
});
