import { Page, Locator } from '@playwright/test';
import { NavigationAgent, InteractionAgent, AssertionAgent } from '@agents/index';

/**
 * Base Page Object
 * 
 * Foundation for all page objects with:
 * - Common functionality
 * - Agent initialization
 * - Wait strategies
 * - Error handling
 */

export abstract class BasePage {
  protected page: Page;
  protected navigationAgent: NavigationAgent;
  protected interactionAgent: InteractionAgent;
  protected assertionAgent: AssertionAgent;

  // Common selectors
  protected selectors = {
    loader: '.loader, .spinner, [class*="loading"]',
    error: '.error, .error-message, [class*="error"]',
    modal: '.modal, [role="dialog"], [class*="modal"]',
    notification: '.notification, .toast, .alert',
  };

  constructor(page: Page) {
    this.page = page;
    this.navigationAgent = new NavigationAgent(page);
    this.interactionAgent = new InteractionAgent(page);
    this.assertionAgent = new AssertionAgent(page);
  }

  /**
   * Get page URL pattern for validation
   */
  abstract getUrlPattern(): RegExp;

  /**
   * Wait for page to be ready
   */
  abstract waitForReady(): Promise<void>;

  /**
   * Navigate to this page
   */
  async navigate(path?: string): Promise<void> {
    const url = path || this.getDefaultPath();
    const result = await this.navigationAgent.execute(url);
    
    if (!result.success) {
      throw new Error(`Failed to navigate to ${url}: ${result.error?.message}`);
    }

    await this.waitForReady();
  }

  /**
   * Get default path for navigation
   */
  protected getDefaultPath(): string {
    return '/';
  }

  /**
   * Wait for loader to disappear
   */
  async waitForLoaderToDisappear(timeout: number = 30000): Promise<void> {
    const loader = this.page.locator(this.selectors.loader).first();
    
    try {
      await loader.waitFor({ state: 'hidden', timeout });
    } catch {
      // Loader might not exist, which is fine
    }
  }

  /**
   * Check if error is displayed
   */
  async hasError(): Promise<boolean> {
    const error = this.page.locator(this.selectors.error).first();
    return await error.isVisible();
  }

  /**
   * Get error message
   */
  async getErrorMessage(): Promise<string> {
    const error = this.page.locator(this.selectors.error).first();
    return await error.textContent() || '';
  }

  /**
   * Close modal if open
   */
  async closeModal(): Promise<void> {
    const modal = this.page.locator(this.selectors.modal).first();
    
    if (await modal.isVisible()) {
      const closeButton = modal.locator('button[aria-label="Close"], .close, [class*="close"]').first();
      
      if (await closeButton.isVisible()) {
        await closeButton.click();
        await modal.waitFor({ state: 'hidden' });
      } else {
        // Try pressing Escape
        await this.page.keyboard.press('Escape');
      }
    }
  }

  /**
   * Wait for notification and get its text
   */
  async waitForNotification(timeout: number = 5000): Promise<string> {
    const notification = this.page.locator(this.selectors.notification).first();
    
    try {
      await notification.waitFor({ state: 'visible', timeout });
      return await notification.textContent() || '';
    } catch {
      return '';
    }
  }

  /**
   * Take a screenshot with a meaningful name
   */
  async screenshot(name: string): Promise<void> {
    const className = this.constructor.name;
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
    await this.page.screenshot({
      path: `test-results/screenshots/${className}-${name}-${timestamp}.png`,
      fullPage: true,
    });
  }

  /**
   * Get page title
   */
  async getTitle(): Promise<string> {
    return await this.page.title();
  }

  /**
   * Get current URL
   */
  getUrl(): string {
    return this.page.url();
  }

  /**
   * Validate page URL matches expected pattern
   */
  async validateUrl(): Promise<void> {
    const pattern = this.getUrlPattern();
    const currentUrl = this.getUrl();
    
    if (!pattern.test(currentUrl)) {
      throw new Error(`URL mismatch. Expected pattern: ${pattern}, Got: ${currentUrl}`);
    }
  }

  /**
   * Wait for network idle
   */
  async waitForNetworkIdle(): Promise<void> {
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Reload the page
   */
  async reload(): Promise<void> {
    await this.page.reload();
    await this.waitForReady();
  }
}