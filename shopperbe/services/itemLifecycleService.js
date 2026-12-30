const pool = require('../db');
const vendorAccountingService = require('./vendorAccountingService');

let tablesEnsured = false;

async function ensureTables(client = pool) {
  if (tablesEnsured && client === pool) return;

  await client.query(`
    CREATE TABLE IF NOT EXISTS vendor_payout_requests (
      id SERIAL PRIMARY KEY,
      request_uid VARCHAR(64) UNIQUE NOT NULL,
      vendor_id INTEGER NOT NULL,
      gross_product_amount NUMERIC(12,2) DEFAULT 0,
      commission_amount NUMERIC(12,2) DEFAULT 0,
      debt_recovered NUMERIC(12,2) DEFAULT 0,
      net_payout_amount NUMERIC(12,2) NOT NULL,
      item_count INTEGER DEFAULT 1,
      items_snapshot JSONB DEFAULT '[]'::jsonb,
      bank_snapshot JSONB DEFAULT '{}'::jsonb,
      status VARCHAR(32) DEFAULT 'pending',
      utr_reference VARCHAR(120),
      admin_notes TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      paid_at TIMESTAMP
    )
  `);

  await client.query(`
    CREATE TABLE IF NOT EXISTS order_item_financials (
      id SERIAL PRIMARY KEY,
      unit_uid VARCHAR(96) UNIQUE NOT NULL,
      order_id INTEGER NOT NULL,
      order_number VARCHAR(64) NOT NULL,
      unit_index INTEGER NOT NULL DEFAULT 1,
      vendor_id INTEGER,
      customer_id INTEGER,
      product_id INTEGER,
      product_name TEXT,
      variant_label TEXT,
      product_image TEXT,
      product_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      commission_percent NUMERIC(5,2) NOT NULL DEFAULT 5.00,
      commission_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      vendor_net_amount NUMERIC(12,2) NOT NULL DEFAULT 0,
      return_days INTEGER NOT NULL DEFAULT 0,
      payment_method VARCHAR(24) DEFAULT 'prepaid',
      item_status VARCHAR(40) NOT NULL DEFAULT 'pending',
      delivered_at TIMESTAMP,
      return_eligible_until TIMESTAMP,
      vendor_payout_status VARCHAR(40) NOT NULL DEFAULT 'locked',
      payout_request_id INTEGER,
      referral_referrer_type VARCHAR(20),
      referral_referrer_id INTEGER,
      referral_code VARCHAR(32),
      referral_percent NUMERIC(5,2) DEFAULT 0,
      referral_amount NUMERIC(12,2) DEFAULT 0,
      referral_status VARCHAR(40) NOT NULL DEFAULT 'none',
      referral_payout_id VARCHAR(64),
      cancellation_reason TEXT,
      created_at TIMESTAMP DEFAULT NOW(),
      updated_at TIMESTAMP DEFAULT NOW()
    )
  `);

  await client.query(`ALTER TABLE referral_rewards ADD COLUMN IF NOT EXISTS cancellation_reason TEXT`).catch(() => {});
  await client.query(`ALTER TABLE referral_rewards ADD COLUMN IF NOT EXISTS payout_reference VARCHAR(120)`).catch(() => {});

  if (client === pool) tablesEnsured = true;
}

function parseReturnDays(returnPolicy) {
  if (!returnPolicy || typeof returnPolicy !== 'string') return 0;
  const lower = returnPolicy.toLowerCase();
  if (lower.includes('no return') || lower.includes('non-return') || lower.includes('non return') || lower.includes('sensitive')) {
    return 0;
  }
  const match = lower.match(/(\d+)\s*day/);
  return match ? Math.max(0, parseInt(match[1], 10)) : 0;
}

/**
 * Resolves customer referrer (vendor or customer) and configured customer_referral_percent.
 */
async function resolveCustomerReferrer(customerId, client = pool) {
  if (!customerId) return null;
  const uRes = await client.query('SELECT id, referred_by FROM users WHERE id = $1', [customerId]);
  if (uRes.rows.length === 0) return null;
  const referredBy = (uRes.rows[0].referred_by || '').trim();
  if (!referredBy) return null;

  let referrerType = null;
  let referrerId = null;

  const vCheck = await client.query('SELECT id FROM vendors WHERE referral_code = $1', [referredBy]);
  if (vCheck.rows.length > 0) {
    referrerType = 'vendor';
    referrerId = vCheck.rows[0].id;
  } else {
    const cCheck = await client.query('SELECT id FROM users WHERE referral_code = $1', [referredBy]);
    if (cCheck.rows.length > 0) {
      if (cCheck.rows[0].id === customerId) return null; // block self-referral
      referrerType = 'customer';
      referrerId = cCheck.rows[0].id;
    }
  }
  if (!referrerType || !referrerId) return null;

  let percent = 1.0;
  try {
    const sRes = await client.query("SELECT value FROM settings WHERE key = 'customer_referral_percent'");
    if (sRes.rows.length > 0) {
      const parsed = parseFloat(sRes.rows[0].value);
      if (!isNaN(parsed) && parsed >= 0 && parsed <= 100) percent = parsed;
    }
  } catch {}

  if (percent <= 0) return null;
  return { referrerType, referrerId, referralCode: referredBy, percent };
}

/**
 * Creates Myntra-style per-dress rows in order_item_financials at checkout.
 * - Commission & Referral are calculated STRICTLY on product price (never delivery or 4% gateway fee).
 * - Both Vendor Payout and Referral start in 'locked' / 'pending' state until Delivery + Return Window finishes.
 */
async function createOrderItemFinancials({
  orderId,
  orderNumber,
  customerId = null,
  verifiedItems = [],
  paymentMethod = 'prepaid',
  client = pool
}) {
  await ensureTables(client);

  const productIds = verifiedItems
    .map(i => parseInt(i.product_id || i.product?.id || i.id, 10))
    .filter(id => !isNaN(id) && id > 0);

  const prodPolicyMap = {};
  if (productIds.length > 0) {
    const pRes = await client.query(
      'SELECT id, name, return_policy, return_days, image_url, vendor_id FROM products WHERE id = ANY($1::int[])',
      [productIds]
    ).catch(async () => {
      return await client.query(
        'SELECT id, name, return_policy, image_url, vendor_id FROM products WHERE id = ANY($1::int[])',
        [productIds]
      );
    });
    for (const p of pRes.rows) prodPolicyMap[p.id] = p;
  }

  const vendorRateCache = {};
  const referrer = await resolveCustomerReferrer(customerId, client);

  let unitSeq = 0;
  const createdUnits = [];

  for (const item of verifiedItems) {
    const pid = parseInt(item.product_id || item.product?.id || item.id, 10) || null;
    const dbProd = (pid && prodPolicyMap[pid]) || {};
    const vid = item.vendor_id || item.product?.vendor_id || dbProd.vendor_id || null;
    const qty = Math.max(1, parseInt(item.qty || item.quantity || 1, 10));

    // Verified single-unit product selling price ONLY (excludes delivery & 4% payment gateway fee)
    const unitProductPrice = Math.round(parseFloat(item.variant?.price ?? item.product?.price ?? item.price ?? 0) * 100) / 100;

    let commPercent = 5.0;
    if (vid) {
      if (vendorRateCache[vid] === undefined) {
        try {
          const info = await vendorAccountingService.getVendorActiveCommissionRate(vid, client);
          vendorRateCache[vid] = info.commissionPercent;
        } catch {
          vendorRateCache[vid] = 5.0;
        }
      }
      commPercent = vendorRateCache[vid];
    }

    const returnPolicyStr = item.return_policy || item.product?.return_policy || dbProd.return_policy || '';
    const explicitReturnDays = dbProd.return_days !== undefined && dbProd.return_days !== null
      ? Math.max(0, parseInt(dbProd.return_days, 10) || 0)
      : null;
    const returnDays = explicitReturnDays !== null ? explicitReturnDays : parseReturnDays(returnPolicyStr);
    const productName = item.product?.name || item.name || dbProd.name || 'Product';
    const variantLabel = [item.variant?.color, item.variant?.size].filter(Boolean).join(' / ') || null;
    const productImage = item.product?.image_url || item.image_url || dbProd.image_url || null;

    // Expand each unit (e.g. 5 dresses from same vendor -> 5 separate Myntra-style rows)
    const expandCount = qty <= 50 ? qty : 1;
    const multiplier = qty <= 50 ? 1 : qty;

    for (let u = 0; u < expandCount; u++) {
      unitSeq += 1;
      const unitUid = `${orderNumber}-ITEM-${unitSeq}`;
      const lineProductAmt = Math.round(unitProductPrice * multiplier * 100) / 100;
      const commAmt = Math.round((lineProductAmt * (commPercent / 100)) * 100) / 100;
      const vendorNet = Math.round((lineProductAmt - commAmt) * 100) / 100;

      const hasRef = Boolean(referrer && lineProductAmt > 0);
      const refPct = hasRef ? referrer.percent : 0;
      const refAmt = hasRef ? Math.round((lineProductAmt * (refPct / 100)) * 100) / 100 : 0;
      const refStatus = hasRef && refAmt > 0 ? 'locked' : 'none';

      const ins = await client.query(
        `INSERT INTO order_item_financials (
          unit_uid, order_id, order_number, unit_index, vendor_id, customer_id,
          product_id, product_name, variant_label, product_image,
          product_amount, commission_percent, commission_amount, vendor_net_amount,
          return_days, payment_method, item_status, vendor_payout_status,
          referral_referrer_type, referral_referrer_id, referral_code,
          referral_percent, referral_amount, referral_status
        ) VALUES (
          $1, $2, $3, $4, $5, $6,
          $7, $8, $9, $10,
          $11, $12, $13, $14,
          $15, $16, 'pending', 'locked',
          $17, $18, $19,
          $20, $21, $22
        ) ON CONFLICT (unit_uid) DO NOTHING
        RETURNING *`,
        [
          unitUid, orderId, orderNumber, unitSeq, vid, customerId,
          pid, productName, variantLabel, productImage,
          lineProductAmt, commPercent, commAmt, vendorNet,
          returnDays, paymentMethod,
          hasRef ? referrer.referrerType : null,
          hasRef ? referrer.referrerId : null,
          hasRef ? referrer.referralCode : null,
          refPct, refAmt, refStatus
        ]
      );

      if (ins.rows[0]) {
        createdUnits.push(ins.rows[0]);
      }

      // Record per-item referral reward in 'pending' status (held until delivery + return window completion!)
      if (hasRef && refAmt > 0) {
        await client.query(
          `INSERT INTO referral_rewards (
            referrer_type, referrer_id, referral_code,
            referred_type, referred_id, event_type, event_reference,
            eligible_amount, reward_percent, reward_amount, status, notes
          ) VALUES (
            $1, $2, $3, 'customer', $4, 'customer_order', $5, $6, $7, $8, 'pending', $9
          ) ON CONFLICT (referrer_type, referrer_id, event_type, event_reference) DO NOTHING`,
          [
            referrer.referrerType,
            referrer.referrerId,
            referrer.referralCode,
            customerId,
            unitUid,
            lineProductAmt,
            refPct,
            refAmt,
            `Held until delivery & ${returnDays}-day return completion for ${productName} (${unitUid})`
          ]
        );
      }
    }
  }

  return createdUnits;
}

/**
 * Transitions matured delivered items (where return_eligible_until <= NOW() and no open return)
 * so Vendor sees 'eligible_to_request' (to Raise Payout Request) and Referral becomes 'eligible'/'approved'.
 */
async function syncMaturedItems(client = pool) {
  await ensureTables(client);

  // Also backfill any delivered orders whose items weren't marked delivered yet
  await client.query(`
    UPDATE order_item_financials oif
    SET item_status = 'delivered',
        delivered_at = COALESCE(oif.delivered_at, o.delivered_at, NOW()),
        return_eligible_until = COALESCE(oif.delivered_at, o.delivered_at, NOW()) + (oif.return_days || ' days')::interval,
        updated_at = NOW()
    FROM orders o
    WHERE oif.order_id = o.id
      AND LOWER(COALESCE(o.status, '')) IN ('delivered', 'return_period_completed')
      AND oif.item_status IN ('pending', 'dispatched', 'shipped')
  `);

  // Auto-cancel any items belonging to cancelled orders
  const cancelledItemsRes = await client.query(`
    UPDATE order_item_financials oif
    SET item_status = 'cancelled',
        vendor_payout_status = CASE WHEN oif.vendor_payout_status = 'paid' THEN 'paid' ELSE 'cancelled' END,
        referral_status = CASE WHEN oif.referral_status IN ('none', 'paid') THEN oif.referral_status ELSE 'cancelled' END,
        cancellation_reason = COALESCE(oif.cancellation_reason, 'Order cancelled'),
        updated_at = NOW()
    FROM orders o
    WHERE oif.order_id = o.id
      AND LOWER(COALESCE(o.status, '')) = 'cancelled'
      AND oif.item_status NOT IN ('cancelled', 'returned')
    RETURNING oif.unit_uid, oif.order_number
  `);

  for (const row of cancelledItemsRes.rows) {
    await client.query(
      `UPDATE referral_rewards
       SET status = 'cancelled', cancellation_reason = 'Order cancelled'
       WHERE (event_reference = $1 OR event_reference = $2) AND status NOT IN ('paid', 'cancelled')`,
      [row.unit_uid, row.order_number]
    );
  }

  // Unlock matured items for Vendor Request ('eligible_to_request') & Referral ('eligible')
  const maturedRes = await client.query(`
    UPDATE order_item_financials oif
    SET vendor_payout_status = CASE
          WHEN oif.vendor_payout_status = 'locked' THEN 'eligible_to_request'
          ELSE oif.vendor_payout_status
        END,
        referral_status = CASE
          WHEN oif.referral_status = 'locked' THEN 'eligible'
          ELSE oif.referral_status
        END,
        updated_at = NOW()
    WHERE oif.item_status = 'delivered'
      AND (oif.vendor_payout_status = 'locked' OR oif.referral_status = 'locked')
      AND oif.return_eligible_until IS NOT NULL
      AND oif.return_eligible_until <= NOW()
      AND NOT EXISTS (
        SELECT 1 FROM order_returns ret
        WHERE ret.order_id = oif.order_id
          AND (ret.vendor_id IS NULL OR ret.vendor_id = oif.vendor_id)
          AND ret.status NOT IN ('Return Rejected', 'Closed')
      )
    RETURNING unit_uid
  `);

  if (maturedRes.rows.length > 0) {
    const uids = maturedRes.rows.map(r => r.unit_uid);
    await client.query(
      `UPDATE referral_rewards
       SET status = 'approved',
           notes = 'Order delivered & return period completed — eligible for payout'
       WHERE event_reference = ANY($1::text[]) AND status = 'pending'`,
      [uids]
    );
  }

  return maturedRes.rows.length;
}

/**
 * Called when an order is marked delivered.
 */
async function markOrderDelivered({ orderId, client = pool }) {
  await ensureTables(client);
  await client.query(
    `UPDATE order_item_financials
     SET item_status = 'delivered',
         delivered_at = COALESCE(delivered_at, NOW()),
         return_eligible_until = COALESCE(delivered_at, NOW()) + (return_days || ' days')::interval,
         updated_at = NOW()
     WHERE order_id = $1 AND item_status NOT IN ('cancelled', 'returned')`,
    [orderId]
  );
  await syncMaturedItems(client);
}

/**
 * Cancels either a single Myntra-style dress item (itemFinancialId) or all items of an order.
 * Cancels both Vendor Payout and Referral Commission immediately.
 */
async function cancelOrderOrItem({
  orderId = null,
  orderNumber = null,
  itemFinancialId = null,
  reason = 'Order cancelled',
  client = pool
}) {
  await ensureTables(client);

  if (itemFinancialId) {
    const res = await client.query(
      `UPDATE order_item_financials
       SET item_status = 'cancelled',
           vendor_payout_status = CASE WHEN vendor_payout_status = 'paid' THEN 'paid' ELSE 'cancelled' END,
           referral_status = CASE WHEN referral_status IN ('none', 'paid') THEN referral_status ELSE 'cancelled' END,
           cancellation_reason = $1,
           updated_at = NOW()
       WHERE id = $2 AND (order_id = $3 OR $3 IS NULL)
       RETURNING *`,
      [reason, itemFinancialId, orderId]
    );
    const item = res.rows[0];
    if (item) {
      await client.query(
        `UPDATE referral_rewards
         SET status = 'cancelled', cancellation_reason = $1
         WHERE event_reference = $2 AND status != 'paid'`,
        [reason, item.unit_uid]
      );
      // Check if all items in this order are now cancelled
      const rem = await client.query(
        `SELECT COUNT(*)::int AS active_cnt
         FROM order_item_financials
         WHERE order_id = $1 AND item_status NOT IN ('cancelled', 'returned')`,
        [item.order_id]
      );
      if ((rem.rows[0]?.active_cnt || 0) === 0) {
        await client.query(`UPDATE orders SET status = 'cancelled' WHERE id = $1`, [item.order_id]);
      }
    }
    return item;
  }

  // Whole order cancel
  const itemsRes = await client.query(
    `UPDATE order_item_financials
     SET item_status = 'cancelled',
         vendor_payout_status = CASE WHEN vendor_payout_status = 'paid' THEN 'paid' ELSE 'cancelled' END,
         referral_status = CASE WHEN referral_status IN ('none', 'paid') THEN referral_status ELSE 'cancelled' END,
         cancellation_reason = $1,
         updated_at = NOW()
     WHERE (order_id = $2 OR order_number = $3)
       AND item_status != 'cancelled'
     RETURNING unit_uid, order_number`,
    [reason, orderId || -1, orderNumber || '']
  );

  const ordNum = orderNumber || itemsRes.rows[0]?.order_number;
  if (ordNum) {
    await client.query(
      `UPDATE referral_rewards
       SET status = 'cancelled', cancellation_reason = $1
       WHERE (event_reference = $2 OR event_reference LIKE $3) AND status != 'paid'`,
      [reason, ordNum, `${ordNum}-ITEM-%`]
    );
  }
  if (orderId) {
    await client.query(
      `UPDATE vendor_order_payouts SET status = 'cancelled', updated_at = NOW() WHERE order_id = $1 AND status != 'paid'`,
      [orderId]
    ).catch(() => {});
  }
  return itemsRes.rows;
}

/**
 * Marks items as returned when a return is approved/completed, cancelling both Vendor Payout & Referral.
 */
async function markItemsReturned({
  orderId,
  vendorId = null,
  returnedItems = null,
  reason = 'Product returned by customer',
  client = pool
}) {
  await ensureTables(client);

  let updatedRows = [];
  if (Array.isArray(returnedItems) && returnedItems.length > 0) {
    for (const ri of returnedItems) {
      const pid = parseInt(ri.product_id || ri.product?.id || ri.id, 10);
      const qty = Math.max(1, parseInt(ri.qty || ri.quantity || 1, 10));
      if (!isNaN(pid)) {
        const sub = await client.query(
          `UPDATE order_item_financials
           SET item_status = 'returned',
               vendor_payout_status = CASE WHEN vendor_payout_status = 'paid' THEN 'paid' ELSE 'cancelled' END,
               referral_status = CASE WHEN referral_status IN ('none', 'paid') THEN referral_status ELSE 'cancelled' END,
               cancellation_reason = $1,
               updated_at = NOW()
           WHERE id IN (
             SELECT id FROM order_item_financials
             WHERE order_id = $2 AND product_id = $3 AND item_status NOT IN ('cancelled', 'returned')
             ORDER BY unit_index ASC
             LIMIT $4
           )
           RETURNING unit_uid, order_number`,
          [reason, orderId, pid, qty]
        );
        updatedRows.push(...sub.rows);
      }
    }
  }

  if (updatedRows.length === 0) {
    const res = await client.query(
      `UPDATE order_item_financials
       SET item_status = 'returned',
           vendor_payout_status = CASE WHEN vendor_payout_status = 'paid' THEN 'paid' ELSE 'cancelled' END,
           referral_status = CASE WHEN referral_status IN ('none', 'paid') THEN referral_status ELSE 'cancelled' END,
           cancellation_reason = $1,
           updated_at = NOW()
       WHERE order_id = $2
         AND ($3::int IS NULL OR vendor_id = $3)
         AND item_status NOT IN ('cancelled', 'returned')
       RETURNING unit_uid, order_number`,
      [reason, orderId, vendorId]
    );
    updatedRows = res.rows;
  }

  for (const r of updatedRows) {
    await client.query(
      `UPDATE referral_rewards
       SET status = 'cancelled', cancellation_reason = $1
       WHERE (event_reference = $2 OR event_reference = $3) AND status != 'paid'`,
      [reason, r.unit_uid, r.order_number]
    );
  }

  if (vendorId) {
    await client.query(
      `UPDATE vendor_order_payouts SET status = 'cancelled', updated_at = NOW()
       WHERE order_id = $1 AND vendor_id = $2 AND status != 'paid'`,
      [orderId, vendorId]
    ).catch(() => {});
  }

  return updatedRows;
}

/**
 * Vendor raises a payout request for their 'eligible_to_request' items (after delivery + return completion).
 * Only AFTER this call does the request appear in Admin's Vendor Product Payouts bucket!
 */
async function raiseVendorPayoutRequest({ vendorId, itemIds = null }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await ensureTables(client);
    await syncMaturedItems(client);

    const vRes = await client.query(
      `SELECT id, name, store_name, email, phone,
              bank_account_holder_name, bank_name, bank_account_number, bank_ifsc_code,
              COALESCE(outstanding_debt, 0) AS outstanding_debt
       FROM vendors WHERE id = $1 FOR UPDATE`,
      [vendorId]
    );
    if (vRes.rows.length === 0) throw new Error('Vendor not found');
    const vendor = vRes.rows[0];

    if (!vendor.bank_account_number || !vendor.bank_ifsc_code) {
      throw new Error('Please add your Payout Bank Account details before raising a payout request.');
    }

    let itemsQuery = `
      SELECT * FROM order_item_financials
      WHERE vendor_id = $1 AND vendor_payout_status = 'eligible_to_request'
    `;
    const params = [vendorId];
    if (Array.isArray(itemIds) && itemIds.length > 0) {
      itemsQuery += ` AND id = ANY($2::int[])`;
      params.push(itemIds.map(id => parseInt(id, 10)).filter(Boolean));
    }
    itemsQuery += ` ORDER BY created_at ASC FOR UPDATE`;

    const eligibleRes = await client.query(itemsQuery, params);
    if (eligibleRes.rows.length === 0) {
      throw new Error('No return-completed eligible items available to request payout yet.');
    }

    const grossProduct = eligibleRes.rows.reduce((s, r) => s + parseFloat(r.product_amount || 0), 0);
    const totalComm = eligibleRes.rows.reduce((s, r) => s + parseFloat(r.commission_amount || 0), 0);
    const totalVendorNet = eligibleRes.rows.reduce((s, r) => s + parseFloat(r.vendor_net_amount || 0), 0);

    const currentDebt = parseFloat(vendor.outstanding_debt || 0);
    const debtRecovered = Math.round(Math.min(currentDebt, totalVendorNet) * 100) / 100;
    const netPayable = Math.round((totalVendorNet - debtRecovered) * 100) / 100;

    if (netPayable <= 0) {
      throw new Error('Eligible earnings were offset against outstanding reversal debt.');
    }

    if (debtRecovered > 0) {
      await client.query(
        'UPDATE vendors SET outstanding_debt = GREATEST(0, COALESCE(outstanding_debt, 0) - $1) WHERE id = $2',
        [debtRecovered, vendorId]
      );
    }

    const requestUid = `VPR-${Date.now()}-${vendorId}`;
    const itemsSnapshot = eligibleRes.rows.map(r => ({
      id: r.id,
      unit_uid: r.unit_uid,
      order_number: r.order_number,
      product_name: r.product_name,
      variant_label: r.variant_label,
      product_amount: parseFloat(r.product_amount),
      commission_percent: parseFloat(r.commission_percent),
      commission_amount: parseFloat(r.commission_amount),
      vendor_net_amount: parseFloat(r.vendor_net_amount),
    }));

    const bankSnapshot = {
      holder_name: vendor.bank_account_holder_name || vendor.name,
      bank_name: vendor.bank_name,
      account_number: vendor.bank_account_number,
      ifsc_code: vendor.bank_ifsc_code,
    };

    const reqIns = await client.query(
      `INSERT INTO vendor_payout_requests (
        request_uid, vendor_id, gross_product_amount, commission_amount,
        debt_recovered, net_payout_amount, item_count, items_snapshot, bank_snapshot, status
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, 'pending')
      RETURNING *`,
      [
        requestUid,
        vendorId,
        Math.round(grossProduct * 100) / 100,
        Math.round(totalComm * 100) / 100,
        debtRecovered,
        netPayable,
        eligibleRes.rows.length,
        JSON.stringify(itemsSnapshot),
        JSON.stringify(bankSnapshot)
      ]
    );

    const requestRow = reqIns.rows[0];
    const lockedIds = eligibleRes.rows.map(r => r.id);

    await client.query(
      `UPDATE order_item_financials
       SET vendor_payout_status = 'requested',
           payout_request_id = $1,
           updated_at = NOW()
       WHERE id = ANY($2::int[])`,
      [requestRow.id, lockedIds]
    );

    await client.query('COMMIT');
    return requestRow;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Admin settles a vendor's payout request from the Admin Payout Bucket.
 */
async function settleVendorPayoutRequest({ requestId, utrReference, adminNotes = '' }) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await ensureTables(client);

    const reqRes = await client.query(
      'SELECT * FROM vendor_payout_requests WHERE id = $1 FOR UPDATE',
      [requestId]
    );
    if (reqRes.rows.length === 0) throw new Error('Payout request not found');
    const reqRow = reqRes.rows[0];
    if (reqRow.status !== 'pending') throw new Error(`Request is already ${reqRow.status}`);

    await client.query(
      `UPDATE vendor_payout_requests
       SET status = 'paid',
           utr_reference = $1,
           admin_notes = $2,
           paid_at = NOW()
       WHERE id = $3`,
      [utrReference || null, adminNotes || null, requestId]
    );

    await client.query(
      `UPDATE order_item_financials
       SET vendor_payout_status = 'paid',
           updated_at = NOW()
       WHERE payout_request_id = $1`,
      [requestId]
    );

    const desc = `Settled Vendor Payout Request ${reqRow.request_uid} (${reqRow.item_count} item(s))${utrReference ? ` • UTR: ${utrReference}` : ''}`;
    await client.query(
      `INSERT INTO vendor_transactions (
        vendor_id, type, amount, order_number, description,
        gross_amount, commission_amount, net_amount, debt_recovered, bank_reference
      ) VALUES ($1, 'debit', $2, $3, $4, $5, $6, $2, $7, $8)`,
      [
        reqRow.vendor_id,
        reqRow.net_payout_amount,
        reqRow.request_uid,
        desc,
        reqRow.gross_product_amount,
        reqRow.commission_amount,
        reqRow.debt_recovered,
        utrReference || null
      ]
    );

    await client.query('COMMIT');
    return { success: true, requestUid: reqRow.request_uid };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

module.exports = {
  ensureTables,
  createOrderItemFinancials,
  syncMaturedItems,
  markOrderDelivered,
  cancelOrderOrItem,
  markItemsReturned,
  raiseVendorPayoutRequest,
  settleVendorPayoutRequest
};
