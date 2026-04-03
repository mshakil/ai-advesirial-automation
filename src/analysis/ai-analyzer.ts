import { ExecutionResult, AIAnalysisResult } from '../models/types';
import { logger } from '../observability/logger';

export class AIAnalyzer {
  /**
   * Mock AI Analysis parsing execution data -> Root Cause -> Severity -> Suggested Fix.
   */
  async analyzeFailures(results: ExecutionResult[]): Promise<Map<string, AIAnalysisResult>> {
    logger.info(`[AIAnalyzer] Parsing execution data to find root causes...`);
    const analysisMap = new Map<string, AIAnalysisResult>();

    const failedResults = results.filter(r => r.status === 'failed');

    for (const failure of failedResults) {
      const errorMsg = failure.console_errors?.join(' ') || '';
      
      let cause = 'Unknown Error';
      let sev: 'critical' | 'high' | 'medium' | 'low' = 'low';
      let fix = 'Review logs.';

      if (errorMsg.includes('Adversarial simulation')) {
        cause = 'System could not handle adversarial state (Network lag/drops).';
        sev = 'high';
        fix = 'Implement exponential backoff and circuit breaker pattern on client side.';
      } else if (errorMsg.includes('Assertion Failed')) {
        cause = 'Functional mismatch. UI or API behavior deviated from Expected Result.';
        sev = 'medium';
        fix = 'Verify actual behavior against requirements. Update test if intended, or report bug.';
      } else if (failure.test_case.type === 'Edge') {
        cause = 'Vulnerability or unhandled edge case input (Fuzzing).';
        sev = 'critical';
        fix = 'Add proper input sanitization and validation on backend layer.';
      }

      analysisMap.set(failure.test_case.id || 'unknown', {
        root_cause: cause,
        severity: sev,
        suggested_fix: fix
      });
    }

    logger.info(`[AIAnalyzer] Analysis complete. Found ${analysisMap.size} insights.`);
    return analysisMap;
  }
}
