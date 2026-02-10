import http from 'k6/http';
import { check } from 'k6';
import { getHeaders } from '../config/headers.js';
import { thresholds } from '../config/thresholds.js';
import { getBaseUrl } from '../utils/environment.js';
import { buildSummaryReport } from '../utils/reporting.js';
import { assertGulfOrderResponse } from '../utils/assertions-gulf.js';
import { assertRiaOrderResponse } from '../utils/assertions-ria.js';

/**
 * Phase 4 — Combined Pipeline Throughput
 *
 * Alternates Gulf and RIA submissions to measure combined pipeline
 * throughput under mixed workload.
 *
 * Total: ~5,000 orders (2,500 Gulf + 2,500 RIA)
 *   - Gulf: 100/batch x 25 iterations = 2,500
 *   - RIA:  50/batch  x 50 iterations = 2,500
 *
 * Gulf runs first, then RIA starts after Gulf finishes.
 */

export const options = {
  scenarios: {
    gulf_mixed: {
      executor: 'per-vu-iterations',
      vus: 1,
      iterations: 25,
      maxDuration: '10m',
      startTime: '0s',
      exec: 'gulfSubmit',
    },
    ria_mixed: {
      executor: 'per-vu-iterations',
      vus: 1,
      iterations: 50,
      maxDuration: '20m',
      startTime: '10m',
      exec: 'riaSubmit',
    },
  },
  thresholds,
};

const REPORT_FOLDER = 'spuk-combined';
const REPORT_PREFIX = 'combined-pipeline';

export function gulfSubmit() {
  const payload = JSON.stringify({
    count: 100,
    orderType: 'bank-transfer',
    partnerCode: 'gulf',
  });

  const res = http.post(
    `${getBaseUrl()}/rubbish/generate-inbound-orders`,
    payload,
    { headers: getHeaders(), tags: { partner: 'gulf' } }
  );

  check(res, {
    'Gulf request accepted': (r) => r.status === 201,
  });

  assertGulfOrderResponse(res, 100);
}

export function riaSubmit() {
  const payload = JSON.stringify({ count: 50 });

  const res = http.post(
    `${getBaseUrl()}/rubbish/generate-ria-outbound-orders`,
    payload,
    { headers: getHeaders(), tags: { partner: 'ria' } }
  );

  check(res, {
    'RIA request accepted': (r) => r.status === 201,
  });

  assertRiaOrderResponse(res, 50);
}

export const handleSummary = buildSummaryReport(REPORT_FOLDER, REPORT_PREFIX);
