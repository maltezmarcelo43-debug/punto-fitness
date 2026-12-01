import { describe, expect, it } from 'vitest';
import { productSoldOut, soldOutLast, variantSoldOut } from '@/lib/availability';

const p = (name: string, ...v: [number, number | null][]) => ({ name, variants: v.map(([price, stock]) => ({ price, stock })) });

describe('availability', () => {
  it('marks price 0 or stock 0 as sold out', () => {
    expect(variantSoldOut({ price: 0, stock: 0 })).toBe(true);
    expect(variantSoldOut({ price: 500, stock: 0 })).toBe(true);
    expect(variantSoldOut({ price: 0, stock: null })).toBe(true);
    expect(variantSoldOut({ price: 500, stock: null })).toBe(false);
    expect(variantSoldOut({ price: 500, stock: 3 })).toBe(false);
  });
  it('a product is sold out only when every presentation is', () => {
    expect(productSoldOut(p('a', [0, 0]))).toBe(true);
    expect(productSoldOut(p('b', [0, 0], [500, null]))).toBe(false);
    expect(productSoldOut({ variants: [] })).toBe(false);
  });
  it('moves sold-out products to the end keeping the order of the rest', () => {
    const list = [p('agotado1', [0, 0]), p('a', [10, null]), p('agotado2', [0, 0]), p('b', [20, 2])];
    expect(soldOutLast(list).map((x) => x.name)).toEqual(['a', 'b', 'agotado1', 'agotado2']);
  });
});
