import DashboardLayout from "@/components/DashboardLayout";
import { Package, Settings, Image, CreditCard, ShoppingCart } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Link, useLocation } from "wouter";
import { useEffect } from "react";
import { trpc } from "@/lib/trpc";

export default function Admin() {
  const [, setLocation] = useLocation();
  const { data: hasPassword } = trpc.adminAuth.hasPassword.useQuery();

  useEffect(() => {
    if (hasPassword) {
      const isAuthenticated = sessionStorage.getItem('admin_authenticated');
      if (!isAuthenticated) {
        setLocation('/admin/login');
      }
    }
  }, [hasPassword, setLocation]);

  return (
    <DashboardLayout>
      <div className="container py-4 sm:py-8 px-2 sm:px-4">
        <h1 className="text-2xl sm:text-3xl font-bold mb-4 sm:mb-8">管理画面</h1>
        
        <div className="grid gap-3 sm:gap-6 grid-cols-2 md:grid-cols-2 lg:grid-cols-3">
          <Link href="/admin/products">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow h-full">
              <CardHeader className="p-3 sm:p-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <Package className="h-4 w-4 sm:h-5 sm:w-5" />
                  商品管理
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm hidden sm:block">
                  商品の追加、編集、削除を行います
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/admin/sliders">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow h-full">
              <CardHeader className="p-3 sm:p-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <Image className="h-4 w-4 sm:h-5 sm:w-5" />
                  スライダー管理
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm hidden sm:block">
                  トップページのスライダー画像を管理します
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/admin/design">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow h-full">
              <CardHeader className="p-3 sm:p-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
                  デザイン設定
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm hidden sm:block">
                  サイトのデザインテンプレートを変更します
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/admin/stripe">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow h-full">
              <CardHeader className="p-3 sm:p-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <CreditCard className="h-4 w-4 sm:h-5 sm:w-5" />
                  Stripe設定
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm hidden sm:block">
                  Stripe APIキーを設定します
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/admin/orders">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow h-full">
              <CardHeader className="p-3 sm:p-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <ShoppingCart className="h-4 w-4 sm:h-5 sm:w-5" />
                  注文履歴
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm hidden sm:block">
                  注文履歴を確認します
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>

          <Link href="/admin/settings">
            <Card className="cursor-pointer hover:shadow-lg transition-shadow h-full">
              <CardHeader className="p-3 sm:p-6">
                <CardTitle className="flex items-center gap-2 text-base sm:text-lg">
                  <Settings className="h-4 w-4 sm:h-5 sm:w-5" />
                  システム設定
                </CardTitle>
                <CardDescription className="text-xs sm:text-sm hidden sm:block">
                  スライダー秒数・パスワード変更
                </CardDescription>
              </CardHeader>
            </Card>
          </Link>
        </div>
      </div>
    </DashboardLayout>
  );
}
