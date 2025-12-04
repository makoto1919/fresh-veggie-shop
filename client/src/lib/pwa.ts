/**
 * PWA Utilities
 * Service Workerの登録とPWA機能の管理
 */

export async function registerServiceWorker() {
  if (!('serviceWorker' in navigator)) {
    console.log('[PWA] Service Worker is not supported');
    return;
  }

  try {
    const registration = await navigator.serviceWorker.register('/sw.js', {
      scope: '/',
    });

    console.log('[PWA] Service Worker registered successfully:', registration);

    // 新しいService Workerがある場合は通知
    registration.addEventListener('updatefound', () => {
      const newWorker = registration.installing;
      if (newWorker) {
        newWorker.addEventListener('statechange', () => {
          if (newWorker.state === 'installed' && navigator.serviceWorker.controller) {
            // 新しいバージョンが利用可能
            console.log('[PWA] New version available');
            // ユーザーに更新を促す処理をここに追加
          }
        });
      }
    });

    return registration;
  } catch (error) {
    console.error('[PWA] Service Worker registration failed:', error);
  }
}

/**
 * インストール可能かどうかを確認
 */
export function isInstallable(): boolean {
  return 'beforeinstallprompt' in window;
}

/**
 * インストールプロンプトを表示
 */
let deferredPrompt: any = null;

export function setupInstallPrompt() {
  window.addEventListener('beforeinstallprompt', (e) => {
    // デフォルトのインストールプロンプトを抑止
    e.preventDefault();
    // プロンプトを後で表示するために保存
    deferredPrompt = e;
    console.log('[PWA] Install prompt is ready');
  });
}

export async function showInstallPrompt() {
  if (!deferredPrompt) {
    console.log('[PWA] Install prompt is not available');
    return false;
  }

  try {
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`[PWA] User response: ${outcome}`);
    deferredPrompt = null;
    return outcome === 'accepted';
  } catch (error) {
    console.error('[PWA] Failed to show install prompt:', error);
    return false;
  }
}

/**
 * アプリがインストール済みかどうかを確認
 */
export function isAppInstalled(): boolean {
  // PWAがインストール済みの場合、displayModeは'standalone'になる
  if (window.matchMedia('(display-mode: standalone)').matches) {
    return true;
  }

  // iOS Safari
  if ((navigator as any).standalone === true) {
    return true;
  }

  return false;
}

/**
 * オフライン状態を監視
 */
export function setupOfflineDetection(callback: (isOnline: boolean) => void) {
  window.addEventListener('online', () => {
    console.log('[PWA] Online');
    callback(true);
  });

  window.addEventListener('offline', () => {
    console.log('[PWA] Offline');
    callback(false);
  });
}

/**
 * キャッシュをクリア
 */
export async function clearCache() {
  try {
    const cacheNames = await caches.keys();
    await Promise.all(
      cacheNames.map((cacheName) => caches.delete(cacheName))
    );
    console.log('[PWA] Cache cleared');
  } catch (error) {
    console.error('[PWA] Failed to clear cache:', error);
  }
}

/**
 * キャッシュサイズを取得
 */
export async function getCacheSize(): Promise<number> {
  try {
    const cacheNames = await caches.keys();
    let totalSize = 0;

    for (const cacheName of cacheNames) {
      const cache = await caches.open(cacheName);
      const keys = await cache.keys();

      for (const request of keys) {
        const response = await cache.match(request);
        if (response) {
          const blob = await response.blob();
          totalSize += blob.size;
        }
      }
    }

    return totalSize;
  } catch (error) {
    console.error('[PWA] Failed to get cache size:', error);
    return 0;
  }
}

/**
 * 定期的にキャッシュを更新
 */
export function setupPeriodicUpdate(intervalMs: number = 3600000) {
  setInterval(async () => {
    try {
      const registration = await navigator.serviceWorker.ready;
      if ((registration as any).periodicSync) {
        await (registration as any).periodicSync.register('sync-cache', {
          minInterval: intervalMs,
        });
        console.log('[PWA] Periodic sync registered');
      }
    } catch (error) {
      console.error('[PWA] Failed to register periodic sync:', error);
    }
  }, intervalMs);
}
