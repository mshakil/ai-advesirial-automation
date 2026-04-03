export interface AppModule {
  name: string;
  type: 'ui' | 'api';
  entry_point: string;
  risk: 'high' | 'medium' | 'low';
}

export interface StandardizedSchema {
  app_name: string;
  base_url?: string;
  persona?: string;
  adversarial_settings?: AdversarialConfig;
  modules: AppModule[];
}

export interface TestCase {
  id?: string;
  pre_condition: string;
  test_data: string | any;
  type: 'Positive' | 'Negative' | 'Edge';
  action: string;
  expected_result: string;
  url?: string;
  target_type?: 'ui' | 'api';
}

export interface Persona {
  name: string;
  error_probability: number;
  navigation_style: 'direct' | 'exploratory' | 'erratic';
  retry_logic: number;
}

export interface AdversarialConfig {
  network_lag: boolean;
  lag_duration_ms?: number;
  malformed_data: boolean;
  race_conditions: boolean;
  dropped_packets: boolean;
  interrupted_actions: boolean;
}

export interface ExecutionResult {
  test_case: TestCase;
  status: 'passed' | 'failed' | 'flaky';
  logs: string[];
  screenshots: string[];
  network_traces?: any;
  console_errors?: string[];
  duration_ms: number;
}

export interface AIAnalysisResult {
  root_cause: string;
  severity: 'critical' | 'high' | 'medium' | 'low';
  suggested_fix: string;
}
