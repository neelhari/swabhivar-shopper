const pool = require('../db');

/**
 * Evaluates the 4 Customer Offers for an order (product price only, non-overlapping):
 * 1. first_checkout  (Every Month - First Checkout)
 * 2. third_checkout  (Every Month - Third Checkout)
 * 3. weekend         (Saturday & Sunday)
 * 4. festival        (Festival Offer)
 *
 * Returns a single non-overlapping offer credit object so backend never double-credits.
 */
async function evaluateSingleEligibleOffer({ userId, productSubtotal, orderDate = new Date() }) {
  try {
    const subtotal = Number(productSubtotal || 0);
    if (!userId || subtotal <= 0) return null;

    const offersRes = await pool.query(
      `SELECT id, name, discount_percent, offer_rule_key, expires_at
       FROM offers
       WHERE is_active = true
         AND (expires_at IS NULL OR expires_at >= NOW())`
    ).catch(() => ({ rows: [] }));

    const activeOffers = offersRes.rows || [];
    if (activeOffers.length === 0) return null;

    // Count customer's non-cancelled orders in the current month
    const monthCountRes = await pool.query(
      `SELECT COUNT(*)::int AS cnt
       FROM orders
       WHERE user_id = $1
         AND DATE_TRUNC('month', created_at) = DATE_TRUNC('month', $2::timestamp)
         AND LOWER(COALESCE(status, '')) != 'cancelled'`,
      [userId, orderDate]
    );
    const monthlyOrderCount = monthCountRes.rows[0]?.cnt || 0;
    const dayOfWeek = orderDate.getDay(); // 0 = Sun, 6 = Sat
    const isWeekend = dayOfWeek === 0 || dayOfWeek === 6;

    const candidates = [];

    for (const offer of activeOffers) {
      const pct = Number(offer.discount_percent || 1);
      if (pct <= 0) continue;
      const key = String(offer.offer_rule_key || '').toLowerCase();
      const nameLower = String(offer.name || '').toLowerCase();

      const isFirst = key === 'first_checkout' || nameLower.includes('first checkout');
      const isThird = key === 'third_checkout' || nameLower.includes('third checkout');
      const isWknd = key === 'weekend' || nameLower.includes('saturday') || nameLower.includes('weekend');
      const isFest = key === 'festival' || nameLower.includes('festival');

      if (isFirst && monthlyOrderCount === 1) {
        candidates.push({ offer, pct, rule: 'first_checkout' });
      } else if (isThird && monthlyOrderCount === 3) {
        candidates.push({ offer, pct, rule: 'third_checkout' });
      } else if (isWknd && isWeekend) {
        candidates.push({ offer, pct, rule: 'weekend' });
      } else if (isFest) {
        candidates.push({ offer, pct, rule: 'festival' });
      }
    }

    if (candidates.length === 0) return null;

    // Pick single highest percentage offer only (never double-credit)
    candidates.sort((a, b) => b.pct - a.pct);
    const chosen = candidates[0];
    const creditAmount = Number(((subtotal * chosen.pct) / 100).toFixed(2));

    return {
      offerId: chosen.offer.id,
      offerName: chosen.offer.name,
      rule: chosen.rule,
      percent: chosen.pct,
      creditAmount,
    };
  } catch (err) {
    console.warn('evaluateSingleEligibleOffer warning:', err.message);
    return null;
  }
}

module.exports = { evaluateSingleEligibleOffer };
