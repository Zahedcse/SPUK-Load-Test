import http from 'k6/http';
import { check } from 'k6';
import { buildSummaryReport } from '../utils/reporting.js';
import { getHeaders } from '../config/headers.js';
import { thresholds } from '../config/thresholds.js';
import { getBaseUrl } from '../utils/environment.js';
import { assertGulfOrderResponse } from '../utils/assertions-gulf.js';
export const options = {
  scenarios: {
    gulf_baseline: {
      executor: 'per-vu-iterations',
      vus: 1,
      iterations: 100,
      maxDuration: '5m',
    },
  },
  thresholds,
};

// Optional report configuration (set to null/"" to disable)
const REPORT_FOLDER = 'spuk-gulf';
const REPORT_PREFIX = 'gulf-inbound';

export default function () {
  const payload = JSON.stringify({
    count: 10,
    orderType: 'bank-transfer',
    partnerCode: 'gulf',
  });

  const res = http.post(
    `${getBaseUrl()}/rubbish/generate-inbound-orders`, payload,
    { headers: getHeaders() }
  );

  check(res, {
    'Gulf request accepted': (r) => r.status === 201,
  });

  assertGulfOrderResponse(res, 10);
}

export const handleSummary = buildSummaryReport(REPORT_FOLDER, REPORT_PREFIX);
