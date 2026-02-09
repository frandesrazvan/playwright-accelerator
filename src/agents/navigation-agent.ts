import { Page } from '@playwright/test';
import { BaseAgent, AgentOptions, ActionResult } from './base-agent';

export interface NavigationOptions {
  waitUntil?: 'load' | 'domcontentloaded' | 'networkidle' | 'commit';
  validateUrl?: boolean;
  expectedUrlPattern?: RegExp;
}

export class NavigationAgent extends BaseAgent {
  constructor(page: Page, options: AgentOptions = {}) {
    super(page, options);
  }

  /**
   * Navigate to a URL with intelligent waiting and validation
   */
  async execute(
    url: string,
    navOptions: NavigationOptions = {}
  ): Promise<ActionResult<{ finalUrl: string; title: string }>> {
    return this.executeWithRetry(async () => {
      this.log(`Navigating to: ${url}`);

      // Perform navigation
      const response = await this.page.goto(url, {
        waitUntil: navOptions.waitUntil ?? 'domcontentloaded',
        timeout: this.options.timeout,
      });

      // Validate response
      if (!response) {
        throw new Error('Navigation returned no response');
      }

      if (!response.ok() && response.status() !== 304) {
        throw new Error(`Navigation failed with status: ${response.status()}`);
      }

      // Wait for stability
      await this.waitForStableState();

      // Get final URL (after redirects)
      const finalUrl = this.page.url();
      const title = await this.page.title();

      // Validate URL if pattern provided
      if (navOptions.expectedUrlPattern && !navOptions.expectedUrlPattern.test(finalUrl)) {
        throw new Error(
          `URL mismatch. Expected pattern: ${navOptions.expectedUrlPattern}, Got: ${finalUrl}`
        );
      }

      this.log(`Successfully navigated to: ${finalUrl}`);

      return { finalUrl, title };
    }, `navigate to ${url}`);
  }

  /**
   * Go back with validation
   */
  async goBack(): Promise<ActionResult<{ url: string }>> {
    return this.executeWithRetry(async () => {
      await this.page.goBack({ waitUntil: 'domcontentloaded' });
      await this.waitForStableState();
      return { url: this.page.url() };
    }, 'go back');
  }

  /**
   * Reload page with cache options
   */
  async reload(options: { bypassCache?: boolean } = {}): Promise<ActionResult> {
    return this.executeWithRetry(async () => {
      if (options.bypassCache) {
        await this.page.evaluate(() => location.reload());
      } else {
        await this.page.reload({ waitUntil: 'domcontentloaded' });
      }
      await this.waitForStableState();
    }, 'reload page');
  }

  /**
   * Wait for navigation triggered by an action
   */
  async waitForNavigation(
    triggerAction: () => Promise<void>
  ): Promise<ActionResult<{ url: string }>> {
    return this.executeWithRetry(async () => {
      await Promise.all([
        this.page.waitForNavigation({ waitUntil: 'domcontentloaded' }),
        triggerAction(),
      ]);
      await this.waitForStableState();
      return { url: this.page.url() };
    }, 'wait for navigation');
  }
}