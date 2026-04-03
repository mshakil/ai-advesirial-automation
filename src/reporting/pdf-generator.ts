import { chromium } from 'playwright';
import { ExecutionResult, AIAnalysisResult, AdversarialConfig } from '../models/types';
import * as path from 'path';
import * as fs from 'fs';
import { logger } from '../observability/logger';

export class PDFReporter {
  async generateReport(
    appName: string,
    results: ExecutionResult[],
    insights: Map<string, AIAnalysisResult>,
    adversarialConfig: AdversarialConfig,
    personaType: string
  ): Promise<string> {
    const reportDir = path.resolve(__dirname, '../../reports');
    if (!fs.existsSync(reportDir)) {
      fs.mkdirSync(reportDir, { recursive: true });
    }
    
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    const pdfPath = path.join(reportDir, `execution_report_${timestamp}.pdf`);

    const html = this.buildHtml(appName, results, insights, adversarialConfig, personaType);

    logger.info(`[Reporting] Generating PDF report via Playwright...`);
    const browser = await chromium.launch({ headless: true });
    const page = await browser.newPage();
    await page.setContent(html, { waitUntil: 'load' });
    await page.pdf({
      path: pdfPath,
      format: 'A4',
      printBackground: true,
      margin: { top: '40px', bottom: '40px', left: '40px', right: '40px' }
    });
    await browser.close();

    logger.info(`[Reporting] PDF generated successfully at ${pdfPath}`);
    return pdfPath;
  }

  private buildHtml(
    appName: string,
    results: ExecutionResult[],
    insights: Map<string, AIAnalysisResult>,
    config: AdversarialConfig,
    personaType: string
  ): string {
    const passedCount = results.filter(r => r.status === 'passed').length;
    const failedCount = results.filter(r => r.status === 'failed').length;
    const totalDuration = results.reduce((acc, curr) => acc + curr.duration_ms, 0);

    const getStatusColor = (status: string) => {
      if (status === 'passed') return '#10b981'; // green
      if (status === 'failed') return '#ef4444'; // red
      return '#f59e0b'; // warning
    };

    const getSeverityBadge = (sev: string) => {
      let color = '#6b7280';
      if (sev === 'critical') color = '#991b1b';
      if (sev === 'high') color = '#dc2626';
      if (sev === 'medium') color = '#f97316';
      if (sev === 'low') color = '#eab308';
      
      return `<span style="background: ${color}; color: white; padding: 3px 8px; border-radius: 12px; font-size: 11px; text-transform: uppercase; font-weight: bold;">${sev}</span>`;
    };

    let testCasesHtml = '';
    results.forEach((r, index) => {
      const insight = r.test_case.id ? insights.get(r.test_case.id) : null;
      let logsHtml = r.logs.map(l => `<div>• ${l}</div>`).join('');
      let errorsHtml = r.console_errors && r.console_errors.length > 0 
        ? `<div class="errors-box"><strong>Errors:</strong><br/>${r.console_errors.map(e => `<span>${e}</span><br/>`).join('')}</div>`
        : '';
      
      let insightHtml = '';
      if (insight) {
        insightHtml = `
          <div class="insight-box">
            <div style="margin-bottom: 5px;"><strong>AI Analysis</strong> ${getSeverityBadge(insight.severity)}</div>
            <div><strong>Root Cause:</strong> ${insight.root_cause}</div>
            <div style="margin-top: 4px;"><strong>Suggested Fix:</strong> ${insight.suggested_fix}</div>
          </div>
        `;
      }

      let screenshotsHtml = '';
      if (r.screenshots && r.screenshots.length > 0) {
        screenshotsHtml = `
          <div style="margin-top: 15px;">
            <strong style="font-size: 13px; color: #334155;">Simulated UI/Context State at Completion:</strong><br/>
            ${r.screenshots.map(imgDataOrUrl => `<img src="${imgDataOrUrl}" style="margin-top: 8px; max-width: 100%; border: 1px solid #cbd5e1; border-radius: 4px;" alt="screenshot"/>`).join('')}
          </div>
        `;
      }

      testCasesHtml += `
        <div class="test-card">
          <div class="test-header">
            <div>
              <span class="test-id">#${index + 1} | ${r.test_case.id || 'Unknown'}</span>
              <span class="test-type badge badge-gray">${r.test_case.type}</span>
            </div>
            <div>
              <span class="badge" style="background: ${getStatusColor(r.status)}; color: white;">${r.status.toUpperCase()}</span>
              <span class="duration">${r.duration_ms}ms</span>
            </div>
          </div>
          
          <div class="test-body">
            <table class="details-table">
              <tr>
                <td class="label">Action</td>
                <td>${r.test_case.action}</td>
              </tr>
              <tr>
                <td class="label">Pre-Condition</td>
                <td>${r.test_case.pre_condition}</td>
              </tr>
              <tr>
                <td class="label">Expected Result</td>
                <td>${r.test_case.expected_result}</td>
              </tr>
              <tr>
                <td class="label">Test Data</td>
                <td><code>${JSON.stringify(r.test_case.test_data)}</code></td>
              </tr>
            </table>

            <div class="logs-section">
              <strong>Execution Trace:</strong>
              <div class="log-trace">${logsHtml}</div>
              ${errorsHtml}
              ${insightHtml}
            </div>
            ${screenshotsHtml}
          </div>
        </div>
      `;
    });

    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <title>AI Adversarial Test Report</title>
        <style>
          @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&display=swap');
          
          body {
            font-family: 'Inter', sans-serif;
            color: #1f2937;
            background-color: #f9fafb;
            margin: 0;
            padding: 0;
          }
          .container {
            max-width: 1000px;
            margin: 0 auto;
          }
          .header {
            text-align: center;
            border-bottom: 3px solid #e5e7eb;
            padding-bottom: 20px;
            margin-bottom: 30px;
          }
          h1 {
            color: #111827;
            margin-bottom: 5px;
            font-size: 28px;
          }
          .subtitle {
            color: #6b7280;
            font-size: 14px;
          }
           .summary-card {
            background: white;
            border-radius: 8px;
            box-shadow: 0 1px 3px rgba(0,0,0,0.1);
            padding: 20px;
            margin-bottom: 30px;
            display: flex;
            justify-content: space-between;
          }
          .stat-box {
            text-align: center;
            flex: 1;
            border-right: 1px solid #e5e7eb;
          }
          .stat-box:last-child { border-right: none; }
          .stat-value {
            font-size: 24px;
            font-weight: 700;
            margin-bottom: 4px;
          }
          .stat-label {
            font-size: 12px;
            color: #6b7280;
            text-transform: uppercase;
            letter-spacing: 0.05em;
          }
          
          .config-section {
            background: #1e293b;
            color: #f8fafc;
            padding: 18px;
            border-radius: 8px;
            margin-bottom: 30px;
          }
          .config-section h3 {
            margin-top: 0;
            border-bottom: 1px solid #334155;
            padding-bottom: 10px;
            font-size: 16px;
          }
          .config-grid {
            display: grid;
            grid-template-columns: repeat(2, 1fr);
            gap: 12px;
            font-size: 13px;
          }
          .config-item span:first-child {
            color: #94a3b8;
            margin-right: 8px;
          }
          
          h2.section-title {
            font-size: 20px;
            border-bottom: 2px solid #e5e7eb;
            padding-bottom: 8px;
            margin-bottom: 20px;
          }

          .test-card {
            background: white;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            margin-bottom: 20px;
            box-shadow: 0 1px 2px rgba(0,0,0,0.05);
            page-break-inside: avoid;
          }
          .test-header {
            padding: 12px 16px;
            background: #f8fafc;
            border-bottom: 1px solid #e5e7eb;
            display: flex;
            justify-content: space-between;
            align-items: center;
            border-radius: 8px 8px 0 0;
          }
          .test-id { font-weight: 600; color: #0f172a; margin-right: 10px; }
          
          .badge {
            padding: 4px 10px;
            border-radius: 12px;
            font-size: 11px;
            font-weight: 600;
          }
          .badge-gray { background: #e2e8f0; color: #475569; }
          
          .duration {
            font-size: 12px;
            color: #64748b;
            margin-left: 10px;
          }
          
          .test-body { padding: 16px; }
          .details-table {
            width: 100%;
            border-collapse: collapse;
            font-size: 13px;
            margin-bottom: 15px;
          }
          .details-table td {
            padding: 6px 0;
            border-bottom: 1px solid #f1f5f9;
          }
          .details-table .label {
            font-weight: 600;
            color: #475569;
            width: 130px;
          }
          code {
            background: #f1f5f9;
            padding: 2px 6px;
            border-radius: 4px;
            font-family: inherit;
            font-size: 12px;
            color: #0f172a;
          }
          
          .logs-section {
            background: #fafafa;
            border: 1px dashed #cbd5e1;
            border-radius: 6px;
            padding: 12px;
            font-size: 12px;
          }
          .log-trace { color: #64748b; margin-top: 6px; margin-bottom: 8px;}
          .errors-box {
            color: #b91c1c;
            background: #fef2f2;
            padding: 8px;
            border-radius: 4px;
            border-left: 3px solid #ef4444;
            margin-bottom: 8px;
          }
          .insight-box {
            background: #fffbeb;
            padding: 10px;
            border-radius: 4px;
            border-left: 3px solid #f59e0b;
            color: #854d0e;
            font-size: 13px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>AI Adversarial Testing Report</h1>
            <div class="subtitle">App Name: <strong>${appName}</strong> | Generated: ${new Date().toLocaleString()}</div>
          </div>

          <div class="summary-card">
            <div class="stat-box">
              <div class="stat-value">${results.length}</div>
              <div class="stat-label">Total Scenarios</div>
            </div>
            <div class="stat-box">
              <div class="stat-value" style="color: #10b981;">${passedCount}</div>
              <div class="stat-label">Tests Passed</div>
            </div>
            <div class="stat-box">
              <div class="stat-value" style="color: #ef4444;">${failedCount}</div>
              <div class="stat-label">Tests Failed</div>
            </div>
            <div class="stat-box">
              <div class="stat-value">${(totalDuration / 1000).toFixed(2)}s</div>
              <div class="stat-label">Total Execution Time</div>
            </div>
          </div>

          <div class="config-section">
            <h3>Execution Context</h3>
            <div class="config-grid">
              <div class="config-item"><span>Active Persona:</span> <strong>${personaType.toUpperCase()}</strong></div>
              <div class="config-item"><span>Malware/Data Fuzzing:</span> <strong>${config.malformed_data ? 'Enabled' : 'Disabled'}</strong></div>
              <div class="config-item"><span>Network Latency:</span> <strong>${config.network_lag ? `${config.lag_duration_ms}ms` : 'Disabled'}</strong></div>
              <div class="config-item"><span>Packet Dropping:</span> <strong>${config.dropped_packets ? 'Enabled' : 'Disabled'}</strong></div>
              <div class="config-item"><span>Race Conditions:</span> <strong>${config.race_conditions ? 'Enabled' : 'Disabled'}</strong></div>
              <div class="config-item"><span>UI Interruptions:</span> <strong>${config.interrupted_actions ? 'Enabled' : 'Disabled'}</strong></div>
            </div>
          </div>

          <h2 class="section-title">Test Executions Details</h2>
          ${testCasesHtml}
        </div>
      </body>
      </html>
    `;
  }
}
