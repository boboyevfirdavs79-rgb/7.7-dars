// src/bot/services/cart.service.ts
//
// Foydalanuvchi savatini SQLite'da saqlaydi, shu bois bot qayta ishga
// tushirilsa ham savat mazmuni yo'qolmaydi.

import { Injectable } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { findProductById, Product } from '../data/products';

export interface CartItemView {
  product: Product;
  qty: number;
  subtotal: number;
}

interface CartRow {
  product_id: string;
  qty: number;
}

const MAX_QTY = 20;

@Injectable()
export class CartService {
  constructor(private readonly database: DatabaseService) {}

  add(userId: number, productId: string, qty: number): void {
    const safeQty = Math.min(Math.max(qty, 1), MAX_QTY);
    this.database.db
      .prepare(
        `INSERT INTO cart_items (user_id, product_id, qty)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id, product_id) DO UPDATE SET
           qty = MIN(cart_items.qty + excluded.qty, ${MAX_QTY})`,
      )
      .run(userId, productId, safeQty);
  }

  setQty(userId: number, productId: string, qty: number): void {
    if (qty <= 0) {
      this.remove(userId, productId);
      return;
    }
    const safeQty = Math.min(qty, MAX_QTY);
    this.database.db
      .prepare(
        `INSERT INTO cart_items (user_id, product_id, qty)
         VALUES (?, ?, ?)
         ON CONFLICT(user_id, product_id) DO UPDATE SET qty = excluded.qty`,
      )
      .run(userId, productId, safeQty);
  }

  increment(userId: number, productId: string): void {
    const current = this.getQty(userId, productId);
    this.setQty(userId, productId, current + 1);
  }

  decrement(userId: number, productId: string): void {
    const current = this.getQty(userId, productId);
    this.setQty(userId, productId, current - 1);
  }

  private getQty(userId: number, productId: string): number {
    const row = this.database.db
      .prepare(`SELECT qty FROM cart_items WHERE user_id = ? AND product_id = ?`)
      .get(userId, productId) as CartRow | undefined;
    return row?.qty ?? 0;
  }

  remove(userId: number, productId: string): void {
    this.database.db
      .prepare(`DELETE FROM cart_items WHERE user_id = ? AND product_id = ?`)
      .run(userId, productId);
  }

  clear(userId: number): void {
    this.database.db.prepare(`DELETE FROM cart_items WHERE user_id = ?`).run(userId);
  }

  getItems(userId: number): CartItemView[] {
    const rows = this.database.db
      .prepare(`SELECT product_id, qty FROM cart_items WHERE user_id = ?`)
      .all(userId) as CartRow[];

    const items: CartItemView[] = [];
    for (const row of rows) {
      const product = findProductById(row.product_id);
      if (!product) continue;
      items.push({ product, qty: row.qty, subtotal: product.price * row.qty });
    }
    return items;
  }

  getTotal(userId: number): number {
    return this.getItems(userId).reduce((sum, item) => sum + item.subtotal, 0);
  }
}
