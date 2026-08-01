// src/bot/bot.update.ts

import { Ctx, Hears, On, Start, Update, Action } from 'nestjs-telegraf';
import { Context } from 'telegraf';
import { ConfigService } from '@nestjs/config';
import {
  allProductNames,
  CATEGORY_NAMES,
  CategoryKey,
  findProductByName,
  findProductById,
} from './data/products';
import {
  BACK_BUTTON,
  CART_BUTTON,
  MY_ORDERS_BUTTON,
  ORDER_STATUS_LABELS,
} from './bot.constants';
import {
  adminOrderKeyboard,
  cartInlineKeyboard,
  locationRequestKeyboard,
  mainMenuKeyboard,
  phoneRequestKeyboard,
  productActionsKeyboard,
  productsKeyboard,
} from './keyboards';
import { UsersService } from './services/users.service';
import { OrdersService, OrderWithItems } from './services/orders.service';
import { CartService, CartItemView } from './services/cart.service';
import { RegistrationStateService } from './services/registration-state.service';
import { formatMoney } from './utils/format';

@Update()
export class BotUpdate {
  constructor(
    private readonly usersService: UsersService,
    private readonly ordersService: OrdersService,
    private readonly cartService: CartService,
    private readonly registrationState: RegistrationStateService,
    private readonly config: ConfigService,
  ) {}

  // ==================== /start va ro'yxatdan o'tish ====================

  @Start()
  async onStart(@Ctx() ctx: Context) {
    const userId = ctx.from!.id;
    this.registrationState.clear(userId);
    const user = this.usersService.get(userId);

    if (user) {
      await ctx.reply(
        `Xush kelibsiz, ${user.full_name}! 👋\nQuyidagi bo'limlardan birini tanlang:`,
        mainMenuKeyboard(),
      );
      return;
    }

    this.registrationState.startPhoneStep(userId);
    await ctx.reply(
      'Assalomu alaykum! 🍔 Mini Fast-Food botimizga xush kelibsiz!\n\n' +
        "Ro'yxatdan o'tish uchun avval telefon raqamingizni yuboring 👇",
      phoneRequestKeyboard(),
    );
  }

  @On('contact')
  async onContact(@Ctx() ctx: Context) {
    const userId = ctx.from!.id;
    const state = this.registrationState.get(userId);
    if (!state || state.step !== 'waiting_phone') {
      return; // ro'yxatdan o'tish jarayonida emas — e'tiborsiz qoldiramiz
    }

    const msg = ctx.message as { contact?: { phone_number: string } };
    const phone = msg.contact?.phone_number;
    if (!phone) {
      await ctx.reply(
        'Iltimos, pastdagi tugma orqali telefon raqamingizni yuboring 📱',
        phoneRequestKeyboard(),
      );
      return;
    }

    this.registrationState.setPhoneAndAwaitLocation(userId, phone);
    await ctx.reply(
      'Rahmat! ✅\n\nEndi yetkazib berish uchun manzilingizni (lokatsiya) yuboring 👇',
      locationRequestKeyboard(),
    );
  }

  @On('location')
  async onLocation(@Ctx() ctx: Context) {
    const userId = ctx.from!.id;
    const state = this.registrationState.get(userId);
    if (!state || state.step !== 'waiting_location') {
      return;
    }

    const msg = ctx.message as {
      location?: { latitude: number; longitude: number };
    };
    const location = msg.location;
    if (!location) {
      await ctx.reply(
        'Iltimos, pastdagi tugma orqali manzilingizni (lokatsiya) yuboring 📍',
        locationRequestKeyboard(),
      );
      return;
    }

    // Ism xabar yuboruvchining Telegram profilidan (ctx.from) avtomatik olinadi
    const fullName = [ctx.from!.first_name, ctx.from!.last_name]
      .filter(Boolean)
      .join(' ');

    this.usersService.save({
      user_id: userId,
      full_name: fullName,
      phone: state.phone ?? '',
      latitude: location.latitude,
      longitude: location.longitude,
    });
    this.registrationState.clear(userId);

    await ctx.reply(
      `Ro'yxatdan muvaffaqiyatli o'tdingiz, ${fullName}! 🎉\n\n` +
        "Quyidagi bo'limlardan birini tanlang:",
      mainMenuKeyboard(),
    );
  }

  // ==================== Asosiy menyu / Kategoriyalar ====================

  @Hears(CATEGORY_NAMES.ichimliklar)
  async onIchimliklar(@Ctx() ctx: Context) {
    if (!this.requireRegistered(ctx)) return;
    await this.showCategory(ctx, 'ichimliklar');
  }

  @Hears(CATEGORY_NAMES.yeguliklar)
  async onYeguliklar(@Ctx() ctx: Context) {
    if (!this.requireRegistered(ctx)) return;
    await this.showCategory(ctx, 'yeguliklar');
  }

  @Hears(CATEGORY_NAMES.shirinliklar)
  async onShirinliklar(@Ctx() ctx: Context) {
    if (!this.requireRegistered(ctx)) return;
    await this.showCategory(ctx, 'shirinliklar');
  }

  @Hears(BACK_BUTTON)
  async onBack(@Ctx() ctx: Context) {
    await ctx.reply('Asosiy menyu:', mainMenuKeyboard());
  }

  // ==================== Buyurtmalarim ====================

  @Hears(MY_ORDERS_BUTTON)
  async onMyOrders(@Ctx() ctx: Context) {
    if (!this.requireRegistered(ctx)) return;
    const orders = this.ordersService.findLastByUser(ctx.from!.id, 10);
    if (orders.length === 0) {
      await ctx.reply("Sizda hali buyurtmalar yo'q.");
      return;
    }

    const blocks = orders.map((order) => this.renderOrderSummary(order));
    await ctx.reply(
      `🧾 So'nggi buyurtmalaringiz:\n\n${blocks.join('\n\n')}`,
      { parse_mode: 'HTML' },
    );
  }

  // ==================== Mahsulot kartochkasi ====================

  @Hears(allProductNames())
  async onProduct(@Ctx() ctx: Context) {
    if (!this.requireRegistered(ctx)) return;

    const msg = ctx.message as { text?: string };
    const product = findProductByName(msg.text ?? '');
    if (!product) return;

    const caption =
      `<b>${product.name}</b>\n\n` +
      `💰 Narxi: ${formatMoney(product.price)}\n\n` +
      `📝 Tarkibi: ${product.description}`;
    const keyboard = productActionsKeyboard(product.id, 1);

    try {
      await ctx.replyWithPhoto(
        { source: product.image },
        { caption, parse_mode: 'HTML', ...keyboard },
      );
    } catch {
      // Rasm topilmasa yoki yuborilmasa, faqat matn ko'rinishida yuboramiz
      await ctx.reply(caption, { parse_mode: 'HTML', ...keyboard });
    }
  }

  // ---- Mahsulot kartochkasidagi miqdor tugmalari (➖ / ➕) ----

  @Action(/^inc:(.+):(\d+)$/)
  async onIncQty(@Ctx() ctx: Context & { match: RegExpExecArray }) {
    const productId = ctx.match[1];
    const qty = Math.min(parseInt(ctx.match[2], 10) + 1, 20);
    await this.updateProductQtyKeyboard(ctx, productId, qty);
  }

  @Action(/^dec:(.+):(\d+)$/)
  async onDecQty(@Ctx() ctx: Context & { match: RegExpExecArray }) {
    const productId = ctx.match[1];
    const qty = Math.max(parseInt(ctx.match[2], 10) - 1, 1);
    await this.updateProductQtyKeyboard(ctx, productId, qty);
  }

  @Action('noop')
  async onNoop(@Ctx() ctx: Context) {
    await ctx.answerCbQuery();
  }

  @Action(/^addcart:(.+):(\d+)$/)
  async onAddCart(@Ctx() ctx: Context & { match: RegExpExecArray }) {
    const productId = ctx.match[1];
    const qty = parseInt(ctx.match[2], 10);
    const product = findProductById(productId);
    if (!product) {
      await ctx.answerCbQuery("Mahsulot topilmadi", { show_alert: true });
      return;
    }

    this.cartService.add(ctx.from!.id, productId, qty);
    await ctx.answerCbQuery(`✅ Savatga qo'shildi: ${product.name} (${qty} dona)`, {
      show_alert: false,
    });
  }

  @Action(/^quickorder:(.+):(\d+)$/)
  async onQuickOrder(@Ctx() ctx: Context & { match: RegExpExecArray }) {
    const productId = ctx.match[1];
    const qty = parseInt(ctx.match[2], 10);
    const product = findProductById(productId);
    const user = this.usersService.get(ctx.from!.id);

    if (!product || !user) {
      await ctx.answerCbQuery("Xatolik yuz berdi, qaytadan urinib ko'ring.", {
        show_alert: true,
      });
      return;
    }

    const items: CartItemView[] = [
      { product, qty, subtotal: product.price * qty },
    ];
    const order = this.ordersService.createFromCart(user.user_id, items, {
      latitude: user.latitude,
      longitude: user.longitude,
    });

    await ctx.answerCbQuery('✅ Buyurtma qabul qilindi!');
    await ctx.reply(this.renderOrderConfirmation(order));
    await this.notifyAdmin(ctx, order, user);
  }

  // ==================== Savat ====================

  @Hears(CART_BUTTON)
  async onCart(@Ctx() ctx: Context) {
    if (!this.requireRegistered(ctx)) return;
    const { text, keyboard } = this.renderCart(ctx.from!.id);
    await ctx.reply(text, { parse_mode: 'HTML', ...keyboard });
  }

  @Action(/^cartinc:(.+)$/)
  async onCartInc(@Ctx() ctx: Context & { match: RegExpExecArray }) {
    this.cartService.increment(ctx.from!.id, ctx.match[1]);
    await this.refreshCartMessage(ctx);
  }

  @Action(/^cartdec:(.+)$/)
  async onCartDec(@Ctx() ctx: Context & { match: RegExpExecArray }) {
    this.cartService.decrement(ctx.from!.id, ctx.match[1]);
    await this.refreshCartMessage(ctx);
  }

  @Action(/^cartdel:(.+)$/)
  async onCartDel(@Ctx() ctx: Context & { match: RegExpExecArray }) {
    this.cartService.remove(ctx.from!.id, ctx.match[1]);
    await this.refreshCartMessage(ctx);
  }

  @Action('cartclear')
  async onCartClear(@Ctx() ctx: Context) {
    this.cartService.clear(ctx.from!.id);
    await this.refreshCartMessage(ctx);
    await ctx.answerCbQuery("Savat tozalandi 🗑");
  }

  @Action('checkout')
  async onCheckout(@Ctx() ctx: Context) {
    const userId = ctx.from!.id;
    const user = this.usersService.get(userId);
    const items = this.cartService.getItems(userId);

    if (!user) {
      await ctx.answerCbQuery("Iltimos, avval /start orqali ro'yxatdan o'ting.", {
        show_alert: true,
      });
      return;
    }
    if (items.length === 0) {
      await ctx.answerCbQuery("Savatingiz bo'sh", { show_alert: true });
      return;
    }

    const order = this.ordersService.createFromCart(userId, items, {
      latitude: user.latitude,
      longitude: user.longitude,
    });
    this.cartService.clear(userId);

    await ctx.answerCbQuery('✅ Buyurtmangiz rasmiylashtirildi!');
    try {
      await ctx.editMessageText(this.renderOrderConfirmation(order));
    } catch {
      await ctx.reply(this.renderOrderConfirmation(order));
    }
    await this.notifyAdmin(ctx, order, user);
  }

  // ==================== Admin: buyurtmani tasdiqlash / bekor qilish ====================

  @Action(/^admin_accept:(\d+)$/)
  async onAdminAccept(@Ctx() ctx: Context & { match: RegExpExecArray }) {
    await this.handleAdminDecision(ctx, parseInt(ctx.match[1], 10), 'qabul_qilindi');
  }

  @Action(/^admin_reject:(\d+)$/)
  async onAdminReject(@Ctx() ctx: Context & { match: RegExpExecArray }) {
    await this.handleAdminDecision(ctx, parseInt(ctx.match[1], 10), 'bekor_qilindi');
  }

  private async handleAdminDecision(
    ctx: Context,
    orderId: number,
    status: 'qabul_qilindi' | 'bekor_qilindi',
  ) {
    const adminId = this.config.get<string>('ADMIN_ID');
    if (!adminId || ctx.from!.id.toString() !== adminId) {
      await ctx.answerCbQuery('Bu amal faqat admin uchun.', { show_alert: true });
      return;
    }

    const order = this.ordersService.findByIdWithItems(orderId);
    if (!order) {
      await ctx.answerCbQuery('Buyurtma topilmadi.', { show_alert: true });
      return;
    }

    this.ordersService.updateStatus(orderId, status);
    const label = ORDER_STATUS_LABELS[status];

    try {
      await ctx.editMessageReplyMarkup(undefined);
      await ctx.editMessageText(
        `${(ctx.callbackQuery as any)?.message?.text ?? ''}\n\n${label}`,
      );
    } catch {
      // xabarni tahrirlab bo'lmasa e'tiborsiz qoldiramiz
    }

    await ctx.answerCbQuery('Holat yangilandi ✅');

    const statusText =
      status === 'qabul_qilindi'
        ? "✅ Buyurtmangiz qabul qilindi! Tez orada yetkazib beriladi."
        : '❌ Afsuski, buyurtmangiz bekor qilindi. Savol bo\'lsa operator bilan bog\'laning.';

    await ctx.telegram.sendMessage(
      order.user_id,
      `Buyurtma #${order.order_id} holati yangilandi:\n\n${statusText}`,
    );
  }

  // ==================== Yordamchi metodlar ====================

  private requireRegistered(ctx: Context): boolean {
    const user = this.usersService.get(ctx.from!.id);
    if (!user) {
      void ctx.reply("Iltimos, avval /start orqali ro'yxatdan o'ting.");
      return false;
    }
    return true;
  }

  private async showCategory(ctx: Context, category: CategoryKey) {
    await ctx.reply(
      `${CATEGORY_NAMES[category]} ro'yxati:`,
      productsKeyboard(category),
    );
  }

  private async updateProductQtyKeyboard(
    ctx: Context & { match: RegExpExecArray },
    productId: string,
    qty: number,
  ) {
    try {
      await ctx.editMessageReplyMarkup(
        productActionsKeyboard(productId, qty).reply_markup,
      );
    } catch {
      // "message is not modified" kabi xatoliklarni e'tiborsiz qoldiramiz
    }
    await ctx.answerCbQuery();
  }

  private renderCart(userId: number): { text: string; keyboard: ReturnType<typeof cartInlineKeyboard> } {
    const items = this.cartService.getItems(userId);
    if (items.length === 0) {
      return {
        text: "🛒 Savatingiz bo'sh.\n\nMahsulot tanlab, 'Savatga qo'shish' tugmasini bosing.",
        keyboard: cartInlineKeyboard(items),
      };
    }

    const lines = items.map(
      (item) =>
        `• ${item.product.name} — ${item.qty} dona x ${formatMoney(item.product.price)} = <b>${formatMoney(item.subtotal)}</b>`,
    );
    const total = items.reduce((sum, item) => sum + item.subtotal, 0);

    const text =
      `🛒 <b>Savatingiz:</b>\n\n${lines.join('\n')}\n\n` +
      `💰 <b>Umumiy summa: ${formatMoney(total)}</b>`;

    return { text, keyboard: cartInlineKeyboard(items) };
  }

  private async refreshCartMessage(ctx: Context) {
    const { text, keyboard } = this.renderCart(ctx.from!.id);
    try {
      await ctx.editMessageText(text, { parse_mode: 'HTML', ...keyboard });
    } catch {
      // "message is not modified" bo'lsa e'tiborsiz qoldiramiz
    }
    await ctx.answerCbQuery();
  }

  private renderOrderConfirmation(order: OrderWithItems): string {
    const lines = order.items.map(
      (item) => `• ${item.product_name} — ${item.qty} dona x ${formatMoney(item.price)}`,
    );
    return (
      '✅ Buyurtmangiz qabul qilindi!\n\n' +
      `🧾 Buyurtma raqami: #${order.order_id}\n\n` +
      `${lines.join('\n')}\n\n` +
      `💰 Jami: ${formatMoney(order.total)}\n\n` +
      "📍 Buyurtma siz ro'yxatdan o'tishda yuborgan manzilga yetkaziladi.\n" +
      "Tez orada operatorimiz siz bilan bog'lanadi 📞"
    );
  }

  private renderOrderSummary(order: OrderWithItems): string {
    const itemsLine = order.items
      .map((item) => `${item.product_name} x${item.qty}`)
      .join(', ');
    const statusLabel = ORDER_STATUS_LABELS[order.status] ?? order.status;
    return (
      `🧾 <b>#${order.order_id}</b> — ${statusLabel}\n` +
      `${itemsLine}\n` +
      `💰 ${formatMoney(order.total)} • 🕐 ${order.created_at}`
    );
  }

  private async notifyAdmin(
    ctx: Context,
    order: OrderWithItems,
    user: { full_name: string; phone: string; user_id: number; latitude: number; longitude: number },
  ) {
    const adminId = this.config.get<string>('ADMIN_ID');
    if (!adminId) return;

    const lines = order.items.map(
      (item) => `• ${item.product_name} — ${item.qty} dona x ${formatMoney(item.price)}`,
    );

    const text =
      '🆕 Yangi buyurtma!\n\n' +
      `🧾 Buyurtma raqami: #${order.order_id}\n` +
      `👤 Mijoz: ${user.full_name}\n` +
      `📱 Tel: ${user.phone}\n\n` +
      `${lines.join('\n')}\n\n` +
      `💰 Jami: ${formatMoney(order.total)}\n` +
      `🆔 User ID: ${user.user_id}`;

    await ctx.telegram.sendMessage(adminId, text, adminOrderKeyboard(order.order_id));

    if (user.latitude && user.longitude) {
      await ctx.telegram.sendLocation(adminId, user.latitude, user.longitude);
    }
  }
}
