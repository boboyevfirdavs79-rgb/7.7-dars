// src/bot/keyboards.ts

import { Markup } from 'telegraf';
import { CATEGORY_NAMES, CategoryKey, PRODUCTS } from './data/products';
import {
  BACK_BUTTON,
  CART_BUTTON,
  LOCATION_REQUEST_BUTTON,
  MY_ORDERS_BUTTON,
  PHONE_REQUEST_BUTTON,
} from './bot.constants';
import { CartItemView } from './services/cart.service';

export function phoneRequestKeyboard() {
  return Markup.keyboard([
    Markup.button.contactRequest(PHONE_REQUEST_BUTTON),
  ]).resize();
}

export function locationRequestKeyboard() {
  return Markup.keyboard([
    Markup.button.locationRequest(LOCATION_REQUEST_BUTTON),
  ]).resize();
}

export function mainMenuKeyboard() {
  return Markup.keyboard([
    [CATEGORY_NAMES.ichimliklar, CATEGORY_NAMES.yeguliklar],
    [CATEGORY_NAMES.shirinliklar],
    [CART_BUTTON, MY_ORDERS_BUTTON],
  ]).resize();
}

export function productsKeyboard(category: CategoryKey) {
  const items = PRODUCTS[category];
  const rows: string[][] = [];
  for (let i = 0; i < items.length; i += 2) {
    rows.push(items.slice(i, i + 2).map((p) => p.name));
  }
  rows.push([BACK_BUTTON]);
  return Markup.keyboard(rows).resize();
}

// Mahsulot kartochkasi ostidagi inline tugmalar: miqdorni tanlash + savatga
// qo'shish + hoziroq buyurtma qilish. Joriy miqdor callback_data ichida
// saqlanadi, shu bois har bir bosishda xabarni qayta chizishga hojat
// qolmaydi — faqat inline klaviaturani yangilaymiz.
export function productActionsKeyboard(productId: string, qty: number) {
  return Markup.inlineKeyboard([
    [
      Markup.button.callback('➖', `dec:${productId}:${qty}`),
      Markup.button.callback(`${qty} dona`, 'noop'),
      Markup.button.callback('➕', `inc:${productId}:${qty}`),
    ],
    [
      Markup.button.callback('🛒 Savatga qo\'shish', `addcart:${productId}:${qty}`),
    ],
    [
      Markup.button.callback('⚡ Hoziroq buyurtma qilish', `quickorder:${productId}:${qty}`),
    ],
  ]);
}

export function cartInlineKeyboard(items: CartItemView[]) {
  const rows = items.map((item) => [
    Markup.button.callback('➖', `cartdec:${item.product.id}`),
    Markup.button.callback(`${item.qty} dona`, 'noop'),
    Markup.button.callback('➕', `cartinc:${item.product.id}`),
    Markup.button.callback('❌', `cartdel:${item.product.id}`),
  ]);

  if (items.length > 0) {
    rows.push([Markup.button.callback('✅ Buyurtmani rasmiylashtirish', 'checkout')]);
    rows.push([Markup.button.callback("🗑 Savatni tozalash", 'cartclear')]);
  }

  return Markup.inlineKeyboard(rows);
}

export function adminOrderKeyboard(orderId: number) {
  return Markup.inlineKeyboard([
    Markup.button.callback('✅ Qabul qilish', `admin_accept:${orderId}`),
    Markup.button.callback('❌ Bekor qilish', `admin_reject:${orderId}`),
  ]);
}
