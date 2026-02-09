import { FullConfig } from '@playwright/test';
import fs from 'fs';
import path from 'path';

/**
 * Global Teardown
 * 
 * Runs once after all tests:
 * - Generates summary report
 * - Cleans up resources
 * - Archives test results
 */

async function globalTeardown(config: FullConfig) {
  console.log('🧹 Starting global teardown...');

  // Generate summary report
  const summary = {
    runId: process.env.TEST_RUN_ID,
    environment: process.env.TEST_ENVIRONMENT,
    completedAt: new Date().toISOString(),
    duration: Date.now() - parseInt(process.env.TEST_RUN_ID || '0'),
  };

  fs.writeFileSync(
    'reports/test-run-summary.json',
    JSON.stringify(summary, null, 2)
  );

  // Clean up old test results (keep last 10 runs)
  const testResultsDir = 'test-results';
  if (fs.existsSync(testResultsDir)) {
    const files = fs.readdirSync(testResultsDir);
    if (files.length > 10) {
      console.log('🗑️ Cleaning up old test results...');
      // Implementation for cleanup
    }
  }

  console.log('✅ Global teardown completed');
}

export default globalTeardown;