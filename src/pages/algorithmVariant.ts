export interface VariantLike {
  id: string;
}

/** URL 或按钮值 -> 页面实际 variant；非法值回退 base。 */
export function normalizeVariantId(value: string | null | undefined, variants: VariantLike[] | undefined): string {
  if (!value || value === 'base') return 'base';
  return variants?.some((variant) => variant.id === value) ? value : 'base';
}

/** 生成与当前算法页共享的 variant URL；base 时删除参数。 */
export function buildVariantUrl(pathname: string, search: string, variantId: string): string {
  const params = new URLSearchParams(search);
  if (variantId === 'base') params.delete('variant');
  else params.set('variant', variantId);
  const query = params.toString();
  return `${pathname}${query ? `?${query}` : ''}`;
}
