import http from 'k6/http';
import { check } from 'k6';
import { getHeaders } from '../config/headers.js';
import { thresholds } from '../config/thresholds.js';
import { getBaseUrl } from '../utils/environment.js';
import { buildSummaryReport } from '../utils/reporting.js';
import { assertGulfOrderResponse } from '../utils/assertions-gulf.js';

/**
 * Phase 2 — Gulf Batch Size Sweep
 *
 * Tests increasing batch sizes (10 → 1,000) to find the system's
 * capacity ceiling. Each scenario runs sequentially (staggered startTime)
 * with 1 VU to isolate batch-size impact from concurrency.
 *
 * Expected output: per-scenario metrics in terminal + aggregate HTML report.
 */

export const options = {
  scenarios: {
    batch_10: {
      executor: 'per-vu-iterations', vus: 1, iterations: 30,
      maxDuration: '2m', startTime: '0s',
      exec: 'gulfBatch', env: { BATCH_SIZE: '10' },
    },
    batch_25: {
      executor: 'per-vu-iterations', vus: 1, iterations: 30,
      maxDuration: '3m', startTime: '2m',
      exec: 'gulfBatch', env: { BATCH_SIZE: '25' },
    },
    batch_50: {
      executor: 'per-vu-iterations', vus: 1, iterations: 30,
      maxDuration: '4m', startTime: '5m',
      exec: 'gulfBatch', env: { BATCH_SIZE: '50' },
    },
    batch_100: {
      executor: 'per-vu-iterations', vus: 1, iterations: 30,
      maxDuration: '5m', startTime: '9m',
      exec: 'gulfBatch', env: { BATCH_SIZE: '100' },
    },
    batch_250: {
      executor: 'per-vu-iterations', vus: 1, iterations: 20,
      maxDuration: '7m', startTime: '14m',
      exec: 'gulfBatch', env: { BATCH_SIZE: '250' },
    },
    batch_500: {
      executor: 'per-vu-iterations', vus: 1, iterations: 10,
      maxDuration: '8m', startTime: '21m',
      exec: 'gulfBatch', env: { BATCH_SIZE: '500' },
    },
    batch_1000: {
      executor: 'per-vu-iterations', vus: 1, iterations: 5,
      maxDuration: '10m', startTime: '29m',
      exec: 'gulfBatch', env: { BATCH_SIZE: '1000' },
    },
  },
  thresholds,
};

const REPORT_FOLDER = 'spuk-gulf';
const REPORT_PREFIX = 'gulf-batch-sweep';

export function gulfBatch() {
  const count = parseInt(__ENV.BATCH_SIZE, 10);

  const payload = JSON.stringify({
    count: count,
    orderType: 'bank-transfer',
    partnerCode: 'gulf',
  });

  const res = http.post(
    `${getBaseUrl()}/rubbish/generate-inbound-orders`,
    payload,
    { headers: getHeaders(), tags: { batch_size: String(count) } }
  );

  check(res, {
    'Gulf request accepted': (r) => r.status === 201,
  });

  assertGulfOrderResponse(res, count);
}

export const handleSummary = buildSummaryReport(REPORT_FOLDER, REPORT_PREFIX);
