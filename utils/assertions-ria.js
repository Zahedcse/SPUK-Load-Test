import { check } from 'k6';
import {
  totalRequestedOrders,
  totalProcessedOrders,
  totalFailedOrders,
} from './metrics.js';

export function assertRiaOrderResponse(res, requestedCount) {
  totalRequestedOrders.add(requestedCount);

  let body;
  try {
    body = res.json();
  } catch (e) {
    totalFailedOrders.add(requestedCount);
    return check(res, {
      'RIA response is valid JSON': () => false,
    });
  }

  const orders = body.orders || [];
  totalProcessedOrders.add(orders.length);

  if (orders.length !== requestedCount) {
    totalFailedOrders.add(requestedCount - orders.length);
  }

  return check(body, {
    // Top-level validations
    'RIA success is true': (b) => b.success === true,
    'RIA count matches requested': (b) => b.count === requestedCount,
    'RIA orders array present': (b) => Array.isArray(b.orders),
    'RIA orders length matches count': (b) =>
      Array.isArray(b.orders) && b.orders.length === b.count,

    // Partner-level validation
    'RIA partnerCode is ria': (b) => b.partnerCode === 'ria',

    // Per-order validation (payMode intentionally excluded)
    'RIA orders are valid': () =>
      orders.every((o) =>
        typeof o.id === 'number' &&
        typeof o.refNo === 'string' &&
        o.refNo.length > 0 &&
        o.partnerCode === 'ria'
      ),
  });
}
