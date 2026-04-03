# AI Adversarial Testing Platform

This is a modular, config-driven Adversarial AI Test Platform designed with Digital User Simulation to autonomously determine WHAT and HOW to test. The system parses intended functionality through multiple onboarding vectors (Config, URLs, API Specs) and subjects them to highly simulated, adversarial real-world conditions.

## Architecture

The platform architecture is grouped into domains:

1. **Onboarding Layer** (`src/onboarding/schema-mapper.ts`)
   Maps YAML configs, Playwright crawls, or OpenAPI specs into a unified `StandardizedSchema`.
2. **Engines** (`src/engines/`)
   - **Scenario Engine**: AI-based planner that generates execution test cases (`[Pre-condition | Test Data | Type | Action | Expected Result]`) from schemas.
   - **Persona Engine**: Governs simulated human behavior (e.g. erratic "chaos" navigation, explicit retries, error probabilities).
   - **Adversarial Engine**: Injects real-world digital disruption (network lag, packet dropping, structural data malformation / fuzzing).
   - **Execution Engine**: Reconciles the Scenario, Persona, and Adversarial plans into an async operational runner that handles passes, failures, and telemetry.
3. **AI Analysis** (`src/analysis/ai-analyzer.ts`)
   Consumes execution results from failed test cases, determines root causality, assesses severity, and proposes fixes.
4. **Observability** (`src/observability/logger.ts`)
   Collects and channels diagnostic, analytic, and error telemetry into log trails.

## Getting Started

### Installation
Ensure that you are using Node.js version >= 18.

```bash
npm install
npm run build
```

We recommend using `ts-node` during active development to run directly.

### Running the Mock Execution Flow

```bash
npx ts-node src/index.ts
```

This executable does the following:
1. Loads the sample `config.yaml`.
2. Bootstraps the pipeline producing schemas, test plans, and execution profiles (targeting "chaos" monkey simulation for maximum unhandled permutations).
3. Executes the test payload while actively injecting network latency and packet drops.
4. Spawns the AI Root Cause analyzer on the execution trace and dumps an aggregated summary in standard output.

## Sample Config

See `config.yaml` to declare custom boundaries on new platforms. Configurations map the baseline risk thresholds per module. The AI component determines dynamically generating depth vs length of regression based off these thresholds.

## Extending the Platform

- The pipeline relies on the **StandardizedSchema**. When extending the parser to accept novel input (like raw traffic PCAP), just conform it to the base Schema format and it handles automatically.
- Custom Personas can be created in `src/engines/persona-engine.ts` to reflect specific market subsets (e.g., highly hesitant users that idle heavily).
