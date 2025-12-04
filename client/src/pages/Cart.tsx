import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Minus, Plus, Trash2, User, ShoppingCart } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { toast } from "sonner";

export default function Cart() {
  const [, setLocation] = useLocation();
  const { user, isAuthenticated } = useAuth();
  const { data: cartItems, isLoading } = trpc.cart.get.useQuery();
  const updateQuantity = trpc.cart.updateQuantity.useMutation();
  const removeItem = trpc.cart.remove.useMutation();
  const createCheckout = trpc.orders.createCheckoutSession.useMutation();
  const utils = trpc.useUtils();

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen flex flex-col bg-gradient-to-b from-green-50 to-white">
        <header className="bg-white shadow-sm">
          <div className="container mx-auto px-4 py-4">
            <Link href="/">
              <h1 className="text-2xl font-bold text-green-700 cursor-pointer">採れたて野菜販売</h1>
            </Link>
          </div>
        </header>
        <main className="flex-1 flex items-center justify-center">
          <Card className="max-w-md">
            <CardHeader>
              <CardTitle>ログインが必要です</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-gray-600 mb-4">カートを表示するにはログインしてください</p>
              <Button asChild className="w-full">
                <a href={getLoginUrl()}>ログイン</a>
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    );
  }

  const cartCount = cartItems?.reduce((sum, item) => sum + item.quantity, 0) || 0;
  const totalAmount = cartItems?.reduce((sum, item) => {
    const price = item.product?.price || 0;
    return sum + price * item.quantity;
  }, 0) || 0;

  const handleUpdateQuantity = async (id: number, quantity: number) => {
    try {
      await updateQuantity.mutateAsync({ id, quantity });
      utils.cart.get.invalidate();
    } catch (error) {
      toast.error('数量の更新に失敗しました');
    }
  };

  const handleRemove = async (id: number) => {
    try {
      await removeItem.mutateAsync({ id });
      toast.success('商品を削除しました');
      utils.cart.get.invalidate();
    } catch (error) {
      toast.error('削除に失敗しました');
    }
  };

  const handleCheckout = async () => {
    if (!cartItems || cartItems.length === 0) {
      toast.error('カートが空です');
      return;
    }

    try {
      const items = cartItems.map(item => ({
        productId: item.productId,
        quantity: item.quantity,
      }));

      const result = await createCheckout.mutateAsync({ items });
      
      if (result.sessionUrl) {
        window.open(result.sessionUrl, '_blank');
        toast.success('決済ページを開きました');
      }
    } catch (error: any) {
      if (error.message?.includes('Stripe is not configured')) {
        toast.error('決済機能が設定されていません。管理者にお問い合わせください。');
      } else {
        toast.error('決済の開始に失敗しました');
      }
    }
  };

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-green-50 to-white">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex justify-between items-center">
            <Link href="/">
              <h1 className="text-2xl font-bold text-green-700 cursor-pointer">採れたて野菜販売</h1>
            </Link>
            
            <nav className="hidden md:flex items-center gap-6">
              <Link href="/products">
                <a className="text-gray-700 hover:text-green-700 transition-colors">商品一覧</a>
              </Link>
              {user?.role === 'admin' && (
                <Link href="/admin">
                  <a className="text-gray-700 hover:text-green-700 transition-colors">管理画面</a>
                </Link>
              )}
            </nav>

            <div className="flex items-center gap-4">
              <div className="flex items-center gap-2">
                <User className="h-4 w-4" />
                <span className="text-sm">{user?.name}</span>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Cart Content */}
      <main className="flex-1 py-12">
        <div className="container mx-auto px-4 max-w-4xl">
          <h1 className="text-4xl font-bold text-gray-900 mb-8">ショッピングカート</h1>

          {isLoading ? (
            <div className="text-center py-12">読み込み中...</div>
          ) : cartItems && cartItems.length > 0 ? (
            <div className="grid gap-8 lg:grid-cols-3">
              <div className="lg:col-span-2 space-y-4">
                {cartItems.map((item) => (
                  <Card key={item.id}>
                    <CardContent className="p-6">
                      <div className="flex gap-4">
                        {item.product?.imageUrl && (
                          <img
                            src={item.product.imageUrl}
                            alt={item.product.name}
                            className="w-24 h-24 object-cover rounded"
                          />
                        )}
                        <div className="flex-1">
                          <h3 className="font-semibold text-lg">{item.product?.name}</h3>
                          <p className="text-gray-600 text-sm mb-2">{item.product?.description}</p>
                          <p className="text-xl font-bold text-green-700">
                            ¥{((item.product?.price || 0) / 100).toLocaleString()}
                          </p>
                        </div>
                        <div className="flex flex-col items-end gap-2">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleRemove(item.id)}
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                          <div className="flex items-center gap-2">
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleUpdateQuantity(item.id, item.quantity - 1)}
                              disabled={item.quantity <= 1}
                            >
                              <Minus className="h-4 w-4" />
                            </Button>
                            <span className="w-12 text-center">{item.quantity}</span>
                            <Button
                              variant="outline"
                              size="sm"
                              onClick={() => handleUpdateQuantity(item.id, item.quantity + 1)}
                              disabled={item.quantity >= (item.product?.stock || 0)}
                            >
                              <Plus className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>

              <div>
                <Card className="sticky top-24">
                  <CardHeader>
                    <CardTitle>注文概要</CardTitle>
                  </CardHeader>
                  <CardContent className="space-y-4">
                    <div className="flex justify-between">
                      <span className="text-gray-600">商品点数</span>
                      <span className="font-semibold">{cartCount}点</span>
                    </div>
                    <div className="flex justify-between text-lg font-bold">
                      <span>合計</span>
                      <span className="text-green-700">¥{(totalAmount / 100).toLocaleString()}</span>
                    </div>
                  </CardContent>
                  <CardFooter>
                    <Button
                      className="w-full"
                      size="lg"
                      onClick={handleCheckout}
                      disabled={createCheckout.isPending}
                    >
                      {createCheckout.isPending ? '処理中...' : 'レジに進む'}
                    </Button>
                  </CardFooter>
                </Card>
              </div>
            </div>
          ) : (
            <Card>
              <CardContent className="p-12 text-center">
                <ShoppingCart className="h-16 w-16 mx-auto text-gray-400 mb-4" />
                <p className="text-gray-600 mb-4">カートは空です</p>
                <Button asChild>
                  <Link href="/products">商品を見る</Link>
                </Button>
              </CardContent>
            </Card>
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-8 mt-auto">
        <div className="container mx-auto px-4 text-center">
          <p className="text-gray-400">© 2024 採れたて野菜販売. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
