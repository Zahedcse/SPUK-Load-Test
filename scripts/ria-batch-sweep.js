import http from 'k6/http';
import { check } from 'k6';
import { getHeaders } from '../config/headers.js';
import { thresholds } from '../config/thresholds.js';
import { getBaseUrl } from '../utils/environment.js';
import { buildSummaryReport } from '../utils/reporting.js';
import { assertRiaOrderResponse } from '../utils/assertions-ria.js';

/**
 * Phase 2 — RIA Batch Size Sweep
 *
 * Tests increasing batch sizes (5 → 250) to find the system's
 * capacity ceiling. RIA is tested with smaller upper bounds than Gulf
 * because baseline showed RIA is significantly slower per order.
 *
 * Each scenario runs sequentially (staggered startTime) with 1 VU.
 */

export const options = {
  scenarios: {
    batch_5: {
      executor: 'per-vu-iterations', vus: 1, iterations: 30,
      maxDuration: '3m', startTime: '0s',
      exec: 'riaBatch', env: { BATCH_SIZE: '5' },
    },
    batch_10: {
      executor: 'per-vu-iterations', vus: 1, iterations: 30,
      maxDuration: '4m', startTime: '3m',
      exec: 'riaBatch', env: { BATCH_SIZE: '10' },
    },
    batch_25: {
      executor: 'per-vu-iterations', vus: 1, iterations: 30,
      maxDuration: '6m', startTime: '7m',
      exec: 'riaBatch', env: { BATCH_SIZE: '25' },
    },
    batch_50: {
      executor: 'per-vu-iterations', vus: 1, iterations: 30,
      maxDuration: '8m', startTime: '13m',
      exec: 'riaBatch', env: { BATCH_SIZE: '50' },
    },
    batch_100: {
      executor: 'per-vu-iterations', vus: 1, iterations: 20,
      maxDuration: '10m', startTime: '21m',
      exec: 'riaBatch', env: { BATCH_SIZE: '100' },
    },
    batch_250: {
      executor: 'per-vu-iterations', vus: 1, iterations: 10,
      maxDuration: '15m', startTime: '31m',
      exec: 'riaBatch', env: { BATCH_SIZE: '250' },
    },
  },
  thresholds,
};

const REPORT_FOLDER = 'spuk-ria';
const REPORT_PREFIX = 'ria-batch-sweep';

export function riaBatch() {
  const count = parseInt(__ENV.BATCH_SIZE, 10);

  const payload = JSON.stringify({ count: count });

  const res = http.post(
    `${getBaseUrl()}/rubbish/generate-ria-outbound-orders`,
    payload,
    { headers: getHeaders(), tags: { batch_size: String(count) } }
  );

  check(res, {
    'RIA request accepted': (r) => r.status === 201,
  });

  assertRiaOrderResponse(res, count);
}

export const handleSummary = buildSummaryReport(REPORT_FOLDER, REPORT_PREFIX);
