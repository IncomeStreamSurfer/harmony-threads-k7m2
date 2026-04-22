export type CartItem = {
  product_id: string;
  qty: number;
  variant_sku?: string;
  // display fields (not sent to server)
  name?: string;
  price?: number;
  image?: string;
  variant_label?: string;
};

export function getCart(): CartItem[] {
  if (typeof window === "undefined") return [];
  try {
    return JSON.parse(localStorage.getItem("ht_cart") ?? "[]");
  } catch {
    return [];
  }
}

export function saveCart(items: CartItem[]) {
  localStorage.setItem("ht_cart", JSON.stringify(items));
}

export function addToCart(item: CartItem) {
  const cart = getCart();
  const existing = cart.find(i => i.product_id === item.product_id && i.variant_sku === item.variant_sku);
  if (existing) {
    existing.qty += item.qty;
  } else {
    cart.push(item);
  }
  saveCart(cart);
  return cart;
}

export function removeFromCart(product_id: string, variant_sku?: string) {
  const cart = getCart().filter(i => !(i.product_id === product_id && i.variant_sku === variant_sku));
  saveCart(cart);
  return cart;
}

export function cartTotal(cart: CartItem[]): number {
  return cart.reduce((sum, i) => sum + (i.price ?? 0) * i.qty, 0);
}

export async function startCheckout(items: CartItem[], email?: string) {
  const serverItems = items.map(i => ({ product_id: i.product_id, qty: i.qty, variant_sku: i.variant_sku }));
  const res = await fetch("/api/checkout", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ items: serverItems, customer_email: email }),
  });
  const { url, error } = await res.json();
  if (error || !url) throw new Error(error ?? "Checkout failed");
  window.location.href = url;
}
