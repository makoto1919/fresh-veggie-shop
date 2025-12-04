import DashboardLayout from "@/components/DashboardLayout";
import AdminHeader from "@/components/AdminHeader";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState, useEffect } from "react";
import { toast } from "sonner";
import { trpc } from "@/lib/trpc";

export default function AdminSettings() {
  const [sliderInterval, setSliderInterval] = useState("5");
  const [notificationEmail, setNotificationEmail] = useState("");
  const [customDomain, setCustomDomain] = useState("");
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const changePassword = trpc.adminAuth.changePassword.useMutation();
  const updateSetting = trpc.settings.updateSetting.useMutation();
  const { data: currentNotificationEmail } = trpc.settings.get.useQuery({ key: 'notification_email' });
  const { data: currentCustomDomain } = trpc.settings.get.useQuery({ key: 'custom_domain' });

  useEffect(() => {
    if (currentNotificationEmail) {
      setNotificationEmail(currentNotificationEmail);
    }
  }, [currentNotificationEmail]);

  useEffect(() => {
    if (currentCustomDomain) {
      setCustomDomain(currentCustomDomain);
    }
  }, [currentCustomDomain]);

  const handleSliderIntervalChange = async () => {
    try {
      await updateSetting.mutateAsync({
        key: "slider_interval",
        value: sliderInterval,
      });
      toast.success("スライダー秒数を更新しました");
    } catch (error) {
      toast.error("更新に失敗しました");
    }
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();

    if (newPassword.length < 6) {
      toast.error("新しいパスワードは6文字以上で設定してください");
      return;
    }

    if (newPassword !== confirmPassword) {
      toast.error("新しいパスワードが一致しません");
      return;
    }

    try {
      await changePassword.mutateAsync({
        currentPassword,
        newPassword,
      });
      toast.success("パスワードを変更しました");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    } catch (error) {
      toast.error("パスワード変更に失敗しました");
    }
  };

  return (
    <DashboardLayout>
      <div className="container py-8">
        <AdminHeader title="設定" />

        <Tabs defaultValue="slider" className="w-full">
          <TabsList>
            <TabsTrigger value="slider">スライダー設定</TabsTrigger>
            <TabsTrigger value="notification">購入速報</TabsTrigger>
            <TabsTrigger value="domain">ドメイン設定</TabsTrigger>
            <TabsTrigger value="password">パスワード変更</TabsTrigger>
          </TabsList>

          <TabsContent value="slider">
            <Card>
              <CardHeader>
                <CardTitle>スライダー設定</CardTitle>
                <CardDescription>
                  トップページのスライダーの自動スクロール秒数を設定します
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="slider-interval">スライダー秒数</Label>
                  <div className="flex gap-2">
                    <Input
                      id="slider-interval"
                      type="number"
                      min="1"
                      max="30"
                      value={sliderInterval}
                      onChange={(e) => setSliderInterval(e.target.value)}
                      className="max-w-xs"
                    />
                    <span className="text-sm text-gray-600 flex items-center">秒</span>
                  </div>
                </div>
                <Button
                  onClick={handleSliderIntervalChange}
                  disabled={updateSetting.isPending}
                >
                  {updateSetting.isPending ? "更新中..." : "更新"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="notification">
            <Card>
              <CardHeader>
                <CardTitle>購入速報設定</CardTitle>
                <CardDescription>
                  新しい注文があったときに速報を受け取るメールアドレスを設定します
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="notification-email">速報受信メールアドレス</Label>
                  <Input
                    id="notification-email"
                    type="email"
                    value={notificationEmail}
                    onChange={(e) => setNotificationEmail(e.target.value)}
                    placeholder="admin@example.com"
                  />
                  <p className="text-sm text-gray-600">
                    空白の場合、速報は送信されません
                  </p>
                </div>
                <Button
                  onClick={async () => {
                    try {
                      await updateSetting.mutateAsync({
                        key: "notification_email",
                        value: notificationEmail,
                      });
                      toast.success("速報メールアドレスを更新しました");
                    } catch (error) {
                      toast.error("更新に失敗しました");
                    }
                  }}
                  disabled={updateSetting.isPending}
                >
                  {updateSetting.isPending ? "更新中..." : "更新"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="domain">
            <Card>
              <CardHeader>
                <CardTitle>ドメイン設定</CardTitle>
                <CardDescription>
                  カスタムドメインを設定します。空白の場合、デフォルトドメインが使用されます。
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="custom-domain">カスタムドメイン</Label>
                  <Input
                    id="custom-domain"
                    type="text"
                    value={customDomain}
                    onChange={(e) => setCustomDomain(e.target.value)}
                    placeholder="example.com"
                  />
                  <p className="text-sm text-gray-600">
                    例: example.com 、 shop.example.com
                  </p>
                </div>
                <Button
                  onClick={async () => {
                    try {
                      await updateSetting.mutateAsync({
                        key: "custom_domain",
                        value: customDomain,
                      });
                      toast.success("ドメインを更新しました");
                    } catch (error) {
                      toast.error("更新に失敗しました");
                    }
                  }}
                  disabled={updateSetting.isPending}
                >
                  {updateSetting.isPending ? "更新中..." : "更新"}
                </Button>
              </CardContent>
            </Card>
          </TabsContent>

          <TabsContent value="password">
            <Card>
              <CardHeader>
                <CardTitle>パスワード変更</CardTitle>
                <CardDescription>
                  管理画面のパスワードを変更します
                </CardDescription>
              </CardHeader>
              <CardContent>
                <form onSubmit={handlePasswordChange} className="space-y-4 max-w-md">
                  <div className="space-y-2">
                    <Label htmlFor="current-password">現在のパスワード</Label>
                    <Input
                      id="current-password"
                      type="password"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="new-password">新しいパスワード</Label>
                    <Input
                      id="new-password"
                      type="password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="6文字以上"
                      required
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="confirm-password">新しいパスワード（確認）</Label>
                    <Input
                      id="confirm-password"
                      type="password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="もう一度入力してください"
                      required
                    />
                  </div>
                  <Button type="submit" disabled={changePassword.isPending}>
                    {changePassword.isPending ? "変更中..." : "パスワードを変更"}
                  </Button>
                </form>
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
