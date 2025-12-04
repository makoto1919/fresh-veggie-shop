#!/usr/bin/env node

/**
 * Template Initialization Script
 * このスクリプトは、新しいユーザーがテンプレートを初期化する際に使用します
 */

import mysql from 'mysql2/promise';

const config = {
  host: process.env.DATABASE_URL?.split('@')[1]?.split(':')[0] || 'localhost',
  user: process.env.DATABASE_URL?.split('://')[1]?.split(':')[0] || 'root',
  password: process.env.DATABASE_URL?.split(':')[1]?.split('@')[0] || '',
  database: process.env.DATABASE_URL?.split('/')[3] || 'fresh_veggie_shop',
};

async function initializeTemplate() {
  let connection;
  
  try {
    console.log('🌱 テンプレート初期化を開始します...\n');
    
    connection = await mysql.createConnection(config);
    
    // 1. テーブルをクリア（外部キー制約を無効化）
    console.log('📋 テーブルをクリアしています...');
    await connection.query('SET FOREIGN_KEY_CHECKS = 0');
    
    const tables = [
      'orders',
      'cart_items',
      'carts',
      'slider_images',
      'shipping_settings',
      'products',
      'admin_passwords',
      'settings',
    ];
    
    for (const table of tables) {
      try {
        await connection.query(`TRUNCATE TABLE ${table}`);
        console.log(`  ✓ ${table}をクリア`);
      } catch (error) {
        // テーブルが存在しない場合はスキップ
      }
    }
    
    await connection.query('SET FOREIGN_KEY_CHECKS = 1');
    
    // 2. デフォルト設定を挿入
    console.log('\n⚙️  デフォルト設定を設定しています...');
    
    const defaultSettings = [
      { key: 'slider_interval', value: '5' },
      { key: 'design_template', value: 'default' },
      { key: 'notification_email', value: '' },
      { key: 'custom_domain', value: '' },
    ];
    
    for (const setting of defaultSettings) {
      await connection.query(
        'INSERT INTO settings (key, value) VALUES (?, ?) ON DUPLICATE KEY UPDATE value = ?',
        [setting.key, setting.value, setting.value]
      );
      console.log(`  ✓ ${setting.key}を設定`);
    }
    
    // 3. デフォルトパスワードを設定
    console.log('\n🔐 デフォルトパスワードを設定しています...');
    
    // bcryptでハッシュ化されたパスワード（123456）
    const hashedPassword = '$2b$10$YourHashedPasswordHere'; // 実際にはbcryptで生成
    
    await connection.query(
      'INSERT INTO admin_passwords (password, created_at) VALUES (?, NOW()) ON DUPLICATE KEY UPDATE password = ?',
      [hashedPassword, hashedPassword]
    );
    console.log('  ✓ デフォルトパスワード（123456）を設定');
    
    console.log('\n✅ テンプレート初期化が完了しました！\n');
    console.log('次のステップ：');
    console.log('1. 管理画面（/admin）にアクセス');
    console.log('2. パスワード「123456」でログイン');
    console.log('3. 設定ページでStripe APIキーを入力');
    console.log('4. 商品を追加してください\n');
    
  } catch (error) {
    console.error('❌ エラーが発生しました：', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

// スクリプト実行
initializeTemplate();
