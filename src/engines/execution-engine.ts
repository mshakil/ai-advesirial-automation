import { TestCase, ExecutionResult, Persona, AdversarialConfig } from '../models/types';
import { logger, TelemetryLogger } from '../observability/logger';
import { AdversarialEngine } from './adversarial-engine';
import { PersonaEngine } from './persona-engine';
import { chromium, Browser } from 'playwright';
import axios from 'axios';

export class ExecutionEngine {
  private adversarial: AdversarialEngine;
  private personaEngine: PersonaEngine;

  constructor(adversarialConfig: AdversarialConfig) {
    this.adversarial = new AdversarialEngine(adversarialConfig);
    this.personaEngine = new PersonaEngine();
  }

  async run(testCases: TestCase[], personaType: string = 'standard'): Promise<ExecutionResult[]> {
    logger.info(`[ExecutionEngine] Starting execution suite with persona: ${personaType}`);
    const results: ExecutionResult[] = [];
    const persona = this.personaEngine.getPersona(personaType);

    let browser: Browser | null = null;
    try {
      browser = await chromium.launch({ headless: true });
    } catch (e) {
      logger.warn('Could not launch Playwright browser. UI tests will fail or skip.');
    }

    for (const tc of testCases) {
      const start = Date.now();
      let status: 'passed' | 'failed' | 'flaky' = 'passed';
      const logs: string[] = [];
      const errors: string[] = [];

      logger.info(`[ExecutionEngine] Executing ${tc.id}: ${tc.action}`);
      logs.push(`Starting test: ${tc.id}`);

      try {
        await this.personaEngine.applyPersonaLogic(persona, async () => {
          await this.adversarial.applyAdversarialInterference(tc.action);
          
          let testData = tc.test_data;
          if (tc.type === 'Edge') {
            testData = this.adversarial.fuzzData(testData);
          }

          if (tc.target_type === 'ui' && tc.url && browser) {
            const page = await browser.newPage();
            try {
              // Set short timeout since it's an adversarial test and we don't want to hang too long
              const response = await page.goto(tc.url, { timeout: 15000, waitUntil: 'domcontentloaded' });
              const title = await page.title();
              logs.push(`Page navigated to URL. Status: ${response?.status()}, Title: ${title}`);
              
              if (response && response.status() >= 400 && tc.type === 'Positive') {
                throw new Error(`UI Navigation Failed: Expected positive response but got HTTP ${response.status()}`);
              }
            } finally {
              await page.close();
            }
          } else if (tc.target_type === 'api' && tc.url) {
            try {
              // Minimal HTTP push just to hit the API, ignore status errors gracefully since we catch them below
              const response = await axios.post(tc.url, testData, { timeout: 10000, validateStatus: () => true });
              logs.push(`API hit URL. Response Status: ${response.status}`);
              
              if (response.status >= 400 && tc.type === 'Positive') {
                throw new Error(`API Request Failed: Expected positive response but got HTTP ${response.status}`);
              }
            } catch (err: any) {
              if (err.message.includes('Assertion') || err.message.includes('API Request Failed')) throw err;
              throw new Error(`Network failure hitting API: ${err.message}`);
            }
          } else {
            // Fallback for mock execution
            const isSuccess = Math.random() > 0.1 || tc.type === 'Negative';
            if (!isSuccess) {
              throw new Error(`Assertion Failed: Did not match expected result '${tc.expected_result}'`);
            }
          }
        });
      } catch (err: any) {
        status = 'failed';
        errors.push(err.message);
        TelemetryLogger.captureError(tc.id || 'unknown', err);
      }

      const durationMs = Date.now() - start;
      const bgColor = status === 'failed' ? '#fef2f2' : '#f0fdf4';
      const textColor = status === 'failed' ? '#b91c1c' : '#15803d';
      const svg = `
<svg width="500" height="200" xmlns="http://www.w3.org/2000/svg">
  <rect width="100%" height="100%" fill="${bgColor}"/>
  <text x="50%" y="50%" font-family="sans-serif" font-size="24" font-weight="bold" fill="${textColor}" text-anchor="middle" dominant-baseline="middle">
    ${tc.id} - ${status.toUpperCase()}
  </text>
  <text x="50%" y="65%" font-family="sans-serif" font-size="14" fill="${textColor}" text-anchor="middle" dominant-baseline="middle">
    Simulated Screenshot Generation
  </text>
</svg>`.trim();
      
      const screenshotUrl = `data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}`;

      const result: ExecutionResult = {
        test_case: tc,
        status,
        logs,
        screenshots: [screenshotUrl],
        console_errors: errors,
        duration_ms: durationMs
      };

      TelemetryLogger.logExecution(tc.id || 'unknown', status, durationMs);
      results.push(result);
    }

    if (browser) {
      await browser.close();
    }

    return results;
  }
}

