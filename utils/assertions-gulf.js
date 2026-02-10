import { check } from 'k6';
import {
  totalRequestedOrders,
  totalProcessedOrders,
  totalFailedOrders,
} from './metrics.js';

export function assertGulfOrderResponse(res, requestedCount) {
  totalRequestedOrders.add(requestedCount);

  let responseBody;
  try {
    responseBody = res.json();
  } catch (e) {
    totalFailedOrders.add(requestedCount);
    return check(res, {
      'Gulf response is valid JSON': () => false,
    });
  }

  const orders = Array.isArray(responseBody.orders)
    ? responseBody.orders
    : [];

  totalProcessedOrders.add(orders.length);

  if (orders.length !== requestedCount) {
    totalFailedOrders.add(requestedCount - orders.length);
  }

  return check(responseBody, {
    // Top-level validations
    'Gulf success is true': (response) => response.success === true,
    'Gulf count matches requested': (response) =>
      response.count === requestedCount,
    'Gulf orders array present': (response) =>
      Array.isArray(response.orders),
    'Gulf orders length matches count': (response) =>
      Array.isArray(response.orders) && response.orders.length === response.count,

    // Partner-level validation
    'Gulf partnerCode is correct': (response) =>
      response.partnerCode === 'gulf',

    // Per-order validation (minimal, stable contract)
    'Gulf orders are valid': () =>
      orders.every((order) =>
        typeof order.id === 'number' &&
        typeof order.refNo === 'string' &&
        order.refNo.length > 0 &&
        order.partnerCode === 'gulf'
      ),
  });
}
