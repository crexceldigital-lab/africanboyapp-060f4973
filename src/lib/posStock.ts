import type { Product } from '@/types';

export function withStoreStock(product: Product, row?: { stock_quantity: number; variant_stock: unknown }): Product {
  return { ...product, stock_quantity: Number(row?.stock_quantity ?? 0), stock: (row?.variant_stock ?? {}) as Record<string, number> };
}

// Missing size counts are unknown, never fabricated from the store total.
export function posSizeStock(product: Product, size?: string): number | null {
  if (!size || !Object.prototype.hasOwnProperty.call(product.stock ?? {}, size)) return null;
  return Math.max(0, Number(product.stock[size] ?? 0));
}

export function canAddPosQuantity(product: Product, cart: Array<{ id: string; quantity: number; selectedSize?: string }>, size?: string, delta = 1): boolean {
  const sameProduct = cart.filter(item => item.id === product.id);
  if (sameProduct.reduce((sum, item) => sum + item.quantity, 0) + delta > product.stock_quantity) return false;
  const sizeStock = posSizeStock(product, size);
  return sizeStock === null || sameProduct.filter(item => item.selectedSize === size).reduce((sum, item) => sum + item.quantity, 0) + delta <= sizeStock;
}