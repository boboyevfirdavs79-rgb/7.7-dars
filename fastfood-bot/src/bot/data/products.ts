// src/bot/data/products.ts

import * as path from 'path';

export interface Product {
  id: string;
  name: string;
  price: number;
  description: string;
  image: string;
}

export type CategoryKey = 'ichimliklar' | 'yeguliklar' | 'shirinliklar';

export const CATEGORY_NAMES: Record<CategoryKey, string> = {
  ichimliklar: '🥤 Ichimliklar',
  yeguliklar: '🍔 Yeguliklar',
  shirinliklar: '🍰 Shirinliklar',
};

function img(fileName: string): string {
  return path.join(process.cwd(), 'images', fileName);
}

export const PRODUCTS: Record<CategoryKey, Product[]> = {
  ichimliklar: [
    {
      id: 'cola',
      name: 'Coca-Cola 0.5L',
      price: 12000,
      description: 'Gazlangan sovuq ichimlik, 0.5 litr shisha idishda.',
      image: img('cola.jpg'),
    },
    {
      id: 'fanta',
      name: 'Fanta 0.5L',
      price: 12000,
      description: "Apelsin ta'mli gazlangan ichimlik, 0.5 litr.",
      image: img('fanta.jpg'),
    },
    {
      id: 'sprite',
      name: 'Sprite 0.5L',
      price: 12000,
      description: "Limon-laym ta'mli gazlangan ichimlik, 0.5 litr.",
      image: img('sprite.jpg'),
    },
    {
      id: 'suv',
      name: 'Ichimlik suvi 0.5L',
      price: 4000,
      description: 'Toza ichimlik suvi, gazsiz, 0.5 litr.',
      image: img('suv.jpg'),
    },
    {
      id: 'limonad',
      name: "Uy limonadi 0.5L",
      price: 15000,
      description: "Yangi limon, yalpiz va muzdan tayyorlangan tabiiy limonad.",
      image: img('limonad.jpg'),
    },
  ],
  yeguliklar: [
    {
      id: 'burger',
      name: 'Klassik Burger',
      price: 28000,
      description:
        "Mol go'shti kotleti, pomidor, salat barglari, pyoz, maxsus sous va kunjara bulochka.",
      image: img('burger.jpg'),
    },
    {
      id: 'cheeseburger',
      name: 'Cheeseburger',
      price: 32000,
      description:
        "Mol go'shti kotleti, eritilgan chedder pishloq, tursho bodring va ketchup-gorchitsa sousi.",
      image: img('cheeseburger.jpg'),
    },
    {
      id: 'hotdog',
      name: 'Hot-dog',
      price: 18000,
      description: 'Sosiska, bulochka, ketchup, gorchitsa va yangi sabzavotlar.',
      image: img('hotdog.jpg'),
    },
    {
      id: 'lavash',
      name: 'Lavash',
      price: 25000,
      description: "Tovuq go'shti, sabzavotlar, sous va yupqa lavashda o'ralgan.",
      image: img('lavash.jpg'),
    },
    {
      id: 'pitsa',
      name: 'Pitsa (kichik)',
      price: 45000,
      description:
        "Pomidor sousi, mozzarella pishlog'i, kolbasa va zaytun bilan pishirilgan pitsa.",
      image: img('pitsa.jpg'),
    },
    {
      id: 'fri',
      name: 'Fri kartoshka',
      price: 14000,
      description: "Xrustli qovurilgan kartoshka fri, tuz va ziravorlar bilan.",
      image: img('fri.jpg'),
    },
  ],
  shirinliklar: [
    {
      id: 'tort',
      name: "Shokoladli tort (bo'lak)",
      price: 22000,
      description:
        'Yumshoq shokoladli biskvit, krem va shokolad glazur bilan qoplangan.',
      image: img('tort.jpg'),
    },
    {
      id: 'muzqaymoq',
      name: 'Muzqaymoq',
      price: 10000,
      description: "Vanilli muzqaymoq, shokolad sous va yong'oq maydalanmasi bilan.",
      image: img('muzqaymoq.jpg'),
    },
    {
      id: 'vafli',
      name: 'Belgiya vaflisi',
      price: 20000,
      description: 'Yumshoq belgiya vaflisi, asal, mevalar va krem bilan bezatilgan.',
      image: img('vafli.jpg'),
    },
    {
      id: 'donut',
      name: 'Donut',
      price: 9000,
      description: "Shokolad glazur va rangli sepgichlar bilan bezatilgan yumshoq donut.",
      image: img('donut.jpg'),
    },
  ],
};

export function allProductNames(): string[] {
  return Object.values(PRODUCTS)
    .flat()
    .map((p) => p.name);
}

export function findProductByName(name: string): Product | undefined {
  return Object.values(PRODUCTS)
    .flat()
    .find((p) => p.name === name);
}

export function findProductById(id: string): Product | undefined {
  return Object.values(PRODUCTS)
    .flat()
    .find((p) => p.id === id);
}

export function categoryOfProduct(productId: string): CategoryKey | undefined {
  return (Object.keys(PRODUCTS) as CategoryKey[]).find((cat) =>
    PRODUCTS[cat].some((p) => p.id === productId),
  );
}
