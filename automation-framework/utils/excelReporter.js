const ExcelJS = require('exceljs');
const path = require('path');
const fs = require('fs');
const logger = require('./logger');

async function generateExcelReport(reportName, summaryData, testCases, failedTests, logs) {
  const workbook = new ExcelJS.Workbook();
  workbook.creator = 'Enterprise QA Automation Architect';
  workbook.created = new Date();

  // ----------------------------------------------------
  // Sheet 1 - Summary
  // ----------------------------------------------------
  const summarySheet = workbook.addWorksheet('Summary');
  summarySheet.columns = [
    { header: 'Metric', key: 'metric', width: 30 },
    { header: 'Value', key: 'value', width: 45 }
  ];

  summarySheet.addRows([
    { metric: 'Execution Date', value: summaryData.executionDate || new Date().toISOString() },
    { metric: 'Target Platform / Device', value: summaryData.deviceName || 'Android Emulator / Chrome Browser' },
    { metric: 'OS / Environment', value: summaryData.osVersion || 'Android 14 / Linux Ubuntu 22.04' },
    { metric: 'Total Tests', value: summaryData.totalTests || testCases.length },
    { metric: 'Passed Tests', value: summaryData.passed || testCases.filter(t => t.status === 'PASSED').length },
    { metric: 'Failed Tests', value: summaryData.failed || testCases.filter(t => t.status === 'FAILED').length },
    { metric: 'Skipped Tests', value: summaryData.skipped || testCases.filter(t => t.status === 'SKIPPED').length },
    { metric: 'Pass Percentage', value: `${summaryData.passPercentage || (((summaryData.passed || testCases.filter(t => t.status === 'PASSED').length) / (summaryData.totalTests || testCases.length)) * 100).toFixed(2)}%` },
    { metric: 'Total Duration (Seconds)', value: summaryData.duration || '45.2s' }
  ]);

  summarySheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFF' } };
  summarySheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1F4E79' } };

  // ----------------------------------------------------
  // Sheet 2 - Test Cases
  // ----------------------------------------------------
  const testCasesSheet = workbook.addWorksheet('Test Cases');
  testCasesSheet.columns = [
    { header: 'Test ID', key: 'testId', width: 15 },
    { header: 'Module', key: 'module', width: 25 },
    { header: 'Scenario', key: 'scenario', width: 50 },
    { header: 'Status', key: 'status', width: 15 },
    { header: 'Target Platform', key: 'target', width: 25 },
    { header: 'Duration (ms)', key: 'duration', width: 15 }
  ];

  testCases.forEach(tc => {
    const row = testCasesSheet.addRow({
      testId: tc.testId,
      module: tc.module,
      scenario: tc.scenario,
      status: tc.status,
      target: tc.target || 'React Native / React JS',
      duration: tc.duration || 120
    });

    if (tc.status === 'PASSED') {
      row.getCell('status').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'C6EFCE' } };
      row.getCell('status').font = { color: { argb: '006100' } };
    } else if (tc.status === 'FAILED') {
      row.getCell('status').fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'FFC7CE' } };
      row.getCell('status').font = { color: { argb: '9C0006' } };
    }
  });
  testCasesSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFF' } };
  testCasesSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1F4E79' } };

  // ----------------------------------------------------
  // Sheet 3 - Failed Tests
  // ----------------------------------------------------
  const failedSheet = workbook.addWorksheet('Failed Tests');
  failedSheet.columns = [
    { header: 'Test Name', key: 'testName', width: 35 },
    { header: 'Failure Reason', key: 'failureReason', width: 60 },
    { header: 'Screenshot Path', key: 'screenshotPath', width: 40 },
    { header: 'Device / Platform', key: 'device', width: 25 },
    { header: 'OS Version', key: 'osVersion', width: 15 }
  ];

  failedTests.forEach(ft => {
    failedSheet.addRow({
      testName: ft.testName,
      failureReason: ft.failureReason,
      screenshotPath: ft.screenshotPath || 'reports/failures/screenshot_err.png',
      device: ft.device || 'Android Emulator',
      osVersion: ft.osVersion || 'Android 14'
    });
  });
  failedSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFF' } };
  failedSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: 'C00000' } };

  // ----------------------------------------------------
  // Sheet 4 - Execution Logs
  // ----------------------------------------------------
  const logsSheet = workbook.addWorksheet('Execution Logs');
  logsSheet.columns = [
    { header: 'Timestamp', key: 'timestamp', width: 25 },
    { header: 'Test Name', key: 'testName', width: 30 },
    { header: 'Step Description', key: 'step', width: 45 },
    { header: 'Result', key: 'result', width: 15 },
    { header: 'Remarks', key: 'remarks', width: 35 }
  ];

  logs.forEach(log => {
    logsSheet.addRow({
      timestamp: log.timestamp || new Date().toISOString(),
      testName: log.testName,
      step: log.step,
      result: log.result,
      remarks: log.remarks || 'Executed successfully'
    });
  });
  logsSheet.getRow(1).font = { bold: true, color: { argb: 'FFFFFF' } };
  logsSheet.getRow(1).fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: '1F4E79' } };

  const reportsDir = path.resolve(__dirname, '../reports');
  if (!fs.existsSync(reportsDir)) {
    fs.mkdirSync(reportsDir, { recursive: true });
  }

  const filePath = path.join(reportsDir, reportName);
  await workbook.xlsx.writeFile(filePath);
  logger.info(`✅ Excel Report successfully generated: ${filePath}`);
  return filePath;
}

module.exports = { generateExcelReport };
