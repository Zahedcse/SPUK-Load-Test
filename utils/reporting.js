import { generateExecutiveReport } from './executive-report.js';

function getTimestamp() {
  const now = new Date();

  const YYYY = now.getFullYear();
  const MM = String(now.getMonth() + 1).padStart(2, "0");
  const DD = String(now.getDate()).padStart(2, "0");

  const HH = String(now.getHours()).padStart(2, "0");
  const mm = String(now.getMinutes()).padStart(2, "0");
  const ss = String(now.getSeconds()).padStart(2, "0");

  return `${YYYY}-${MM}-${DD}_${HH}-${mm}-${ss}`;
}

export function generateReportPath(folder, prefix) {
  const timestamp = getTimestamp();

  const fileName = prefix ? `${prefix}-${timestamp}.html` : `${timestamp}.html`;

  return folder ? `${folder}/${fileName}` : fileName;
}

export function buildSummaryReport(reportFolder, reportPrefix, parentDir = 'reports') {
  const fullFolder = reportFolder ? `${parentDir}/${reportFolder}` : parentDir;

  return function handleSummary(data) {
    const reportPath = generateReportPath(fullFolder, reportPrefix);
    const title = reportPrefix
      ? reportPrefix.replace(/-/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
      : 'Performance Test Report';

    console.log(`Executive report generated: ${reportPath}`);

    return {
      stdout: JSON.stringify({ status: 'complete', report: reportPath }) + '\n',
      [reportPath]: generateExecutiveReport(data, title),
    };
  };
}
