# 🍔 Mini Fast-Food Yetkazib Berish Boti

NestJS + Telegraf (nestjs-telegraf) asosida qurilgan Telegram bot. Foydalanuvchi
ro'yxatdan o'tadi, katalogdan mahsulot tanlaydi, savatga qo'shadi va buyurtma
beradi — operator(admin)ga esa yangi buyurtma haqida darhol xabar keladi.

## ✨ Imkoniyatlar

- **Ro'yxatdan o'tish**: `/start` bosilganda bot avval telefon raqamni (kontakt
  tugmasi orqali), so'ng lokatsiyani so'raydi. Ism esa foydalanuvchi
  Telegram profilidan (`ctx.from`) avtomatik olinadi — alohida so'ralmaydi.
- **Katalog**: Asosiy menyuda 3 ta bo'lim — 🥤 Ichimliklar, 🍔 Yeguliklar,
  🍰 Shirinliklar. Bo'lim bosilganda o'sha kategoriyadagi barcha mahsulotlar
  klaviatura tugmalari sifatida chiqadi.
- **Mahsulot kartochkasi**: nomi, narxi, rasmi va tarkibi (izohi) bilan
  birga, ostida inline klaviatura:
  - `➖ / miqdor / ➕` — miqdorni tanlash
  - `🛒 Savatga qo'shish`
  - `⚡ Hoziroq buyurtma qilish` — bitta bosishda tezkor buyurtma
- **Savat**: `🛒 Savat` tugmasi orqali barcha qo'shilgan mahsulotlarni,
  miqdorini va umumiy summani ko'rish, miqdorni o'zgartirish, mahsulot
  o'chirish, savatni tozalash va **✅ Buyurtmani rasmiylashtirish**.
- **Buyurtmalarim**: `🧾 Buyurtmalarim` tugmasi orqali so'nggi buyurtmalar
  tarixi va ularning holati (🟡 Yangi / 🟢 Qabul qilindi / 🔴 Bekor qilindi).
- **Admin bildirishnomasi**: yangi buyurtma tushganda `ADMIN_ID`ga mijoz
  ismi, telefoni, mahsulotlar ro'yxati, umumiy summa va lokatsiya yuboriladi.
  Admin ✅ Qabul qilish / ❌ Bekor qilish tugmalari orqali holatni
  o'zgartirishi mumkin — mijozga avtomatik xabar boradi.
- **SQLite** (`better-sqlite3`) orqali foydalanuvchilar, savat va
  buyurtmalar butunlay saqlanadi — bot qayta ishga tushirilsa ham
  ma'lumotlar yo'qolmaydi.

## 📁 Loyiha tuzilishi

```
src/
  app.module.ts
  main.ts
  bot/
    bot.module.ts
    bot.update.ts          # barcha handlerlar shu yerda
    bot.constants.ts
    keyboards.ts            # reply/inline klaviaturalar
    data/
      products.ts           # mahsulotlar katalogi (statik ma'lumot)
    services/
      database.service.ts   # SQLite ulanishi va jadval sxemalari
      users.service.ts
      cart.service.ts        # savat logikasi (SQLite'da saqlanadi)
      orders.service.ts      # buyurtmalar (ko'p mahsulotli)
      registration-state.service.ts
    utils/
      format.ts              # narxlarni formatlash
images/                       # mahsulot rasmlari (placeholder)
```

## ⚙️ O'rnatish

1. Bog'liqliklarni o'rnating:

   ```bash
   npm install
   ```

2. `.env.example` faylidan nusxa oling va o'z qiymatlaringizni kiriting:

   ```bash
   cp .env.example .env
   ```

   - `BOT_TOKEN` — @BotFather orqali olingan token
   - `ADMIN_ID` — buyurtmalar haqida xabar oladigan operatorning Telegram
     user ID raqami (o'z ID raqamingizni bilish uchun @userinfobot dan
     foydalaning)

3. Botni ishga tushiring:

   ```bash
   npm run start:dev
   ```

   Productionda:

   ```bash
   npm run build
   npm run start:prod
   ```

## 🖼 Rasmlar haqida

`images/` papkasida har bir mahsulot uchun avtomatik generatsiya qilingan
placeholder rasmlar bor. Ularni o'zingizning haqiqiy mahsulot fotosuratlaringiz
bilan xohlagancha almashtirishingiz mumkin — fayl nomi va formati
(`images/<product_id>.jpg`) bir xil bo'lishi kifoya, kod hech qanday
o'zgarishga muhtoj emas. Agar rasm topilmasa, bot avtomatik ravishda faqat
matn ko'rinishida javob beradi (xatolik bermaydi).

## 🗄 Ma'lumotlar bazasi

Loyiha ildizida `fastfood.db` (SQLite) fayli avtomatik yaratiladi. Jadvallar:

- `users` — foydalanuvchilar (ism, telefon, lokatsiya)
- `cart_items` — foydalanuvchi savati
- `orders` / `order_items` — rasmiylashtirilgan buyurtmalar va ularning
  tarkibidagi mahsulotlar

## 🧩 Yangi mahsulot qo'shish

`src/bot/data/products.ts` faylidagi `PRODUCTS` obyektiga kerakli
kategoriya ichiga yangi element qo'shing:

```ts
{
  id: 'yangi-mahsulot',
  name: 'Mahsulot nomi',
  price: 15000,
  description: 'Mahsulot tarkibi haqida qisqacha ma\'lumot.',
  image: img('yangi-mahsulot.jpg'),
}
```

va `images/yangi-mahsulot.jpg` faylini qo'shing — bot avtomatik tanib oladi,
boshqa hech narsani o'zgartirish shart emas.
