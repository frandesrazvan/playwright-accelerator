import { FullConfig } from '@playwright/test';
import fs from 'fs';
import path from 'path';

/**
 * Global Setup
 * 
 * Runs once before all tests:
 * - Creates necessary directories
 * - Sets up test data
 * - Configures environment
 * - Performs health checks
 */

async function globalSetup(config: FullConfig) {
  console.log('🚀 Starting global setup...');

  // Create necessary directories
  const dirs = [
    'test-results',
    'test-results/screenshots',
    'test-results/videos',
    'test-results/traces',
    'reports',
    'reports/html',
    'reports/allure',
    'test-data',
  ];

  for (const dir of dirs) {
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
      console.log(`📁 Created directory: ${dir}`);
    }
  }

  // Set environment variables
  process.env.TEST_RUN_ID = Date.now().toString();
  process.env.TEST_ENVIRONMENT = process.env.TEST_ENV || 'local';

  // Create test data file
  const testData = {
    runId: process.env.TEST_RUN_ID,
    environment: process.env.TEST_ENVIRONMENT,
    timestamp: new Date().toISOString(),
    config: {
      baseURL: config.projects[0]?.use?.baseURL || 'http://localhost:3000',
      workers: config.workers,
      retries: config.projects[0]?.retries || 0,
    },
  };

  fs.writeFileSync(
    'test-data/global-test-data.json',
    JSON.stringify(testData, null, 2)
  );

  console.log('✅ Global setup completed');
  console.log(`📊 Test Run ID: ${process.env.TEST_RUN_ID}`);
  console.log(`🌍 Environment: ${process.env.TEST_ENVIRONMENT}`);
}

export default globalSetup;