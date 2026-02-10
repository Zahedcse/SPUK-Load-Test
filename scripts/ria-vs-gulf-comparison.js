import http from 'k6/http';
import { check } from 'k6';
import { Trend } from 'k6/metrics';
import { getHeaders } from '../config/headers.js';
import { thresholds } from '../config/thresholds.js';
import { getBaseUrl } from '../utils/environment.js';
import { buildSummaryReport } from '../utils/reporting.js';

/**
 * Feedback #3 — RIA vs Gulf Latency Comparison
 *
 * Runs identical iteration counts against both endpoints with matched
 * batch sizes to isolate per-order processing cost.
 *
 * Answers: Is RIA inherently slower? By how much? Does it scale differently?
 */

const gulfLatency = new Trend('gulf_response_ms');
const riaLatency = new Trend('ria_response_ms');

export const options = {
  scenarios: {
    gulf_comparison: {
      executor: 'per-vu-iterations',
      vus: 1,
      iterations: 30,
      maxDuration: '5m',
      startTime: '0s',
      exec: 'gulfTest',
    },
    ria_comparison: {
      executor: 'per-vu-iterations',
      vus: 1,
      iterations: 30,
      maxDuration: '10m',
      startTime: '5m',
      exec: 'riaTest',
    },
  },
  thresholds,
};

const REPORT_FOLDER = 'spuk-comparison';
const REPORT_PREFIX = 'ria-vs-gulf-comparison';

export function gulfTest() {
  const payload = JSON.stringify({
    count: 10,
    orderType: 'bank-transfer',
    partnerCode: 'gulf',
  });

  const res = http.post(
    `${getBaseUrl()}/rubbish/generate-inbound-orders`,
    payload,
    { headers: getHeaders(), tags: { partner: 'gulf', batch_size: '10' } }
  );

  gulfLatency.add(res.timings.duration);

  check(res, {
    'Gulf 201': (r) => r.status === 201,
  });
}

export function riaTest() {
  const payload = JSON.stringify({ count: 10 });

  const res = http.post(
    `${getBaseUrl()}/rubbish/generate-ria-outbound-orders`,
    payload,
    { headers: getHeaders(), tags: { partner: 'ria', batch_size: '10' } }
  );

  riaLatency.add(res.timings.duration);

  check(res, {
    'RIA 201': (r) => r.status === 201,
  });
}

export const handleSummary = buildSummaryReport(REPORT_FOLDER, REPORT_PREFIX);
