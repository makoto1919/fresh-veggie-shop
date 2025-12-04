import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Download } from 'lucide-react';
import { isInstallable, showInstallPrompt, isAppInstalled } from '@/lib/pwa';

/**
 * PWAインストールボタンコンポーネント
 * ユーザーがアプリをホーム画面に追加できるボタンを表示
 */
export default function PWAInstallButton() {
  const [isInstallableApp, setIsInstallableApp] = useState(false);
  const [isInstalled, setIsInstalled] = useState(false);

  useEffect(() => {
    // インストール可能かどうかを確認
    setIsInstallableApp(isInstallable());
    setIsInstalled(isAppInstalled());

    // beforeinstallpromptイベント時にボタンを表示
    const handleBeforeInstallPrompt = () => {
      setIsInstallableApp(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    // アプリインストール後
    const handleAppInstalled = () => {
      setIsInstalled(true);
      setIsInstallableApp(false);
    };

    window.addEventListener('appinstalled', handleAppInstalled);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
      window.removeEventListener('appinstalled', handleAppInstalled);
    };
  }, []);

  // インストール済みまたはインストール不可の場合は表示しない
  if (isInstalled || !isInstallableApp) {
    return null;
  }

  const handleInstall = async () => {
    const installed = await showInstallPrompt();
    if (installed) {
      setIsInstalled(true);
      setIsInstallableApp(false);
    }
  };

  return (
    <Button
      onClick={handleInstall}
      variant="outline"
      size="sm"
      className="gap-2"
      title="アプリをホーム画面に追加"
    >
      <Download className="w-4 h-4" />
      アプリをインストール
    </Button>
  );
}
