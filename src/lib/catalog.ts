// D:\duplicate-organo\organo\src\lib\catalog.ts
import type { CatalogItem, Product, KitProduct } from "@/lib/types";

export const isKit = (p: CatalogItem): p is KitProduct => p.kind === "kit";
export const isSingle = (p: CatalogItem): p is Product => p.kind === "single";

type ResolvedKitItem = { product: Product; quantity: number };

/**
 * DB-friendly kit resolver:
 * API MUST attach:
 * kit.resolvedItems = [{ product: <single>, quantity: n }, ...]
 */
export function resolveKit(kit: KitProduct): ResolvedKitItem[] {
  const resolved = (kit as unknown as { resolvedItems?: unknown }).resolvedItems;

  if (!Array.isArray(resolved)) {
    throw new Error(
      "Kit is missing resolvedItems. Ensure your API resolves kit.items into resolvedItems."
    );
  }

  return resolved.map((it: any) => {
    if (!it?.product) throw new Error("resolvedItems item missing product");
    return {
      product: it.product as Product,
      quantity: Number(it.quantity ?? 1),
    };
  });
}

export function kitIngredientsByProduct(kit: KitProduct) {
  return resolveKit(kit).map(({ product, quantity }) => ({
    name: product.name,
    sizeLabel: product.sizeLabel,
    quantity,
    ingredients: product.ingredients ?? [],
    howToUse: product.howToUse ?? [],
    description: product.description,
  }));
}
