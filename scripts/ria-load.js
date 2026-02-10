import http from 'k6/http';
import { check } from 'k6';
import { getHeaders } from '../config/headers.js';
import { thresholds } from '../config/thresholds.js';
import { getBaseUrl } from '../utils/environment.js';
import { buildSummaryReport } from '../utils/reporting.js';

export const options = {
  scenarios: {
    ria_normal_load: {
      executor: 'per-vu-iterations',
      vus: 1,
      iterations: 1,
      maxDuration: '1s',
    },
  },
  thresholds,
};

// Optional report configuration (set to null/"" to disable)
const REPORT_FOLDER = 'spuk-ria';
const REPORT_PREFIX = 'ria-load';

export default function () {
  const payload = JSON.stringify({ count: 5 });

  const res = http.post(
    `${getBaseUrl()}/rubbish/generate-ria-outbound-orders`,
    payload,
    { headers: getHeaders() }
  );


  check(res, {
    'RIA request accepted': (r) => r.status === 201,
  });


}

export const handleSummary = buildSummaryReport(REPORT_FOLDER, REPORT_PREFIX);
