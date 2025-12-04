/**
 * Service Worker for Progressive Web App
 * キャッシング戦略とオフライン対応を実装
 */

const CACHE_NAME = 'fresh-veggie-shop-v1';
const RUNTIME_CACHE = 'fresh-veggie-shop-runtime-v1';
const API_CACHE = 'fresh-veggie-shop-api-v1';

// キャッシュするファイル
const STATIC_ASSETS = [
  '/',
  '/index.html',
  '/manifest.json',
  '/icon-192.png',
  '/icon-512.png',
];

// Service Worker インストール
self.addEventListener('install', (event) => {
  console.log('[Service Worker] Installing...');
  
  event.waitUntil(
    caches.open(CACHE_NAME).then((cache) => {
      console.log('[Service Worker] Caching static assets');
      return cache.addAll(STATIC_ASSETS).catch((error) => {
        console.warn('[Service Worker] Failed to cache some assets:', error);
      });
    })
  );
  
  // 新しいService Workerをすぐにアクティベート
  self.skipWaiting();
});

// Service Worker アクティベート
self.addEventListener('activate', (event) => {
  console.log('[Service Worker] Activating...');
  
  event.waitUntil(
    caches.keys().then((cacheNames) => {
      return Promise.all(
        cacheNames.map((cacheName) => {
          if (cacheName !== CACHE_NAME && 
              cacheName !== RUNTIME_CACHE && 
              cacheName !== API_CACHE) {
            console.log('[Service Worker] Deleting old cache:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    })
  );
  
  // 新しいService Workerをすぐにアクティベート
  self.clients.claim();
});

// Fetch イベント
self.addEventListener('fetch', (event) => {
  const { request } = event;
  const url = new URL(request.url);
  
  // APIリクエスト
  if (url.pathname.startsWith('/api/')) {
    event.respondWith(networkFirstStrategy(request));
    return;
  }
  
  // 静的アセット
  if (request.method === 'GET') {
    event.respondWith(cacheFirstStrategy(request));
    return;
  }
  
  // その他のリクエスト
  event.respondWith(networkFirstStrategy(request));
});

/**
 * キャッシュファースト戦略
 * キャッシュがあればそれを使用、なければネットワークから取得
 */
async function cacheFirstStrategy(request) {
  try {
    const cache = await caches.open(CACHE_NAME);
    const cached = await cache.match(request);
    
    if (cached) {
      console.log('[Service Worker] Serving from cache:', request.url);
      return cached;
    }
    
    const response = await fetch(request);
    
    // 成功したレスポンスをキャッシュ
    if (response.ok) {
      cache.put(request, response.clone());
    }
    
    return response;
  } catch (error) {
    console.error('[Service Worker] Fetch failed:', error);
    
    // オフライン時のフォールバック
    const cached = await caches.match(request);
    if (cached) {
      return cached;
    }
    
    // キャッシュもない場合はオフラインページを返す
    return new Response(
      'オフラインです。インターネット接続を確認してください。',
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: new Headers({
          'Content-Type': 'text/plain; charset=utf-8',
        }),
      }
    );
  }
}

/**
 * ネットワークファースト戦略
 * ネットワークから取得、失敗時はキャッシュを使用
 */
async function networkFirstStrategy(request) {
  try {
    const response = await fetch(request);
    
    // 成功したレスポンスをキャッシュ
    if (response.ok) {
      const cache = await caches.open(API_CACHE);
      cache.put(request, response.clone());
    }
    
    return response;
  } catch (error) {
    console.error('[Service Worker] Network request failed:', error);
    
    // ネットワーク失敗時はキャッシュから取得
    const cached = await caches.match(request);
    if (cached) {
      console.log('[Service Worker] Serving from cache (fallback):', request.url);
      return cached;
    }
    
    // キャッシュもない場合はエラーレスポンス
    return new Response(
      'リクエストに失敗しました。後でもう一度お試しください。',
      {
        status: 503,
        statusText: 'Service Unavailable',
        headers: new Headers({
          'Content-Type': 'text/plain; charset=utf-8',
        }),
      }
    );
  }
}

// バックグラウンド同期（オプション）
self.addEventListener('sync', (event) => {
  if (event.tag === 'sync-orders') {
    event.waitUntil(syncOrders());
  }
});

async function syncOrders() {
  try {
    // オフライン中に作成された注文を同期
    console.log('[Service Worker] Syncing orders...');
    // 実装例：ローカルストレージから注文を取得して送信
  } catch (error) {
    console.error('[Service Worker] Sync failed:', error);
  }
}

// プッシュ通知（オプション）
self.addEventListener('push', (event) => {
  if (!event.data) {
    return;
  }
  
  const data = event.data.json();
  const options = {
    body: data.body,
    icon: '/icon-192.png',
    badge: '/icon-192.png',
    tag: data.tag || 'notification',
    requireInteraction: false,
  };
  
  event.waitUntil(
    self.registration.showNotification(data.title, options)
  );
});

// 通知クリック時の処理
self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  
  event.waitUntil(
    clients.matchAll({ type: 'window' }).then((clientList) => {
      // 既に開いているウィンドウがあればそこに移動
      for (let i = 0; i < clientList.length; i++) {
        if (clientList[i].url === '/' && 'focus' in clientList[i]) {
          return clientList[i].focus();
        }
      }
      
      // なければ新しいウィンドウを開く
      if (clients.openWindow) {
        return clients.openWindow('/');
      }
    })
  );
});
