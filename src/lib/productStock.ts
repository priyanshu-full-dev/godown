export interface ProductStockLike {
  colors?: string[];
  size?: string;
  sizes?: string[];
  sizeStocks?: Record<string, number>;
  colorSizeStocks?: Record<string, Record<string, number>>;
  stock?: number;
}

export interface CategoryStockConfig {
  hasColors?: boolean;
  hasSizes?: boolean;
}

/**
 * Build a case-insensitive map of category name -> stock tracking config.
 */
export function buildCategoryConfigMap(
  categories: Array<{ name?: string; hasColors?: boolean; hasSizes?: boolean }>
): Map<string, CategoryStockConfig> {
  const map = new Map<string, CategoryStockConfig>();
  for (const c of categories) {
    if (c.name) {
      map.set(c.name.toLowerCase(), {
        hasColors: c.hasColors !== false,
        hasSizes: c.hasSizes !== false
      });
    }
  }
  return map;
}

/**
 * Resolve normalized sizes list from a product document or payload.
 */
export function extractProductSizes(product: ProductStockLike): string[] {
  if (Array.isArray(product.sizes) && product.sizes.length > 0) {
    return product.sizes.map((s) => String(s).trim()).filter(Boolean);
  }
  if (product.size) {
    return String(product.size)
      .split(',')
      .map((s) => s.trim())
      .filter(Boolean);
  }
  return [];
}

/**
 * Compute real available stock for a product from variant breakdown records.
 * - Color-tracked categories (`hasColors !== false`): sums `colorSizeStocks` across active colors.
 *   Returns `0` if no colors or variant quantities have been added yet (ignores stale seeded `stock`).
 * - Size-only categories (`hasColors === false && hasSizes !== false`): sums `sizeStocks` across sizes.
 * - Plain unit-only categories (`hasColors === false && hasSizes === false`): uses `product.stock`.
 */
export function computeEffectiveProductStock(
  product: ProductStockLike,
  catConfig?: CategoryStockConfig | null
): number {
  const hasColors = catConfig ? catConfig.hasColors !== false : true;
  const hasSizes = catConfig ? catConfig.hasSizes !== false : true;

  const sizes = extractProductSizes(product);
  const colors = Array.isArray(product.colors)
    ? product.colors.map((c) => String(c).trim()).filter(Boolean)
    : [];

  if (hasColors) {
    if (colors.length === 0) {
      return 0;
    }
    const css = product.colorSizeStocks || {};
    let total = 0;
    for (const col of colors) {
      const szMap = css[col];
      if (!szMap || typeof szMap !== 'object') continue;
      const keysToSum = sizes.length > 0
        ? Array.from(new Set([...sizes, ...Object.keys(szMap)]))
        : Object.keys(szMap);
      for (const sz of keysToSum) {
        const qty = Number(szMap[sz]) || 0;
        if (qty > 0) total += qty;
      }
    }
    return total;
  }

  if (hasSizes) {
    const ss = product.sizeStocks || {};
    const keysToSum = sizes.length > 0
      ? Array.from(new Set([...sizes, ...Object.keys(ss)]))
      : Object.keys(ss);
    let total = 0;
    for (const sz of keysToSum) {
      const qty = Number(ss[sz]) || 0;
      if (qty > 0) total += qty;
    }
    return total;
  }

  return Math.max(0, Number(product.stock) || 0);
}

/**
 * Derive per-size totals cleanly from `colorSizeStocks` across active colors.
 */
export function computeSizeStocksFromColorMatrix(
  colors: string[],
  sizes: string[],
  colorSizeStocks: Record<string, Record<string, number>>
): Record<string, number> {
  const result: Record<string, number> = {};
  const allSizes = new Set(sizes);
  colors.forEach((col) => {
    Object.keys(colorSizeStocks[col] || {}).forEach((sz) => allSizes.add(sz));
  });
  allSizes.forEach((sz) => {
    let sum = 0;
    colors.forEach((col) => {
      const qty = Number(colorSizeStocks[col]?.[sz]) || 0;
      if (qty > 0) sum += qty;
    });
    result[sz] = sum;
  });
  return result;
}

/**
 * Match a challan item back to a product color/size variant and apply a stock delta (+/-).
 */
export function applyChallanVariantDelta(
  product: ProductStockLike,
  item: { code?: string; grade?: string; size?: string; pc?: number },
  sign: -1 | 1,
  catConfig?: CategoryStockConfig | null
): {
  stock: number;
  sizeStocks: Record<string, number>;
  colorSizeStocks: Record<string, Record<string, number>>;
} {
  const qty = Math.max(0, Number(item.pc) || 0);
  const delta = sign * qty;
  const hasColors = catConfig ? catConfig.hasColors !== false : true;
  const hasSizes = catConfig ? catConfig.hasSizes !== false : true;

  const colors = Array.isArray(product.colors)
    ? product.colors.map((c) => String(c).trim()).filter(Boolean)
    : [];
  const sizes = extractProductSizes(product);

  const nextColorSizeStocks: Record<string, Record<string, number>> = {};
  if (product.colorSizeStocks) {
    for (const [col, szMap] of Object.entries(product.colorSizeStocks)) {
      nextColorSizeStocks[col] = { ...(szMap || {}) };
    }
  }
  const nextSizeStocks: Record<string, number> = { ...(product.sizeStocks || {}) };

  const itemSizeRaw = (item.size || '').trim();
  const matchedSize =
    sizes.find((s) => s.toLowerCase() === itemSizeRaw.toLowerCase()) ||
    Object.keys(nextSizeStocks).find((s) => s.toLowerCase() === itemSizeRaw.toLowerCase()) ||
    itemSizeRaw ||
    sizes[0] ||
    'Standard';

  if (hasColors && colors.length > 0 && qty > 0) {
    const codeLower = (item.code || '').trim().toLowerCase();
    const gradeRaw = (item.grade || '').trim();
    const gradeName = gradeRaw.replace(/\s*\([^)]*\)\s*$/, '').trim().toLowerCase();

    let matchedCol: string | undefined;
    if (colors.length === 1 && (!codeLower || colors[0].toLowerCase().includes(codeLower) || (gradeName && colors[0].toLowerCase().includes(gradeName)))) {
      matchedCol = colors[0];
    } else {
      matchedCol = colors.find((c) => {
        const cl = c.toLowerCase();
        if (codeLower && cl === codeLower) return true;
        if (gradeName && cl === gradeName) return true;
        if (codeLower && cl.includes(codeLower)) return true;
        if (gradeName && cl.includes(gradeName)) return true;
        return false;
      });
    }

    if (matchedCol) {
      nextColorSizeStocks[matchedCol] = { ...(nextColorSizeStocks[matchedCol] || {}) };
      nextColorSizeStocks[matchedCol][matchedSize] = Math.max(
        0,
        (Number(nextColorSizeStocks[matchedCol][matchedSize]) || 0) + delta
      );
    }
  }

  if (hasSizes && matchedSize && qty > 0) {
    if (hasColors && colors.length > 0) {
      Object.assign(
        nextSizeStocks,
        computeSizeStocksFromColorMatrix(colors, sizes, nextColorSizeStocks)
      );
    } else {
      nextSizeStocks[matchedSize] = Math.max(
        0,
        (Number(nextSizeStocks[matchedSize]) || 0) + delta
      );
    }
  }

  const nextStock = (hasColors || hasSizes)
    ? computeEffectiveProductStock(
        {
          colors,
          sizes,
          size: product.size,
          sizeStocks: nextSizeStocks,
          colorSizeStocks: nextColorSizeStocks,
          stock: product.stock
        },
        catConfig
      )
    : Math.max(0, (Number(product.stock) || 0) + delta);

  return {
    stock: nextStock,
    sizeStocks: nextSizeStocks,
    colorSizeStocks: nextColorSizeStocks
  };
}
