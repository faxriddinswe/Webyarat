/**
 * All rule-based filter settings live here. Matching is done on lowercase text
 * with every apostrophe variant normalised to a plain ' (see normalizeApostrophes).
 */
export const FILTER_CONFIG = {
  minChars: 50,
  /** Hashtags that mark a post as an ad / announcement (apostrophes normalised). */
  adTags: ["reklama", "elon", "e'lon", "ad", "promo", "реклама"],
  /** One hit is enough. */
  strongKeywords: [
    "promokod",
    "promo kod",
    "obuna bo'ling",
    "obuna boling",
    "ro'yxatdan o'ting",
    "sotiladi",
    "на правах рекламы",
    "подпишитесь",
    "подписывайтесь",
    "промокод",
  ],
  /** Need at least `weakMinHits` distinct hits (avoids flagging essays about advertising). */
  weakKeywords: [
    "reklama",
    "homiy",
    "chegirma",
    "aksiya",
    "buyurtma",
    "реклама",
    "скидка",
    "акция",
    "заказ",
    "обучение со скидкой",
  ],
  weakMinHits: 2,
  currencyTokens: ["so'm", "som", "sum", "сум", "сўм", "$", "usd", "uzs", "руб", "₽", "€"],
  linkShareThreshold: 0.4,
  minTokensForLinkRule: 3,
};

export type FilterConfig = typeof FILTER_CONFIG;
