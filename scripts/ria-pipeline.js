import http from 'k6/http';
import { check } from 'k6';
import { getHeaders } from '../config/headers.js';
import { thresholds } from '../config/thresholds.js';
import { getBaseUrl } from '../utils/environment.js';
import { buildSummaryReport } from '../utils/reporting.js';
import { assertRiaOrderResponse } from '../utils/assertions-ria.js';

/**
 * Phase 4 — RIA Pipeline Capacity
 *
 * Submits 2,500 total orders (50/batch x 50 iterations) to measure
 * end-to-end pipeline completion time.
 *
 * Answers: How long does it take to ingest 2,500 RIA orders?
 * Check orders_requested vs orders_processed in the report.
 */

const BATCH_SIZE = 50;
const ITERATIONS = 50;

export const options = {
  scenarios: {
    ria_pipeline: {
      executor: 'per-vu-iterations',
      vus: 1,
      iterations: ITERATIONS,
      maxDuration: '30m',
    },
  },
  thresholds,
};

const REPORT_FOLDER = 'spuk-ria';
const REPORT_PREFIX = 'ria-pipeline';

export default function () {
  const payload = JSON.stringify({ count: BATCH_SIZE });

  const res = http.post(
    `${getBaseUrl()}/rubbish/generate-ria-outbound-orders`,
    payload,
    { headers: getHeaders() }
  );

  check(res, {
    'RIA request accepted': (r) => r.status === 201,
  });

  assertRiaOrderResponse(res, BATCH_SIZE);
}

export const handleSummary = buildSummaryReport(REPORT_FOLDER, REPORT_PREFIX);
