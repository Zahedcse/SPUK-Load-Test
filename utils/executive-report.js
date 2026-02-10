/**
 * Tulip Tech – Executive Performance Test Report Generator
 *
 * Produces a client-submission-ready HTML report from k6 handleSummary data.
 * Features:
 *   - Inline SVG company logo (no external assets)
 *   - Branded cover header with document metadata
 *   - Numbered sections following global QA reporting conventions
 *   - Overall verdict with colour-coded banner
 *   - KPI dashboard cards
 *   - SLA / threshold compliance matrix
 *   - Functional check results breakdown
 *   - Custom business metrics
 *   - HTTP timing waterfall table
 *   - Data transfer & iteration stats
 *   - Print-optimised / PDF-export-ready CSS
 */

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function formatDuration(ms) {
  if (ms === undefined || ms === null) return 'N/A';
  if (ms < 1) return (ms * 1000).toFixed(0) + '\u00B5s';
  if (ms < 1000) return ms.toFixed(2) + 'ms';
  return (ms / 1000).toFixed(2) + 's';
}

function formatRate(rate) {
  if (rate === undefined || rate === null) return 'N/A';
  return (rate * 100).toFixed(2) + '%';
}

function formatNumber(n) {
  if (n === undefined || n === null) return 'N/A';
  var str = String(Math.round(Number(n)));
  return str.replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatBytes(bytes) {
  if (bytes === undefined || bytes === null) return 'N/A';
  if (bytes < 1024) return bytes + ' B';
  if (bytes < 1048576) return (bytes / 1024).toFixed(2) + ' KB';
  return (bytes / 1048576).toFixed(2) + ' MB';
}

function getTimestampReadable() {
  var d = new Date();
  var months = [
    'January','February','March','April','May','June',
    'July','August','September','October','November','December',
  ];
  var DD = String(d.getDate()).padStart(2, '0');
  var MMM = months[d.getMonth()];
  var YYYY = d.getFullYear();
  var HH = String(d.getHours()).padStart(2, '0');
  var mm = String(d.getMinutes()).padStart(2, '0');
  var ss = String(d.getSeconds()).padStart(2, '0');
  return DD + ' ' + MMM + ' ' + YYYY + ', ' + HH + ':' + mm + ':' + ss;
}

function getDateOnly() {
  var d = new Date();
  var months = [
    'January','February','March','April','May','June',
    'July','August','September','October','November','December',
  ];
  return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
}

function getOverallVerdict(thresholdFailures, checkFailRate) {
  if (thresholdFailures > 0) return { label: 'FAIL', cls: 'verdict-fail', icon: '\u2716', summary: 'One or more performance thresholds were breached.' };
  if (checkFailRate > 5)     return { label: 'AT RISK', cls: 'verdict-warn', icon: '\u26A0', summary: 'Thresholds met but functional check failure rate exceeds acceptable limits.' };
  return { label: 'PASS', cls: 'verdict-pass', icon: '\u2714', summary: 'All performance thresholds and functional checks passed successfully.' };
}

// ---------------------------------------------------------------------------
// Tulip Tech logo – inline SVG (no external dependencies)
// ---------------------------------------------------------------------------

// Layout: TULIP [star-logo] TECH — two overlapping triangles (hexagram)
// Teal upward triangle behind, dark navy downward triangle in front.
var TULIP_LOGO_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 0 290 44" width="255" height="38">'
  + '<text x="0" y="30" font-family="Segoe UI,system-ui,sans-serif" font-size="22" font-weight="300" letter-spacing="6" fill="#1a2332">TULIP</text>'
  + '<g transform="translate(113,0)">'
  + '<polygon points="18,0 0,32 36,32" fill="#14b8a6"/>'
  + '<polygon points="18,44 36,12 0,12" fill="#0f172a"/>'
  + '</g>'
  + '<text x="160" y="30" font-family="Segoe UI,system-ui,sans-serif" font-size="22" font-weight="300" letter-spacing="6" fill="#1a2332">TECH</text>'
  + '</svg>';

var TULIP_LOGO_WHITE = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="-1 0 290 44" width="255" height="38">'
  + '<text x="0" y="30" font-family="Segoe UI,system-ui,sans-serif" font-size="22" font-weight="300" letter-spacing="6" fill="#ffffff">TULIP</text>'
  + '<g transform="translate(113,0)">'
  + '<polygon points="18,0 0,32 36,32" fill="#14b8a6"/>'
  + '<polygon points="18,44 36,12 0,12" fill="#e2e8f0"/>'
  + '</g>'
  + '<text x="160" y="30" font-family="Segoe UI,system-ui,sans-serif" font-size="22" font-weight="300" letter-spacing="6" fill="rgba(255,255,255,0.85)">TECH</text>'
  + '</svg>';

// ---------------------------------------------------------------------------
// Section builders
// ---------------------------------------------------------------------------

function buildThresholdRows(metrics) {
  var rows = '';
  var failures = 0;
  var passes = 0;

  for (var entries = Object.entries(metrics), i = 0; i < entries.length; i++) {
    var name = entries[i][0];
    var metric = entries[i][1];
    if (!metric.thresholds) continue;
    var thEntries = Object.entries(metric.thresholds);
    for (var j = 0; j < thEntries.length; j++) {
      var expression = thEntries[j][0];
      var result = thEntries[j][1];
      var passed = result.ok;
      if (passed) passes++; else failures++;
      rows += '<tr>'
        + '<td>' + name + '</td>'
        + '<td><code>' + expression + '</code></td>'
        + '<td class="' + (passed ? 'badge-pass' : 'badge-fail') + '">' + (passed ? 'PASS' : 'FAIL') + '</td>'
        + '</tr>';
    }
  }
  return { rows: rows, failures: failures, passes: passes, total: failures + passes };
}

function buildCheckRows(rootGroup) {
  var rows = '';
  var totalPasses = 0;
  var totalFailures = 0;
  var idx = 0;

  function walkGroup(group) {
    if (group.checks) {
      for (var i = 0; i < group.checks.length; i++) {
        var c = group.checks[i];
        var total = c.passes + c.fails;
        var rate = total > 0 ? ((c.passes / total) * 100).toFixed(1) : '0.0';
        totalPasses += c.passes;
        totalFailures += c.fails;
        var passed = c.fails === 0;
        idx++;
        rows += '<tr>'
          + '<td>' + idx + '</td>'
          + '<td>' + c.name + '</td>'
          + '<td class="num">' + formatNumber(c.passes) + '</td>'
          + '<td class="num">' + formatNumber(c.fails) + '</td>'
          + '<td class="num">' + rate + '%</td>'
          + '<td class="' + (passed ? 'badge-pass' : 'badge-fail') + '">' + (passed ? 'PASS' : 'FAIL') + '</td>'
          + '</tr>';
      }
    }
    if (group.groups) {
      for (var g = 0; g < group.groups.length; g++) walkGroup(group.groups[g]);
    }
  }

  walkGroup(rootGroup);
  return { rows: rows, totalPasses: totalPasses, totalFailures: totalFailures };
}

function buildHttpMetricsRows(metrics) {
  var httpKeys = [
    ['http_req_duration', 'Total Duration'],
    ['http_req_waiting', 'Server Wait (TTFB)'],
    ['http_req_connecting', 'TCP Connect'],
    ['http_req_tls_handshaking', 'TLS Handshake'],
    ['http_req_sending', 'Request Sending'],
    ['http_req_receiving', 'Response Receiving'],
    ['http_req_blocked', 'Blocked (DNS + Queue)'],
  ];

  var rows = '';
  for (var i = 0; i < httpKeys.length; i++) {
    var key = httpKeys[i][0];
    var label = httpKeys[i][1];
    var m = metrics[key];
    if (!m || !m.values) continue;
    var v = m.values;
    var isMain = key === 'http_req_duration';
    rows += '<tr' + (isMain ? ' class="row-highlight"' : '') + '>'
      + '<td>' + label + '</td>'
      + '<td class="num">' + formatDuration(v.avg) + '</td>'
      + '<td class="num">' + formatDuration(v.min) + '</td>'
      + '<td class="num">' + formatDuration(v.med) + '</td>'
      + '<td class="num">' + formatDuration(v.max) + '</td>'
      + '<td class="num">' + formatDuration(v['p(90)']) + '</td>'
      + '<td class="num">' + formatDuration(v['p(95)']) + '</td>'
      + '<td class="num">' + formatDuration(v['p(99)']) + '</td>'
      + '</tr>';
  }
  return rows;
}

function buildCustomMetricRows(metrics) {
  var builtinPrefixes = ['http_req', 'http_reqs', 'iteration', 'vus', 'data_', 'grpc_', 'ws_', 'checks'];
  var rows = '';

  var entries = Object.entries(metrics);
  for (var i = 0; i < entries.length; i++) {
    var name = entries[i][0];
    var metric = entries[i][1];
    var skip = false;
    for (var p = 0; p < builtinPrefixes.length; p++) {
      if (name === builtinPrefixes[p] || name.indexOf(builtinPrefixes[p]) === 0) { skip = true; break; }
    }
    if (skip) continue;
    var v = metric.values;
    if (v.count !== undefined) {
      rows += '<tr><td>' + name.replace(/_/g, ' ') + '</td><td>Counter</td><td class="num">' + formatNumber(v.count) + '</td><td class="num">' + (v.rate ? v.rate.toFixed(2) : '0') + '/s</td></tr>';
    } else if (v.avg !== undefined) {
      rows += '<tr><td>' + name.replace(/_/g, ' ') + '</td><td>Trend</td><td class="num">avg ' + formatDuration(v.avg) + '</td><td class="num">p95 ' + formatDuration(v['p(95)']) + '</td></tr>';
    } else if (v.value !== undefined) {
      rows += '<tr><td>' + name.replace(/_/g, ' ') + '</td><td>Gauge</td><td class="num" colspan="2">' + formatNumber(v.value) + '</td></tr>';
    }
  }
  return rows;
}

// ---------------------------------------------------------------------------
// Main generator
// ---------------------------------------------------------------------------

export function generateExecutiveReport(data, reportTitle) {
  var metrics = data.metrics;
  var rootGroup = data.root_group;

  // --- KPIs ---
  var reqDuration = metrics.http_req_duration ? metrics.http_req_duration.values : {};
  var httpReqs = metrics.http_reqs ? metrics.http_reqs.values : {};
  var failRate = metrics.http_req_failed ? metrics.http_req_failed.values.rate : 0;
  var iterations = metrics.iterations ? metrics.iterations.values.count : 0;
  var iterDuration = metrics.iteration_duration ? metrics.iteration_duration.values : {};
  var vus = metrics.vus_max ? metrics.vus_max.values.value : 0;
  var dataRecv = metrics.data_received ? metrics.data_received.values.count : 0;
  var dataSent = metrics.data_sent ? metrics.data_sent.values.count : 0;

  // --- Thresholds ---
  var th = buildThresholdRows(metrics);

  // --- Checks ---
  var ch = buildCheckRows(rootGroup);
  var totalChecks = ch.totalPasses + ch.totalFailures;
  var checkPassRate = totalChecks > 0 ? ((ch.totalPasses / totalChecks) * 100).toFixed(1) : '100.0';
  var checkFailRate = totalChecks > 0 ? (ch.totalFailures / totalChecks) * 100 : 0;

  // --- Verdict ---
  var verdict = getOverallVerdict(th.failures, checkFailRate);

  // --- Custom metrics ---
  var customMetricRows = buildCustomMetricRows(metrics);

  // --- HTTP detail rows ---
  var httpRows = buildHttpMetricsRows(metrics);

  var title = reportTitle || 'Performance Test Report';
  var timestamp = getTimestampReadable();
  var dateOnly = getDateOnly();
  var docId = 'SPUK-PERF-' + new Date().getFullYear() + '-' + String(new Date().getMonth() + 1).padStart(2, '0') + String(new Date().getDate()).padStart(2, '0');

  return '<!DOCTYPE html>'
+ '\n<html lang="en">'
+ '\n<head>'
+ '\n<meta charset="UTF-8">'
+ '\n<meta name="viewport" content="width=device-width, initial-scale=1.0">'
+ '\n<title>' + title + ' | Tulip Tech</title>'
+ '\n<style>'
+ '\n:root {'
+ '\n  --brand: #0d9488;'
+ '\n  --brand-dark: #0f766e;'
+ '\n  --brand-light: #ccfbf1;'
+ '\n  --primary: #0f172a;'
+ '\n  --accent: #0d9488;'
+ '\n  --success: #059669;'
+ '\n  --danger: #dc2626;'
+ '\n  --warning: #d97706;'
+ '\n  --bg: #f8fafc;'
+ '\n  --card: #ffffff;'
+ '\n  --border: #e2e8f0;'
+ '\n  --text: #1e293b;'
+ '\n  --text-muted: #64748b;'
+ '\n  --radius: 8px;'
+ '\n}'
+ '\n'
+ '\n* { margin: 0; padding: 0; box-sizing: border-box; }'
+ '\n'
+ '\nbody {'
+ '\n  font-family: "Segoe UI", system-ui, -apple-system, sans-serif;'
+ '\n  background: var(--bg);'
+ '\n  color: var(--text);'
+ '\n  line-height: 1.65;'
+ '\n  font-size: 14px;'
+ '\n}'
+ '\n'
+ '\n/* ---- Cover Header ---- */'
+ '\n.cover {'
+ '\n  background: linear-gradient(135deg, #0f172a 0%, #1e293b 50%, #0f766e 100%);'
+ '\n  color: #fff;'
+ '\n  padding: 48px 56px 40px;'
+ '\n  position: relative;'
+ '\n  overflow: hidden;'
+ '\n}'
+ '\n.cover::after {'
+ '\n  content: "";'
+ '\n  position: absolute;'
+ '\n  top: -60%; right: -20%;'
+ '\n  width: 500px; height: 500px;'
+ '\n  background: radial-gradient(circle, rgba(13,148,136,0.15) 0%, transparent 70%);'
+ '\n  border-radius: 50%;'
+ '\n}'
+ '\n.cover-top { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 32px; position: relative; z-index: 1; }'
+ '\n.cover-title { font-size: 28px; font-weight: 700; margin-bottom: 6px; letter-spacing: -0.3px; }'
+ '\n.cover-subtitle { font-size: 14px; opacity: 0.7; font-weight: 400; }'
+ '\n.cover-meta { display: grid; grid-template-columns: repeat(4, auto); gap: 32px; position: relative; z-index: 1; }'
+ '\n.cover-meta-item { }'
+ '\n.cover-meta-label { font-size: 10px; text-transform: uppercase; letter-spacing: 1.2px; opacity: 0.5; margin-bottom: 2px; }'
+ '\n.cover-meta-value { font-size: 13px; font-weight: 500; }'
+ '\n.cover-divider { height: 1px; background: rgba(255,255,255,0.12); margin: 24px 0; position: relative; z-index: 1; }'
+ '\n'
+ '\n/* ---- Container ---- */'
+ '\n.container { max-width: 1140px; margin: 0 auto; padding: 36px 28px 24px; }'
+ '\n'
+ '\n/* ---- Verdict ---- */'
+ '\n.verdict-banner {'
+ '\n  display: flex; align-items: center; justify-content: center; gap: 12px;'
+ '\n  padding: 20px 32px; border-radius: var(--radius); margin-bottom: 28px;'
+ '\n  font-size: 18px; font-weight: 700; letter-spacing: 0.8px;'
+ '\n}'
+ '\n.verdict-icon { font-size: 24px; }'
+ '\n.verdict-pass { background: #ecfdf5; color: var(--success); border: 2px solid #a7f3d0; }'
+ '\n.verdict-fail { background: #fef2f2; color: var(--danger); border: 2px solid #fecaca; }'
+ '\n.verdict-warn { background: #fffbeb; color: var(--warning); border: 2px solid #fde68a; }'
+ '\n.verdict-desc { font-size: 13px; font-weight: 400; opacity: 0.8; margin-top: 2px; }'
+ '\n'
+ '\n/* ---- Section ---- */'
+ '\n.section { background: var(--card); border: 1px solid var(--border); border-radius: var(--radius); margin-bottom: 24px; overflow: hidden; }'
+ '\n.section-header {'
+ '\n  display: flex; align-items: center; gap: 10px;'
+ '\n  padding: 14px 24px; background: #f8fafc; border-bottom: 1px solid var(--border);'
+ '\n}'
+ '\n.section-num {'
+ '\n  display: inline-flex; align-items: center; justify-content: center;'
+ '\n  width: 26px; height: 26px; border-radius: 50%; font-size: 12px; font-weight: 700;'
+ '\n  background: var(--brand); color: #fff;'
+ '\n}'
+ '\n.section-title { font-size: 15px; font-weight: 600; }'
+ '\n.section-body { padding: 20px 24px; }'
+ '\n'
+ '\n/* ---- KPI Grid ---- */'
+ '\n.kpi-grid { display: grid; grid-template-columns: repeat(3, 1fr); gap: 16px; margin-bottom: 28px; }'
+ '\n.kpi-card {'
+ '\n  background: var(--card); border: 1px solid var(--border); border-radius: var(--radius);'
+ '\n  padding: 20px 16px; text-align: center; position: relative; overflow: hidden;'
+ '\n}'
+ '\n.kpi-card::before {'
+ '\n  content: ""; position: absolute; top: 0; left: 0; right: 0; height: 3px;'
+ '\n  background: linear-gradient(90deg, var(--brand), var(--brand-dark));'
+ '\n}'
+ '\n.kpi-value { font-size: 26px; font-weight: 700; color: var(--primary); margin-bottom: 2px; }'
+ '\n.kpi-label { font-size: 11px; text-transform: uppercase; letter-spacing: 0.8px; color: var(--text-muted); }'
+ '\n'
+ '\n/* ---- Summary Grid ---- */'
+ '\n.summary-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }'
+ '\n.summary-item { display: flex; justify-content: space-between; padding: 10px 0; border-bottom: 1px solid var(--border); }'
+ '\n.summary-item:last-child { border-bottom: none; }'
+ '\n.summary-label { color: var(--text-muted); font-size: 13px; }'
+ '\n.summary-value { font-weight: 600; font-size: 13px; }'
+ '\n'
+ '\n/* ---- Tables ---- */'
+ '\ntable { width: 100%; border-collapse: collapse; font-size: 13px; }'
+ '\nth, td { padding: 10px 16px; text-align: left; }'
+ '\nth {'
+ '\n  background: #f8fafc; font-weight: 600; font-size: 11px;'
+ '\n  text-transform: uppercase; letter-spacing: 0.6px; color: var(--text-muted);'
+ '\n  border-bottom: 2px solid var(--border);'
+ '\n}'
+ '\ntd { border-bottom: 1px solid #f1f5f9; }'
+ '\ntr:last-child td { border-bottom: none; }'
+ '\ntr:hover td { background: #fafbfc; }'
+ '\n.num { text-align: right; font-variant-numeric: tabular-nums; }'
+ '\ncode { background: #f1f5f9; padding: 2px 8px; border-radius: 4px; font-size: 12px; color: var(--brand-dark); }'
+ '\n.row-highlight td { background: #f0fdfa; font-weight: 600; }'
+ '\n'
+ '\n/* ---- Badges ---- */'
+ '\n.badge-pass, .badge-fail {'
+ '\n  display: inline-block; padding: 2px 12px; border-radius: 20px;'
+ '\n  font-size: 11px; font-weight: 700; letter-spacing: 0.5px; text-align: center;'
+ '\n}'
+ '\n.badge-pass { background: #ecfdf5; color: var(--success); }'
+ '\n.badge-fail { background: #fef2f2; color: var(--danger); }'
+ '\n'
+ '\n/* ---- Footer ---- */'
+ '\n.footer {'
+ '\n  border-top: 1px solid var(--border); margin-top: 8px;'
+ '\n  padding: 28px 32px; display: flex; justify-content: space-between; align-items: center;'
+ '\n}'
+ '\n.footer-left { display: flex; align-items: center; gap: 16px; }'
+ '\n.footer-text { font-size: 11px; color: var(--text-muted); line-height: 1.5; }'
+ '\n.footer-right { font-size: 11px; color: var(--text-muted); text-align: right; }'
+ '\n.footer-divider { width: 1px; height: 32px; background: var(--border); }'
+ '\n'
+ '\n/* ---- Confidential Watermark ---- */'
+ '\n.watermark {'
+ '\n  position: fixed; top: 50%; left: 50%; transform: translate(-50%,-50%) rotate(-35deg);'
+ '\n  font-size: 100px; font-weight: 800; color: rgba(0,0,0,0.015);'
+ '\n  letter-spacing: 20px; pointer-events: none; z-index: 0; white-space: nowrap;'
+ '\n}'
+ '\n'
+ '\n/* ---- Print ---- */'
+ '\n@media print {'
+ '\n  body { background: #fff; font-size: 12px; }'
+ '\n  .cover { padding: 32px 40px 28px; }'
+ '\n  .container { max-width: 100%; padding: 20px; }'
+ '\n  .section, .kpi-card { break-inside: avoid; }'
+ '\n  .watermark { display: none; }'
+ '\n  .kpi-grid { grid-template-columns: repeat(3, 1fr); }'
+ '\n}'
+ '\n</style>'
+ '\n</head>'
+ '\n<body>'
+ '\n'
+ '\n<div class="watermark">CONFIDENTIAL</div>'
+ '\n'
+ '\n<!-- ============ COVER HEADER ============ -->'
+ '\n<div class="cover">'
+ '\n  <div class="cover-top">'
+ '\n    <div>'
+ '\n      <div style="margin-bottom:16px;">' + TULIP_LOGO_WHITE + '</div>'
+ '\n      <div class="cover-title">' + title + '</div>'
+ '\n      <div class="cover-subtitle">Load &amp; Performance Test &mdash; Executive Report</div>'
+ '\n    </div>'
+ '\n    <div style="text-align:right;">'
+ '\n      <div style="font-size:11px;opacity:0.5;text-transform:uppercase;letter-spacing:1px;">Document ID</div>'
+ '\n      <div style="font-size:14px;font-weight:600;margin-top:2px;">' + docId + '</div>'
+ '\n    </div>'
+ '\n  </div>'
+ '\n  <div class="cover-divider"></div>'
+ '\n  <div class="cover-meta">'
+ '\n    <div class="cover-meta-item"><div class="cover-meta-label">Report Date</div><div class="cover-meta-value">' + dateOnly + '</div></div>'
+ '\n    <div class="cover-meta-item"><div class="cover-meta-label">Classification</div><div class="cover-meta-value">Confidential</div></div>'
+ '\n    <div class="cover-meta-item"><div class="cover-meta-label">Test Tool</div><div class="cover-meta-value">Grafana k6</div></div>'
+ '\n    <div class="cover-meta-item"><div class="cover-meta-label">Prepared By</div><div class="cover-meta-value">Quality Assurance Team</div></div>'
+ '\n  </div>'
+ '\n</div>'
+ '\n'
+ '\n<div class="container">'
+ '\n'
+ '\n<!-- ============ VERDICT ============ -->'
+ '\n<div class="verdict-banner ' + verdict.cls + '">'
+ '\n  <span class="verdict-icon">' + verdict.icon + '</span>'
+ '\n  <div>'
+ '\n    <div>OVERALL VERDICT: ' + verdict.label + '</div>'
+ '\n    <div class="verdict-desc">' + verdict.summary + '</div>'
+ '\n  </div>'
+ '\n</div>'
+ '\n'
+ '\n<!-- ============ 1. EXECUTIVE SUMMARY ============ -->'
+ '\n<div class="section">'
+ '\n  <div class="section-header"><span class="section-num">1</span><span class="section-title">Executive Summary</span></div>'
+ '\n  <div class="section-body">'
+ '\n    <div class="summary-grid">'
+ '\n      <div>'
+ '\n        <div class="summary-item"><span class="summary-label">Total Requests</span><span class="summary-value">' + formatNumber(httpReqs.count) + '</span></div>'
+ '\n        <div class="summary-item"><span class="summary-label">Throughput</span><span class="summary-value">' + (httpReqs.rate ? httpReqs.rate.toFixed(2) : 'N/A') + ' req/s</span></div>'
+ '\n        <div class="summary-item"><span class="summary-label">Virtual Users (Peak)</span><span class="summary-value">' + formatNumber(vus) + '</span></div>'
+ '\n        <div class="summary-item"><span class="summary-label">Iterations Completed</span><span class="summary-value">' + formatNumber(iterations) + '</span></div>'
+ '\n      </div>'
+ '\n      <div>'
+ '\n        <div class="summary-item"><span class="summary-label">Avg Response Time</span><span class="summary-value">' + formatDuration(reqDuration.avg) + '</span></div>'
+ '\n        <div class="summary-item"><span class="summary-label">Error Rate</span><span class="summary-value' + (failRate > 0.02 ? ' style="color:var(--danger)"' : '') + '">' + formatRate(failRate) + '</span></div>'
+ '\n        <div class="summary-item"><span class="summary-label">Thresholds</span><span class="summary-value">' + (th.failures === 0 ? '<span style="color:var(--success)">' + th.total + '/' + th.total + ' Passed</span>' : '<span style="color:var(--danger)">' + th.failures + ' of ' + th.total + ' Failed</span>') + '</span></div>'
+ '\n        <div class="summary-item"><span class="summary-label">Checks Pass Rate</span><span class="summary-value">' + checkPassRate + '%</span></div>'
+ '\n      </div>'
+ '\n    </div>'
+ '\n  </div>'
+ '\n</div>'
+ '\n'
+ '\n<!-- ============ 2. KEY PERFORMANCE INDICATORS ============ -->'
+ '\n<div style="margin-bottom:8px;"><div class="section-header" style="background:transparent;border:none;padding:0 0 8px;"><span class="section-num">2</span><span class="section-title">Key Performance Indicators</span></div></div>'
+ '\n<div class="kpi-grid">'
+ '\n  <div class="kpi-card"><div class="kpi-value">' + formatDuration(reqDuration.avg) + '</div><div class="kpi-label">Avg Response Time</div></div>'
+ '\n  <div class="kpi-card"><div class="kpi-value">' + formatDuration(reqDuration['p(95)']) + '</div><div class="kpi-label">P95 Latency</div></div>'
+ '\n  <div class="kpi-card"><div class="kpi-value">' + formatDuration(reqDuration['p(99)']) + '</div><div class="kpi-label">P99 Latency</div></div>'
+ '\n  <div class="kpi-card"><div class="kpi-value">' + formatRate(failRate) + '</div><div class="kpi-label">Error Rate</div></div>'
+ '\n  <div class="kpi-card"><div class="kpi-value">' + formatNumber(httpReqs.count) + '</div><div class="kpi-label">Total Requests</div></div>'
+ '\n  <div class="kpi-card"><div class="kpi-value">' + (httpReqs.rate ? httpReqs.rate.toFixed(1) : 'N/A') + '</div><div class="kpi-label">Throughput (req/s)</div></div>'
+ '\n</div>'
+ '\n'
+ '\n<!-- ============ 3. SLA / THRESHOLD COMPLIANCE ============ -->'
+ (th.rows ? '\n<div class="section">'
+ '\n  <div class="section-header"><span class="section-num">3</span><span class="section-title">SLA / Threshold Compliance</span></div>'
+ '\n  <table>'
+ '\n    <thead><tr><th>Metric</th><th>Condition</th><th>Result</th></tr></thead>'
+ '\n    <tbody>' + th.rows + '</tbody>'
+ '\n  </table>'
+ '\n</div>' : '')
+ '\n'
+ '\n<!-- ============ 4. FUNCTIONAL CHECK RESULTS ============ -->'
+ (ch.rows ? '\n<div class="section">'
+ '\n  <div class="section-header"><span class="section-num">4</span><span class="section-title">Functional Check Results</span></div>'
+ '\n  <table>'
+ '\n    <thead><tr><th>#</th><th>Check Name</th><th class="num">Passes</th><th class="num">Failures</th><th class="num">Pass Rate</th><th>Status</th></tr></thead>'
+ '\n    <tbody>' + ch.rows + '</tbody>'
+ '\n  </table>'
+ '\n</div>' : '')
+ '\n'
+ '\n<!-- ============ 5. CUSTOM BUSINESS METRICS ============ -->'
+ (customMetricRows ? '\n<div class="section">'
+ '\n  <div class="section-header"><span class="section-num">5</span><span class="section-title">Custom Business Metrics</span></div>'
+ '\n  <table>'
+ '\n    <thead><tr><th>Metric</th><th>Type</th><th class="num">Value</th><th class="num">Rate</th></tr></thead>'
+ '\n    <tbody>' + customMetricRows + '</tbody>'
+ '\n  </table>'
+ '\n</div>' : '')
+ '\n'
+ '\n<!-- ============ 6. HTTP RESPONSE TIME BREAKDOWN ============ -->'
+ (httpRows ? '\n<div class="section">'
+ '\n  <div class="section-header"><span class="section-num">6</span><span class="section-title">HTTP Response Time Breakdown</span></div>'
+ '\n  <table>'
+ '\n    <thead><tr><th>Phase</th><th class="num">Avg</th><th class="num">Min</th><th class="num">Med</th><th class="num">Max</th><th class="num">P90</th><th class="num">P95</th><th class="num">P99</th></tr></thead>'
+ '\n    <tbody>' + httpRows + '</tbody>'
+ '\n  </table>'
+ '\n</div>' : '')
+ '\n'
+ '\n<!-- ============ 7. DATA TRANSFER & EXECUTION ============ -->'
+ '\n<div class="section">'
+ '\n  <div class="section-header"><span class="section-num">7</span><span class="section-title">Data Transfer &amp; Execution</span></div>'
+ '\n  <div class="section-body">'
+ '\n    <div class="summary-grid">'
+ '\n      <div>'
+ '\n        <div class="summary-item"><span class="summary-label">Data Received</span><span class="summary-value">' + formatBytes(dataRecv) + '</span></div>'
+ '\n        <div class="summary-item"><span class="summary-label">Data Sent</span><span class="summary-value">' + formatBytes(dataSent) + '</span></div>'
+ '\n      </div>'
+ '\n      <div>'
+ '\n        <div class="summary-item"><span class="summary-label">Avg Iteration Duration</span><span class="summary-value">' + formatDuration(iterDuration.avg) + '</span></div>'
+ '\n        <div class="summary-item"><span class="summary-label">Max Iteration Duration</span><span class="summary-value">' + formatDuration(iterDuration.max) + '</span></div>'
+ '\n      </div>'
+ '\n    </div>'
+ '\n  </div>'
+ '\n</div>'
+ '\n'
+ '\n</div><!-- /container -->'
+ '\n'
+ '\n<!-- ============ FOOTER ============ -->'
+ '\n<div class="footer">'
+ '\n  <div class="footer-left">'
+ '\n    ' + TULIP_LOGO_SVG
+ '\n    <div class="footer-divider"></div>'
+ '\n    <div class="footer-text">'
+ '\n      This document is auto-generated by the SPUK Performance Test Suite.<br>'
+ '\n      Distribution is restricted to authorised recipients only.'
+ '\n    </div>'
+ '\n  </div>'
+ '\n  <div class="footer-right">'
+ '\n    ' + docId + '<br>'
+ '\n    ' + timestamp
+ '\n  </div>'
+ '\n</div>'
+ '\n'
+ '\n</body>'
+ '\n</html>';
}
