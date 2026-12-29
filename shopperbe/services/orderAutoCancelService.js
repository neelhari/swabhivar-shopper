const pool = require('../db');

/**
 * Automatically cancels orders that remain in 'pending' status for more than 24 hours
 * without vendor response/dispatch, and cancels any linked referral commission.
 */
async function runAutoCancelExpiredOrders() {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const expiredRes = await client.query(`
      SELECT o.id, o.order_number, o.user_id, o.vendor_id
      FROM orders o
      WHERE LOWER(COALESCE(o.status, 'pending')) = 'pending'
        AND o.created_at <= NOW() - INTERVAL '24 hours'
        AND NOT EXISTS (
          SELECT 1 FROM order_shipments s WHERE s.order_id = o.id
        )
      FOR UPDATE SKIP LOCKED
    `);

    for (const order of expiredRes.rows) {
      await client.query(
        `UPDATE orders SET status = 'cancelled' WHERE id = $1`,
        [order.id]
      );

      // Cancel any pending referral reward linked to this order (if table exists)
      try {
        await client.query(
          `UPDATE referral_rewards
           SET status = 'cancelled', cancellation_reason = 'Order auto-cancelled (vendor no response within 24h)'
           WHERE order_id = $1 AND LOWER(COALESCE(status, '')) != 'cancelled'`,
          [order.id]
        );
      } catch {}
    }

    await client.query('COMMIT');
    if (expiredRes.rows.length > 0) {
      console.log(`⏰ Auto-cancelled ${expiredRes.rows.length} un-responded order(s) after 24h.`);
    }
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.warn('Auto-cancel job warning:', err.message);
  } finally {
    client.release();
  }
}

function startOrderAutoCancelScheduler() {
  setTimeout(() => {
    runAutoCancelExpiredOrders();
    setInterval(runAutoCancelExpiredOrders, 15 * 60 * 1000);
  }, 30 * 1000);
}

module.exports = { runAutoCancelExpiredOrders, startOrderAutoCancelScheduler };
