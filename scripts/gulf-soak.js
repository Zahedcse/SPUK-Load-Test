import http from 'k6/http';
import { check } from 'k6';
import { getHeaders } from '../config/headers.js';
import { thresholds } from '../config/thresholds.js';
import { getBaseUrl } from '../utils/environment.js';
import { buildSummaryReport } from '../utils/reporting.js';
import { assertGulfOrderResponse } from '../utils/assertions-gulf.js';

/**
 * Phase 3 — Gulf Sustained Throughput (Soak Test)
 *
 * Submits batches continuously for 30 minutes with 1 VU to detect:
 *   - Response time degradation over time (memory leaks, connection pool exhaustion)
 *   - Whether BullMQ pipeline keeps up or queue depth grows unbounded
 *   - At what sustained submission rate the pipeline falls behind
 *
 * Batch size: 50 orders per submission (per manager recommendation)
 */

const BATCH_SIZE = 50;

export const options = {
  scenarios: {
    gulf_soak: {
      executor: 'constant-vus',
      vus: 1,
      duration: '30m',
    },
  },
  thresholds,
};

const REPORT_FOLDER = 'spuk-gulf';
const REPORT_PREFIX = 'gulf-soak';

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
