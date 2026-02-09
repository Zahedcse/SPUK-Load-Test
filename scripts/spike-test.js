import http from 'k6/http';
import { check } from 'k6';
import { getHeaders } from '../config/headers.js';
import { thresholds } from '../config/thresholds.js';
import { getBaseUrl } from '../utils/environment.js';

export const options = {
  scenarios: {
    spike_test: {
      executor: 'per-vu-iterations',
      vus: 50,
      iterations: 30, // 50 × 30 × count(10) = 15,000 orders
      maxDuration: '7m',
    },
  },
  thresholds,
};

export default function () {
  const endpoint =
    Math.random() < 0.5
      ? '/rubbish/generate-ria-outbound-orders'
      : '/rubbish/generate-inbound-orders';

  const payload =
    endpoint.includes('ria')
      ? { count: 10 }
      : {
          count: 10,
          orderType: 'bank-transfer',
          partnerCode: 'gulf',
        };

  const res = http.post(
    `${getBaseUrl()}${endpoint}`,
    JSON.stringify(payload),
    { headers: getHeaders() }
  );

  check(res, {
    'Spike request accepted': (r) => r.status === 201,
  });
}
