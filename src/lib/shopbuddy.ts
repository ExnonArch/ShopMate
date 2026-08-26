/** Event name used to open the ShopBuddy assistant from anywhere in the app. */
export const SHOPBUDDY_OPEN_EVENT = "shopbuddy:open";

/** Opens the ShopBuddy chat widget (no-op during SSR). */
export function openShopBuddy() {
  if (typeof window === "undefined") return;
  window.dispatchEvent(new Event(SHOPBUDDY_OPEN_EVENT));
}
