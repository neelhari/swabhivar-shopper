/**
 * Single source of truth for Gender filtering across Home, Shop, Filters, and Collections.
 * - "Men" strictly matches items explicitly tagged as Men (never null/empty/Any).
 * - "Women" matches items tagged as Women (and legacy untagged items that are not Men).
 */
export function matchesGender(item, selectedGender) {
  if (!selectedGender) return true;
  const target = String(selectedGender).trim().toLowerCase();
  const itemGender = String(item?.gender || '').trim().toLowerCase();

  if (target === 'men') {
    return itemGender === 'men';
  }
  if (target === 'women') {
    return itemGender === 'women' || itemGender === 'any' || itemGender === '';
  }
  return itemGender === target;
}
