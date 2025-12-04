import { Button } from "@/components/ui/button";
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { CheckCircle } from "lucide-react";
import { Link, useLocation } from "wouter";
import { useEffect } from "react";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";

export default function OrderSuccess() {
  const [location] = useLocation();
  const completeOrder = trpc.orders.completeOrder.useMutation();
  const clearCart = trpc.cart.clear.useMutation();
  const utils = trpc.useUtils();

  useEffect(() => {
    const params = new URLSearchParams(location.split('?')[1]);
    const sessionId = params.get('session_id');

    if (sessionId) {
      completeOrder.mutateAsync({ sessionId })
        .then(() => {
          clearCart.mutateAsync();
          utils.cart.get.invalidate();
        })
        .catch((error) => {
          console.error('Order completion error:', error);
        });
    }
  }, [location]);

  return (
    <div className="min-h-screen flex flex-col bg-gradient-to-b from-green-50 to-white">
      <header className="bg-white shadow-sm">
        <div className="container mx-auto px-4 py-4">
          <Link href="/">
            <h1 className="text-2xl font-bold text-green-700 cursor-pointer">採れたて野菜販売</h1>
          </Link>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center py-12">
        <Card className="max-w-md">
          <CardHeader className="text-center">
            <div className="mx-auto mb-4 w-16 h-16 bg-green-100 rounded-full flex items-center justify-center">
              <CheckCircle className="h-10 w-10 text-green-600" />
            </div>
            <CardTitle className="text-2xl">ご注文ありがとうございます！</CardTitle>
          </CardHeader>
          <CardContent className="text-center space-y-4">
            <p className="text-gray-600">
              ご注文が正常に完了しました。
            </p>
            <p className="text-gray-600">
              注文の詳細はメールでお送りいたします。
            </p>
            <p className="text-sm text-gray-500">
              商品の発送まで今しばらくお待ちください。
            </p>
          </CardContent>
          <CardFooter className="flex gap-4">
            <Button asChild variant="outline" className="flex-1">
              <Link href="/products">買い物を続ける</Link>
            </Button>
            <Button asChild className="flex-1">
              <Link href="/">トップページへ</Link>
            </Button>
          </CardFooter>
        </Card>
      </main>

      <footer className="bg-gray-900 text-white py-8 mt-auto">
        <div className="container mx-auto px-4 text-center">
          <p className="text-gray-400">© 2024 採れたて野菜販売. All rights reserved.</p>
        </div>
      </footer>
    </div>
  );
}
