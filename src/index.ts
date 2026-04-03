import { OnboardingLayer } from './onboarding/schema-mapper';
import { ScenarioEngine } from './engines/scenario-engine';
import { ExecutionEngine } from './engines/execution-engine';
import { AIAnalyzer } from './analysis/ai-analyzer';
import { logger } from './observability/logger';
import { AdversarialConfig } from './models/types';
import { PDFReporter } from './reporting/pdf-generator';
import * as path from 'path';

async function main() {
  logger.info("=============================================");
  logger.info("🚀 Starting AI Adversarial Testing Platform");
  logger.info("=============================================");

  const configPath = path.join(__dirname, '../config.yaml');

  // 1. Onboarding
  const onboarding = new OnboardingLayer();
  const schema = await onboarding.analyzeConfig(configPath);
  logger.info(`Schema Generated for: ${schema.app_name}`);

  // 2. Scenario Generation
  const scenarioEngine = new ScenarioEngine();
  const testCases = await scenarioEngine.generateScenarios(schema);

  // 3. Execution (with Persona & Adversarial Interference)
  const adversarialConfig: AdversarialConfig = schema.adversarial_settings || {
    network_lag: false,
    lag_duration_ms: 0,
    malformed_data: false,
    race_conditions: false,
    dropped_packets: false,
    interrupted_actions: false
  };

  const activePersona = schema.persona || 'standard';

  const executionEngine = new ExecutionEngine(adversarialConfig);
  const results = await executionEngine.run(testCases, activePersona);

  // 4. AI Analysis
  const analyzer = new AIAnalyzer();
  const insights = await analyzer.analyzeFailures(results);

  // Print Summary
  logger.info("=============================================");
  logger.info("📊 Execution Summary");
  logger.info(`Total Tests:    ${results.length}`);
  logger.info(`Passed:         ${results.filter(r => r.status === 'passed').length}`);
  logger.info(`Failed:         ${results.filter(r => r.status === 'failed').length}`);
  logger.info("=============================================");

  if (insights.size > 0) {
    logger.info("🧠 AI Insights for Failed Tests:");
    for (const [testId, insight] of insights.entries()) {
      logger.info(`-> Test ID: ${testId} | Severity: ${insight.severity.toUpperCase()}`);
      logger.info(`   Root Cause:  ${insight.root_cause}`);
      logger.info(`   Suggested Fix: ${insight.suggested_fix}\n`);
    }
  }

  // Generate UI/UX Friendly PDF Report
  const reporter = new PDFReporter();
  await reporter.generateReport(
    schema.app_name,
    results,
    insights,
    adversarialConfig,
    activePersona
  );
}

main().catch(err => {
  logger.error("Platform execution failed.", err);
  process.exit(1);
});
