import { Counter } from 'k6/metrics';

export const totalRequestedOrders = new Counter('orders_requested');
export const totalProcessedOrders = new Counter('orders_processed');
export const totalFailedOrders = new Counter('orders_failed');

