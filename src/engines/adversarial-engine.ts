import { AdversarialConfig } from '../models/types';
import { logger, TelemetryLogger } from '../observability/logger';

export class AdversarialEngine {
  constructor(private config: AdversarialConfig) {}

  async applyAdversarialInterference(actionContext: string): Promise<void> {
    if (this.config.network_lag) {
      const lag = this.config.lag_duration_ms || 2000;
      logger.warn(`[AdversarialEngine] Inducing network lag of ${lag}ms during ${actionContext}`);
      TelemetryLogger.logNetworkIssue(actionContext, lag);
      await new Promise(resolve => setTimeout(resolve, lag));
    }

    if (this.config.dropped_packets && Math.random() > 0.8) {
      logger.error(`[AdversarialEngine] Simulating dropped packets during ${actionContext}!`);
      throw new Error(`Connection reset by peer (Adversarial simulation)`);
    }

    if (this.config.interrupted_actions && Math.random() > 0.9) {
      logger.warn(`[AdversarialEngine] Interrupting action ${actionContext}`);
      throw new Error(`Action interrupted by UI change (Adversarial simulation)`);
    }
  }

  fuzzData(data: any): any {
    if (!this.config.malformed_data) return data;
    
    // Simple fuzzer mock for demonstration
    const fuzzed = { ...data };
    for (const key of Object.keys(fuzzed)) {
      if (typeof fuzzed[key] === 'string') {
        fuzzed[key] = fuzzed[key] + "'); OR 1=1-- <script>alert(1)</script> \u0000";
      }
    }
    logger.warn(`[AdversarialEngine] Fuzzed data: ${JSON.stringify(fuzzed)}`);
    return fuzzed;
  }
}
