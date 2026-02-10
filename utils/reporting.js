import { htmlReport } from "https://raw.githubusercontent.com/benc-uk/k6-reporter/main/dist/bundle.js";

// Default parent directory under which all reports will be placed.
// This code runs inside k6's JS runtime and cannot create filesystem
// directories itself, so callers should ensure the folder exists before
// running k6 (we provide a Node helper `utils/ensure-report-dir.js`).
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

  // Always place reports under the `reports` parent directory unless a
  // different parent is supplied by callers via `handleSummaryFactory`.
  return folder ? `${folder}/${fileName}` : fileName;
}

export function buildSummaryReport(reportFolder, reportPrefix, parentDir = 'reports') {
  const fullFolder = reportFolder ? `${parentDir}/${reportFolder}` : parentDir;

  return function handleSummary(data) {
    const reportPath = generateReportPath(fullFolder, reportPrefix);

    console.log(`HTML report generated: ${reportPath}`);

    return {
      [reportPath]: htmlReport(data),
    };
  };
}
