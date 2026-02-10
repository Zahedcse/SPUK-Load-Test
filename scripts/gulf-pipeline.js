import http from 'k6/http';
import { check } from 'k6';
import { getHeaders } from '../config/headers.js';
import { thresholds } from '../config/thresholds.js';
import { getBaseUrl } from '../utils/environment.js';
import { buildSummaryReport } from '../utils/reporting.js';
import { assertGulfOrderResponse } from '../utils/assertions-gulf.js';

/**
 * Phase 4 — Gulf Pipeline Capacity
 *
 * Submits 5,000 total orders (100/batch x 50 iterations) to measure
 * end-to-end pipeline completion time.
 *
 * Answers: How long does it take to ingest 5,000 Gulf orders?
 * Check orders_requested vs orders_processed in the report.
 */

const BATCH_SIZE = 100;
const ITERATIONS = 50;

export const options = {
  scenarios: {
    gulf_pipeline: {
      executor: 'per-vu-iterations',
      vus: 1,
      iterations: ITERATIONS,
      maxDuration: '20m',
    },
  },
  thresholds,
};

const REPORT_FOLDER = 'spuk-gulf';
const REPORT_PREFIX = 'gulf-pipeline';

export default function () {
  const payload = JSON.stringify({
    count: BATCH_SIZE,
    orderType: 'bank-transfer',
    partnerCode: 'gulf',
  });

  const res = http.post(
    `${getBaseUrl()}/rubbish/generate-inbound-orders`,
    payload,
    { headers: getHeaders() }
  );

  check(res, {
    'Gulf request accepted': (r) => r.status === 201,
  });

  assertGulfOrderResponse(res, BATCH_SIZE);
}

export const handleSummary = buildSummaryReport(REPORT_FOLDER, REPORT_PREFIX);
