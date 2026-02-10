export const thresholds = {
  http_req_duration: ['p(95)<5000', 'p(99)<10000'],
  http_req_failed: [{ threshold: 'rate<0.01', abortOnFail: false }],
  iteration_duration: ['p(95)<15000'],
  orders_requested: ['count>0'],
  orders_processed: ['count>0'],
};
