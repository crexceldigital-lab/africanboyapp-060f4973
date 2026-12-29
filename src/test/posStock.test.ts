import { describe, expect, it } from 'vitest';
import { withStoreStock, canAddPosQuantity, posSizeStock } from '@/lib/posStock';
import type { Product } from '@/types';

const product: Product = { id: 'p', name: 'Test product', price: 50000, category: 'T-Shirt', image_url: '', description: '', sizes: ['M', 'L'], colors: [], stock_quantity: 29, stock: { M: 30 } };
describe('Assigned-store POS stock', () => {
  it('shows Tanzania 4 rather than Tanzania plus Nigeria 29', () => {
    expect(withStoreStock(product, { stock_quantity: 4, variant_stock: { M: 3 } }).stock_quantity).toBe(4);
  });
  it('uses zero for unassigned products rather than global stock', () => {
    expect(withStoreStock(product).stock_quantity).toBe(0);
  });
  it('uses actual size counts, leaving missing sizes unknown', () => {
    const scoped = withStoreStock(product, { stock_quantity: 4, variant_stock: { M: 3, L: 0 } });
    expect(posSizeStock(scoped, 'M')).toBe(3);
    expect(posSizeStock(scoped, 'L')).toBe(0);
    expect(posSizeStock(scoped, 'XL')).toBeNull();
  });
  it('limits combined sizes to the store total', () => {
    const scoped = withStoreStock(product, { stock_quantity: 4, variant_stock: { M: 3, L: 3 } });
    expect(canAddPosQuantity(scoped, [{ id: 'p', selectedSize: 'M', quantity: 3 }, { id: 'p', selectedSize: 'L', quantity: 1 }], 'L')).toBe(false);
  });
  it('limits the same size across different colours', () => {
    const scoped = withStoreStock(product, { stock_quantity: 10, variant_stock: { M: 3 } });
    expect(canAddPosQuantity(scoped, [{ id: 'p', selectedSize: 'M', quantity: 3 }], 'M')).toBe(false);
    expect(canAddPosQuantity(scoped, [{ id: 'p', selectedSize: 'M', quantity: 2 }], 'M')).toBe(true);
  });
});