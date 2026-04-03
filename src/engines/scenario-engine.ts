import { StandardizedSchema, TestCase, AppModule } from '../models/types';
import { logger } from '../observability/logger';

export class ScenarioEngine {
  /**
   * Mock AI Planner: Ingests standardized schema and outputs JSON test cases.
   * Real implementation would use OpenAI API with prompt restrictions to output this schema.
   */
  async generateScenarios(schema: StandardizedSchema): Promise<TestCase[]> {
    logger.info(`[ScenarioEngine] Generating test scenarios for app: ${schema.app_name}`);
    const scenarios: TestCase[] = [];

    const baseUrl = schema.base_url || 'http://localhost';

    for (const mod of schema.modules) {
      const fullUrl = `${baseUrl}${mod.entry_point}`;

      if (mod.type === 'ui') {
        scenarios.push({
          id: `TC-${mod.name}-1`,
          pre_condition: `User is on ${fullUrl}`,
          test_data: { user: 'test_user', pass: 'valid_pass' },
          type: 'Positive',
          action: 'Navigate and await load',
          expected_result: 'Page loaded successfully',
          url: fullUrl,
          target_type: 'ui'
        });
        
        scenarios.push({
          id: `TC-${mod.name}-2`,
          pre_condition: `User is on ${fullUrl}`,
          test_data: { user: 'test_user', pass: 'invalid_pass' },
          type: 'Negative',
          action: 'Navigate and await load',
          expected_result: 'Error message displayed',
          url: fullUrl,
          target_type: 'ui'
        });
      } else {
        scenarios.push({
          id: `TC-API-${mod.name}-1`,
          pre_condition: 'Valid Auth Token',
          test_data: { payload: { data: 'valid' } },
          type: 'Positive',
          action: `POST to ${fullUrl}`,
          expected_result: '200 OK Response',
          url: fullUrl,
          target_type: 'api'
        });
        
        if (mod.risk === 'high') {
          scenarios.push({
            id: `TC-API-${mod.name}-2`,
            pre_condition: 'Valid Auth Token',
            test_data: { payload: { data: 'DROP TABLE users;' } }, // SQL injection edge case
            type: 'Edge',
            action: `POST to ${fullUrl}`,
            expected_result: '400 Bad Request or 403 Forbidden',
            url: fullUrl,
            target_type: 'api'
          });
        }
      }
    }
    
    logger.info(`[ScenarioEngine] Generated ${scenarios.length} scenarios.`);
    return scenarios;
  }
}
