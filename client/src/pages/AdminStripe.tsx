import DashboardLayout from "@/components/DashboardLayout";
import AdminHeader from "@/components/AdminHeader";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { AlertCircle, CheckCircle2 } from "lucide-react";
import { useState, useEffect } from "react";
import { toast } from "sonner";

export default function AdminStripe() {
  const { data: apiKey, isLoading } = trpc.settings.get.useQuery({ key: "stripe_secret_key" });
  const setSetting = trpc.settings.set.useMutation();
  const [secretKey, setSecretKey] = useState("");
  const [isConfigured, setIsConfigured] = useState(false);

  useEffect(() => {
    if (apiKey) {
      setSecretKey(apiKey);
      setIsConfigured(true);
    }
  }, [apiKey]);

  const handleSave = async () => {
    if (!secretKey.startsWith('sk_')) {
      toast.error('有効なStripe Secret Keyを入力してください（sk_で始まる必要があります）');
      return;
    }

    try {
      await setSetting.mutateAsync({
        key: "stripe_secret_key",
        value: secretKey,
      });
      toast.success("Stripe APIキーを保存しました");
      setIsConfigured(true);
    } catch (error) {
      toast.error("保存に失敗しました");
    }
  };

  return (
    <DashboardLayout>
      <div className="container py-8 max-w-4xl">
        <AdminHeader title="Stripe設定" />

        {isLoading ? (
          <div>読み込み中...</div>
        ) : (
          <div className="space-y-6">
            {isConfigured ? (
              <Alert>
                <CheckCircle2 className="h-4 w-4" />
                <AlertDescription>
                  Stripe APIキーが設定されています。決済機能が有効です。
                </AlertDescription>
              </Alert>
            ) : (
              <Alert variant="destructive">
                <AlertCircle className="h-4 w-4" />
                <AlertDescription>
                  Stripe APIキーが設定されていません。決済機能を有効にするには、APIキーを設定してください。
                </AlertDescription>
              </Alert>
            )}

            <Card>
              <CardHeader>
                <CardTitle>Stripe Secret Key</CardTitle>
                <CardDescription>
                  Stripeダッシュボードから取得したSecret Keyを入力してください
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="grid gap-4">
                  <div className="grid gap-2">
                    <Label htmlFor="secretKey">Secret Key</Label>
                    <Input
                      id="secretKey"
                      type="password"
                      value={secretKey}
                      onChange={(e) => setSecretKey(e.target.value)}
                      placeholder="sk_test_... または sk_live_..."
                    />
                    <p className="text-sm text-muted-foreground">
                      テスト環境では sk_test_ で始まるキー、本番環境では sk_live_ で始まるキーを使用してください
                    </p>
                  </div>

                  <div className="mt-4">
                    <Button onClick={handleSave} disabled={setSetting.isPending || !secretKey}>
                      {setSetting.isPending ? "保存中..." : "保存"}
                    </Button>
                  </div>
                </div>
              </CardContent>
            </Card>

            <Card>
              <CardHeader>
                <CardTitle>Stripeアカウントの設定方法</CardTitle>
              </CardHeader>
              <CardContent className="prose prose-sm max-w-none">
                <ol className="space-y-2">
                  <li>
                    <a href="https://dashboard.stripe.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">
                      Stripeダッシュボード
                    </a>
                    にログインします
                  </li>
                  <li>「開発者」→「APIキー」に移動します</li>
                  <li>「シークレットキー」をコピーして上記のフィールドに貼り付けます</li>
                  <li>テスト環境では「テストモード」のキーを使用してください</li>
                  <li>本番環境に移行する際は、本番モードのキーに切り替えてください</li>
                </ol>
              </CardContent>
            </Card>
          </div>
        )}
      </div>
    </DashboardLayout>
  );
}
