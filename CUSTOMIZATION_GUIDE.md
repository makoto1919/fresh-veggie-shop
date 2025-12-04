# テンプレートカスタマイズガイド

このガイドでは、テンプレートをカスタマイズする方法を説明します。

## 1. サイト情報のカスタマイズ

### サイトタイトルとロゴの変更

`package.json`を編集して、以下の値を変更します：

```json
{
  "name": "your-store-name",
  "description": "Your store description"
}
```

管理画面の設定ページから、サイトタイトルとロゴを変更することもできます。

### ブランドカラーの変更

`client/src/index.css`を編集して、カラースキームをカスタマイズします：

```css
@layer base {
  :root {
    --background: 0 0% 100%;
    --foreground: 0 0% 3.6%;
    --primary: 142 71% 45%;  /* 緑色 */
    --primary-foreground: 0 0% 100%;
    /* その他のカラー定義 */
  }
}
```

## 2. 商品情報のカスタマイズ

### カスタムフィールドの追加

`drizzle/schema.ts`の`products`テーブルを編集します：

```typescript
export const products = mysqlTable("products", {
  id: int("id").autoincrement().primaryKey(),
  name: varchar("name", { length: 255 }).notNull(),
  description: text("description"),
  price: int("price").notNull(),
  stock: int("stock").notNull().default(0),
  imageUrl: text("imageUrl"),
  
  // カスタムフィールドを追加
  category: varchar("category", { length: 100 }), // カテゴリー
  origin: varchar("origin", { length: 100 }), // 産地
  harvestDate: date("harvestDate"), // 収穫日
  organic: boolean("organic").default(false), // オーガニック認証
  
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});
```

その後、以下のコマンドを実行してマイグレーションします：

```bash
pnpm db:push
```

### UIでのカスタムフィールド表示

`client/src/pages/AdminProducts.tsx`を編集して、新しいフィールドの入力フォームを追加します：

```tsx
<div className="space-y-2">
  <Label htmlFor="origin">産地</Label>
  <Input
    id="origin"
    type="text"
    value={formData.origin || ''}
    onChange={(e) => setFormData({ ...formData, origin: e.target.value })}
    placeholder="例：北海道"
  />
</div>
```

## 3. デザインのカスタマイズ

### テンプレートの追加

`client/src/pages/AdminDesign.tsx`を編集して、新しいデザインテンプレートを追加します：

```tsx
const designTemplates = [
  {
    id: 'default',
    name: 'デフォルト',
    colors: {
      primary: '#22c55e',
      secondary: '#f3f4f6',
    }
  },
  {
    id: 'warm',
    name: 'ウォーム',
    colors: {
      primary: '#f97316',
      secondary: '#fef3c7',
    }
  },
  // 新しいテンプレートを追加
  {
    id: 'cool',
    name: 'クール',
    colors: {
      primary: '#0ea5e9',
      secondary: '#e0f2fe',
    }
  },
];
```

### フォントのカスタマイズ

`client/index.html`を編集して、Google Fontsから新しいフォントを読み込みます：

```html
<link href="https://fonts.googleapis.com/css2?family=Noto+Sans+JP:wght@400;700&display=swap" rel="stylesheet">
```

その後、`client/src/index.css`でフォントを適用します：

```css
@layer base {
  body {
    font-family: 'Noto Sans JP', sans-serif;
  }
}
```

## 4. 送料設定のカスタマイズ

### 送料タイプの追加

`drizzle/schema.ts`の`shipping_settings`テーブルを確認します：

```typescript
export const shippingSettings = mysqlTable("shipping_settings", {
  id: int("id").autoincrement().primaryKey(),
  type: mysqlEnum("type", ["free", "flat", "by_region"]).notNull(),
  // ...
});
```

新しい送料タイプを追加する場合は、enumを拡張します：

```typescript
type: mysqlEnum("type", ["free", "flat", "by_region", "by_weight"]).notNull(),
```

### 送料計算ロジックのカスタマイズ

`server/routers.ts`の`createCheckoutSession`関数内で、送料計算ロジックをカスタマイズします：

```typescript
// 送料を計算
let shippingCost = 0;
if (shippingType === 'flat') {
  shippingCost = 500; // 一律500円
} else if (shippingType === 'by_region') {
  // 地域別送料の計算
  shippingCost = calculateRegionalShipping(customerRegion);
}
```

## 5. メール通知のカスタマイズ

### 通知メールの内容変更

`server/routers.ts`の`createCheckoutSession`関数内で、通知メール内容をカスタマイズします：

```typescript
// 注文通知を送信
await notifyOwner({
  title: `新しい注文が入りました！（注文ID: ${orderId}）`,
  content: `
    顧客名: ${customerName}
    連絡先: ${customerEmail}
    商品数: ${items.length}
    合計金額: ¥${totalAmount}
    
    詳細は管理画面の注文履歴をご確認ください。
  `,
});
```

### メール送信タイミングのカスタマイズ

注文確定時、発送時など、異なるタイミングでメール送信することができます。

## 6. 決済処理のカスタマイズ

### Stripe決済フローの変更

`server/routers.ts`の`createCheckoutSession`関数でStripe設定をカスタマイズします：

```typescript
const session = await stripe.checkout.sessions.create({
  payment_method_types: ['card'],
  line_items: lineItems,
  mode: 'payment',
  success_url: `${process.env.VITE_FRONTEND_URL}/order-success?session_id={CHECKOUT_SESSION_ID}`,
  cancel_url: `${process.env.VITE_FRONTEND_URL}/cart`,
  // カスタム設定を追加
  customer_email: customerEmail,
  metadata: {
    orderId: orderId.toString(),
  },
});
```

## 7. データベーススキーマの拡張

### 新しいテーブルの追加

`drizzle/schema.ts`に新しいテーブルを追加します：

```typescript
export const reviews = mysqlTable("reviews", {
  id: int("id").autoincrement().primaryKey(),
  productId: int("productId").notNull().references(() => products.id),
  userId: int("userId").notNull().references(() => users.id),
  rating: int("rating").notNull(), // 1-5
  comment: text("comment"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Review = typeof reviews.$inferSelect;
export type InsertReview = typeof reviews.$inferInsert;
```

その後、`pnpm db:push`を実行してマイグレーションします。

## 8. API エンドポイントの追加

### 新しいtRPCプロシージャの作成

`server/routers.ts`に新しいプロシージャを追加します：

```typescript
export const appRouter = router({
  // 既存のルーター...
  
  reviews: router({
    list: publicProcedure
      .input(z.object({ productId: z.number() }))
      .query(async ({ input }) => {
        // レビュー一覧を取得
        return await getReviewsByProductId(input.productId);
      }),
    
    create: protectedProcedure
      .input(z.object({
        productId: z.number(),
        rating: z.number().min(1).max(5),
        comment: z.string(),
      }))
      .mutation(async ({ ctx, input }) => {
        // レビューを作成
        return await createReview(ctx.user.id, input);
      }),
  }),
});
```

### フロントエンドでのAPI呼び出し

`client/src/pages/`のコンポーネントで新しいAPIを呼び出します：

```tsx
const { data: reviews } = trpc.reviews.list.useQuery({ productId });
const createReview = trpc.reviews.create.useMutation();
```

## 9. テストの追加

### ユニットテストの作成

`server/reviews.test.ts`を作成して、新しい機能をテストします：

```typescript
import { describe, it, expect } from 'vitest';
import { appRouter } from './routers';

describe('reviews', () => {
  it('should list reviews for a product', async () => {
    const caller = appRouter.createCaller({
      user: null,
      req: {} as any,
      res: {} as any,
    });
    
    const reviews = await caller.reviews.list({ productId: 1 });
    expect(Array.isArray(reviews)).toBe(true);
  });
});
```

テストを実行します：

```bash
pnpm test
```

## 10. デプロイ前のチェックリスト

- [ ] サイトタイトルとロゴを変更
- [ ] ブランドカラーをカスタマイズ
- [ ] Stripe APIキーを設定
- [ ] 購入通知メールアドレスを設定
- [ ] カスタムドメインを設定（オプション）
- [ ] 商品を登録
- [ ] スライダー画像をアップロード
- [ ] デザインテンプレートを選択
- [ ] 管理画面パスワードを変更
- [ ] テスト決済を実行
- [ ] すべてのページが正常に表示されることを確認

## トラブルシューティング

### マイグレーションエラー

```bash
# マイグレーションをリセット
pnpm db:push --force
```

### ビルドエラー

```bash
# キャッシュをクリア
rm -rf .next dist node_modules/.vite

# 再度ビルド
pnpm build
```

### データベース接続エラー

- DATABASE_URLが正しく設定されているか確認
- データベースサーバーが起動しているか確認
- ユーザー権限が正しいか確認

## サポート

カスタマイズに関する質問や問題がある場合は、ドキュメントを参照するか、開発チームにお問い合わせください。
