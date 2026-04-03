import * as winston from 'winston';

export const logger = winston.createLogger({
  level: 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: winston.format.simple(),
    }),
    new winston.transports.File({ filename: 'logs/error.log', level: 'error' }),
    new winston.transports.File({ filename: 'logs/combined.log' }),
  ],
});

export class TelemetryLogger {
  static logExecution(testId: string, status: string, duration: number) {
    logger.info(`Test Execution: [${testId}] completed with status [${status}] in ${duration}ms`);
  }

  static logNetworkIssue(endpoint: string, ms: number) {
    logger.warn(`Adversarial Injection: Network lag added to ${endpoint} (${ms}ms)`);
  }

  static captureError(context: string, error: any) {
    logger.error(`Error in ${context}: ${error.message || error}`);
  }
}
