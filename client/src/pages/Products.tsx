import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { ShoppingCart, User, Menu, X } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";
import { getLoginUrl } from "@/const";
import { toast } from "sonner";
import { useState } from "react";

export default function Products() {
  const { user, isAuthenticated } = useAuth();
  const { data: products, isLoading } = trpc.products.list.useQuery();
  const { data: cartItems } = trpc.cart.get.useQuery(undefined, { enabled: isAuthenticated });
  const addToCart = trpc.cart.add.useMutation();
  const utils = trpc.useUtils();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const cartCount = cartItems?.reduce((sum, item) => sum + item.quantity, 0) || 0;

  const handleLogin = () => {
    window.location.href = "/api/test-login";
  };

  const handleAddToCart = async (productId: number) => {
    if (!isAuthenticated) {
      toast.error('カートに追加するにはログインしてください');
      return;
    }

    try {
      await addToCart.mutateAsync({ productId, quantity: 1 });
      toast.success('カートに追加しました');
      utils.cart.get.invalidate();
    } catch (error) {
      toast.error('カートへの追加に失敗しました');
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
                <a className="text-gray-700 hover:text-green-700 transition-colors font-semibold">商品一覧</a>
              </Link>
              {isAuthenticated && user?.role === 'admin' && (
                <Link href="/admin">
                  <a className="text-gray-700 hover:text-green-700 transition-colors">管理画面</a>
                </Link>
              )}
            </nav>

            {/* Mobile Menu Button */}
            <button
              className="md:hidden p-2 hover:bg-gray-100 rounded-lg transition-colors"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? (
                <X className="h-6 w-6 text-gray-700" />
              ) : (
                <Menu className="h-6 w-6 text-gray-700" />
              )}
            </button>

            <div className="hidden md:flex items-center gap-4">
              {isAuthenticated ? (
                <>
                  <Link href="/cart">
                    <Button variant="outline" size="sm" className="relative">
                      <ShoppingCart className="h-4 w-4" />
                      {cartCount > 0 && (
                        <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center">
                          {cartCount}
                        </span>
                      )}
                    </Button>
                  </Link>
                  <div className="flex items-center gap-2">
                    <User className="h-4 w-4" />
                    <span className="text-sm">{user?.name}</span>
                  </div>
                </>
              ) : (
                <Button 
                  size="sm"
                  onClick={() => {
                    window.location.href = '/api/test-login';
                  }}
                >
                  ログイン
                </Button>
              )}
            </div>
          </div>

          {/* Mobile Menu */}
          {mobileMenuOpen && (
            <div className="md:hidden border-t border-gray-200 mt-4 pt-4 pb-4">
              <div className="flex flex-col gap-3">
                <Link href="/products">
                  <a className="text-gray-700 hover:text-green-700 transition-colors block py-2 font-semibold">
                    商品一覧
                  </a>
                </Link>
                {isAuthenticated && user?.role === 'admin' && (
                  <Link href="/admin">
                    <a className="text-gray-700 hover:text-green-700 transition-colors block py-2 font-semibold text-green-700">
                      🔧 管理画面
                    </a>
                  </Link>
                )}
                {isAuthenticated && (
                  <Link href="/cart">
                    <a className="text-gray-700 hover:text-green-700 transition-colors block py-2">
                      🛒 カート {cartCount > 0 && `(${cartCount})`}
                    </a>
                  </Link>
                )}
                {isAuthenticated ? (
                  <div className="py-2 border-t border-gray-200 mt-2">
                    <div className="flex items-center gap-2 text-sm text-gray-700">
                      <User className="h-4 w-4" />
                      <span>{user?.name}</span>
                    </div>
                  </div>
                ) : (
                  <Button 
                    size="sm" 
                    className="w-full"
                  onClick={() => {
                    window.location.href = '/api/test-login';
                  }}
                  >
                    ログイン
                  </Button>
                )}
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Products Grid */}
      <main className="flex-1 py-12">
        <div className="container mx-auto px-4">
          <h1 className="text-4xl font-bold text-gray-900 mb-8">すべての商品</h1>

          {isLoading ? (
            <div className="text-center py-12">読み込み中...</div>
          ) : products && products.length > 0 ? (
            <div className="grid grid-cols-2 md:grid-cols-3 gap-6">
              {products.map((product) => (
                <Card key={product.id} className="overflow-hidden hover:shadow-lg transition-shadow">
                  {product.imageUrl && (
                    <div className="aspect-square overflow-hidden">
                      <img
                        src={product.imageUrl}
                        alt={product.name}
                        className="w-full h-full object-cover hover:scale-105 transition-transform"
                      />
                    </div>
                  )}
                  <CardHeader>
                    <CardTitle className="text-lg">{product.name}</CardTitle>
                    <CardDescription className="line-clamp-2">{product.description}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <p className="text-2xl font-bold text-green-700">¥{(product.price / 100).toLocaleString()}</p>
                    <p className="text-sm text-gray-500 mt-1">在庫: {product.stock}個</p>
                  </CardContent>
                  <CardFooter>
                    <Button
                      className="w-full"
                      onClick={() => handleAddToCart(product.id)}
                      disabled={product.stock === 0 || addToCart.isPending}
                    >
                      <ShoppingCart className="h-4 w-4 mr-2" />
                      {product.stock === 0 ? '在庫切れ' : 'カートに追加'}
                    </Button>
                  </CardFooter>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center text-gray-500 py-12">
              現在、商品は登録されていません
            </div>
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
