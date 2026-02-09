import http from 'k6/http';
import { check } from 'k6';
import { getHeaders } from '../config/headers.js';
import { thresholds } from '../config/thresholds.js';
import { getBaseUrl } from '../utils/environment.js';

export const options = {
  scenarios: {
    gulf_normal_load: {
      executor: 'per-vu-iterations',
      vus: 1,
      iterations: 1,
      maxDuration: '1s',
    },
  },
  thresholds,
};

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

  console.log(res.body);

  check(res, {
    'Gulf request accepted': (r) => r.status === 201,
  });
}
