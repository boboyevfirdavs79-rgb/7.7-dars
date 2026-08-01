// src/bot/services/orders.service.ts

import { Injectable } from '@nestjs/common';
import { DatabaseService } from './database.service';
import { CartItemView } from './cart.service';

export interface AppOrder {
  order_id: number;
  user_id: number;
  total: number;
  status: string;
  latitude: number | null;
  longitude: number | null;
  created_at: string;
}

export interface AppOrderItem {
  id: number;
  order_id: number;
  product_id: string;
  product_name: string;
  price: number;
  qty: number;
}

export interface OrderWithItems extends AppOrder {
  items: AppOrderItem[];
}

@Injectable()
export class OrdersService {
  constructor(private readonly database: DatabaseService) {}

  createFromCart(
    userId: number,
    items: CartItemView[],
    location: { latitude: number; longitude: number } | null,
  ): OrderWithItems {
    const total = items.reduce((sum, item) => sum + item.subtotal, 0);

    const insertOrder = this.database.db.prepare(
      `INSERT INTO orders (user_id, total, status, latitude, longitude)
       VALUES (?, ?, 'yangi', ?, ?)`,
    );
    const insertItem = this.database.db.prepare(
      `INSERT INTO order_items (order_id, product_id, product_name, price, qty)
       VALUES (?, ?, ?, ?, ?)`,
    );

    const orderId = this.database.db.transaction(() => {
      const result = insertOrder.run(
        userId,
        total,
        location?.latitude ?? null,
        location?.longitude ?? null,
      );
      const newOrderId = result.lastInsertRowid as number;
      for (const item of items) {
        insertItem.run(newOrderId, item.product.id, item.product.name, item.product.price, item.qty);
      }
      return newOrderId;
    })();

    return this.findByIdWithItems(orderId)!;
  }

  updateStatus(orderId: number, status: string): void {
    this.database.db
      .prepare(`UPDATE orders SET status = ? WHERE order_id = ?`)
      .run(status, orderId);
  }

  findByIdWithItems(orderId: number): OrderWithItems | undefined {
    const order = this.database.db
      .prepare(`SELECT * FROM orders WHERE order_id = ?`)
      .get(orderId) as AppOrder | undefined;
    if (!order) return undefined;

    const items = this.database.db
      .prepare(`SELECT * FROM order_items WHERE order_id = ?`)
      .all(orderId) as AppOrderItem[];

    return { ...order, items };
  }

  findLastByUser(userId: number, limit = 10): OrderWithItems[] {
    const orders = this.database.db
      .prepare(
        `SELECT * FROM orders WHERE user_id = ? ORDER BY order_id DESC LIMIT ?`,
      )
      .all(userId, limit) as AppOrder[];

    const itemsStmt = this.database.db.prepare(
      `SELECT * FROM order_items WHERE order_id = ?`,
    );

    return orders.map((order) => ({
      ...order,
      items: itemsStmt.all(order.order_id) as AppOrderItem[],
    }));
  }
}
