import { Page } from '@playwright/test';
import fs from 'fs';
import path from 'path';

/**
 * Test Reporter Utility
 * 
 * Custom reporting functionality:
 * - Performance metrics
 * - Error tracking
 * - Screenshot capture
 * - Test artifacts collection
 */

export interface TestMetrics {
  startTime: number;
  endTime?: number;
  duration?: number;
  memoryUsage?: NodeJS.MemoryUsage;
  errors: Error[];
  warnings: string[];
  screenshots: string[];
  customMetrics: Record<string, any>;
}

export class TestReporter {
  private page: Page;
  private metrics: TestMetrics;
  private testName: string;

  constructor(page: Page) {
    this.page = page;
    this.testName = '';
    this.metrics = {
      startTime: 0,
      errors: [],
      warnings: [],
      screenshots: [],
      customMetrics: {},
    };
  }

  /**
   * Start test measurement
   */
  async startTest(testName?: string): Promise<void> {
    this.testName = testName || `test-${Date.now()}`;
    this.metrics.startTime = Date.now();
    this.metrics.memoryUsage = process.memoryUsage();

    // Set up console message collection
    this.page.on('console', msg => {
      if (msg.type() === 'error') {
        this.metrics.errors.push(new Error(msg.text()));
      } else if (msg.type() === 'warning') {
        this.metrics.warnings.push(msg.text());
      }
    });

    // Set up page error collection
    this.page.on('pageerror', error => {
      this.metrics.errors.push(error);
    });

    console.log(`📊 Started measuring test: ${this.testName}`);
  }

  /**
   * End test measurement
   */
  async endTest(): Promise<TestMetrics> {
    this.metrics.endTime = Date.now();
    this.metrics.duration = this.metrics.endTime - this.metrics.startTime;

    console.log(`📊 Test completed in ${this.metrics.duration}ms`);

    // Save metrics to file
    await this.saveMetrics();

    return this.metrics;
  }

  /**
   * Add custom metric
   */
  addMetric(key: string, value: any): void {
    this.metrics.customMetrics[key] = value;
  }

  /**
   * Capture performance metrics
   */
  async capturePerformanceMetrics(): Promise<void> {
    const performanceMetrics = await this.page.evaluate(() => {
      const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming;
      const paint = performance.getEntriesByType('paint');

      return {
        navigation: {
          domContentLoaded: navigation.domContentLoadedEventEnd - navigation.domContentLoadedEventStart,
          loadComplete: navigation.loadEventEnd - navigation.loadEventStart,
          domInteractive: navigation.domInteractive,
          domComplete: navigation.domComplete,
        },
        paint: paint.map(p => ({
          name: p.name,
          startTime: p.startTime,
        })),
        resources: performance.getEntriesByType('resource').length,
        memory: (performance as any).memory,
      };
    });

    this.addMetric('performance', performanceMetrics);
  }

  /**
   * Capture network metrics
   */
  async captureNetworkMetrics(): Promise<void> {
    const requests: any[] = [];
    const responses: any[] = [];

    this.page.on('request', request => {
      requests.push({
        url: request.url(),
        method: request.method(),
        timestamp: Date.now(),
      });
    });

    this.page.on('response', response => {
      responses.push({
        url: response.url(),
        status: response.status(),
        timestamp: Date.now(),
      });
    });

    // Wait a bit to collect metrics
    await this.page.waitForTimeout(1000);

    this.addMetric('network', {
      requestCount: requests.length,
      responseCount: responses.length,
      requests: requests.slice(0, 10), // Keep only first 10
      responses: responses.slice(0, 10),
    });
  }

  /**
   * Take screenshot with annotation
   */
  async captureScreenshot(name: string, fullPage: boolean = false): Promise<string> {
    const timestamp = Date.now();
    const fileName = `${this.testName}-${name}-${timestamp}.png`;
    const filePath = path.join('test-results', 'screenshots', fileName);

    await this.page.screenshot({
      path: filePath,
      fullPage,
    });

    this.metrics.screenshots.push(filePath);
    console.log(`📸 Screenshot saved: ${fileName}`);

    return filePath;
  }

  /**
   * Capture page HTML
   */
  async capturePageContent(name: string): Promise<string> {
    const content = await this.page.content();
    const fileName = `${this.testName}-${name}-${Date.now()}.html`;
    const filePath = path.join('test-results', 'html', fileName);

    fs.writeFileSync(filePath, content);
    console.log(`📄 HTML captured: ${fileName}`);

    return filePath;
  }

  /**
   * Log error with context
   */
  logError(error: Error, context?: any): void {
    this.metrics.errors.push(error);
    
    console.error(`❌ Error in test ${this.testName}:`, error.message);
    if (context) {
      console.error('Context:', context);
    }
  }

  /**
   * Log warning
   */
  logWarning(warning: string): void {
    this.metrics.warnings.push(warning);
    console.warn(`⚠️ Warning in test ${this.testName}:`, warning);
  }

  /**
   * Save metrics to file
   */
  private async saveMetrics(): Promise<void> {
    const metricsFile = path.join(
      'test-results',
      'metrics',
      `${this.testName}-${this.metrics.startTime}.json`
    );

    // Ensure directory exists
    const dir = path.dirname(metricsFile);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    fs.writeFileSync(
      metricsFile,
      JSON.stringify(this.metrics, null, 2)
    );

    console.log(`💾 Metrics saved: ${metricsFile}`);
  }

  /**
   * Generate HTML report
   */
  async generateHtmlReport(): Promise<string> {
    const html = `
<!DOCTYPE html>
<html>
<head>
    <title>Test Report: ${this.testName}</title>
    <style>
        body { font-family: Arial, sans-serif; margin: 20px; }
        h1 { color: #333; }
        .metric { margin: 10px 0; padding: 10px; background: #f5f5f5; }
        .error { color: red; }
        .warning { color: orange; }
        .success { color: green; }
    </style>
</head>
<body>
    <h1>Test Report: ${this.testName}</h1>
    
    <div class="metric">
        <h2>Execution Time</h2>
        <p>Duration: ${this.metrics.duration}ms</p>
        <p>Start: ${new Date(this.metrics.startTime).toISOString()}</p>
        <p>End: ${new Date(this.metrics.endTime || 0).toISOString()}</p>
    </div>
    
    <div class="metric">
        <h2>Errors (${this.metrics.errors.length})</h2>
        ${this.metrics.errors.map(e => `<p class="error">${e.message}</p>`).join('')}
    </div>
    
    <div class="metric">
        <h2>Warnings (${this.metrics.warnings.length})</h2>
        ${this.metrics.warnings.map(w => `<p class="warning">${w}</p>`).join('')}
    </div>
    
    <div class="metric">
        <h2>Custom Metrics</h2>
        <pre>${JSON.stringify(this.metrics.customMetrics, null, 2)}</pre>
    </div>
    
    <div class="metric">
        <h2>Screenshots (${this.metrics.screenshots.length})</h2>
        ${this.metrics.screenshots.map(s => `<p><a href="${s}">${s}</a></p>`).join('')}
    </div>
</body>
</html>
    `;

    const reportFile = path.join(
      'reports',
      'html',
      `${this.testName}-${this.metrics.startTime}.html`
    );

    fs.writeFileSync(reportFile, html);
    console.log(`📊 HTML report generated: ${reportFile}`);

    return reportFile;
  }
}