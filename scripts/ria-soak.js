import http from 'k6/http';
import { check } from 'k6';
import { getHeaders } from '../config/headers.js';
import { thresholds } from '../config/thresholds.js';
import { getBaseUrl } from '../utils/environment.js';
import { buildSummaryReport } from '../utils/reporting.js';
import { assertRiaOrderResponse } from '../utils/assertions-ria.js';

/**
 * Phase 3 — RIA Sustained Throughput (Soak Test)
 *
 * Submits batches continuously for 30 minutes with 1 VU to detect:
 *   - Response time degradation over time
 *   - Pipeline queue depth growth
 *   - Sustained throughput ceiling
 *
 * Batch size: 25 orders per submission (per manager recommendation)
 */

const BATCH_SIZE = 25;

export const options = {
  scenarios: {
    ria_soak: {
      executor: 'constant-vus',
      vus: 1,
      duration: '30m',
    },
  },
  thresholds,
};

const REPORT_FOLDER = 'spuk-ria';
const REPORT_PREFIX = 'ria-soak';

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
