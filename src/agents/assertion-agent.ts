import { Page, Locator, expect } from '@playwright/test';
import { BaseAgent, AgentOptions, ActionResult } from './base-agent';

/**
 * Assertion Agent
 * 
 * Intelligent assertion handling with:
 * - Soft assertions (continue on failure)
 * - Custom error messages
 * - Visual comparison
 * - Accessibility checks
 */

export interface AssertionResult {
  passed: boolean;
  message: string;
  expected?: unknown;
  actual?: unknown;
}

export class AssertionAgent extends BaseAgent {
  private softAssertionResults: AssertionResult[] = [];

  constructor(page: Page, options: AgentOptions = {}) {
    super(page, options);
  }

  async execute(): Promise<ActionResult<AssertionResult[]>> {
    return {
      success: this.softAssertionResults.every(r => r.passed),
      data: this.softAssertionResults,
      duration: 0,
      retryCount: 0,
    };
  }

  /**
   * Assert element is visible
   */
  async assertVisible(
    selector: string,
    options: { soft?: boolean; message?: string } = {}
  ): Promise<ActionResult<AssertionResult>> {
    return this.runAssertion(
      async () => {
        const locator = this.page.locator(selector);
        await expect(locator).toBeVisible({ timeout: this.options.timeout });
      },
      `Element "${selector}" should be visible`,
      options
    );
  }

  /**
   * Assert element is hidden
   */
  async assertHidden(
    selector: string,
    options: { soft?: boolean; message?: string } = {}
  ): Promise<ActionResult<AssertionResult>> {
    return this.runAssertion(
      async () => {
        const locator = this.page.locator(selector);
        await expect(locator).toBeHidden({ timeout: this.options.timeout });
      },
      `Element "${selector}" should be hidden`,
      options
    );
  }

  /**
   * Assert element contains text
   */
  async assertText(
    selector: string,
    expectedText: string | RegExp,
    options: { soft?: boolean; message?: string } = {}
  ): Promise<ActionResult<AssertionResult>> {
    return this.runAssertion(
      async () => {
        const locator = this.page.locator(selector);
        if (typeof expectedText === 'string') {
          await expect(locator).toContainText(expectedText);
        } else {
          await expect(locator).toHaveText(expectedText);
        }
      },
      `Element "${selector}" should contain text "${expectedText}"`,
      options
    );
  }

  /**
   * Assert element has exact text
   */
  async assertExactText(
    selector: string,
    expectedText: string,
    options: { soft?: boolean; message?: string } = {}
  ): Promise<ActionResult<AssertionResult>> {
    return this.runAssertion(
      async () => {
        const locator = this.page.locator(selector);
        await expect(locator).toHaveText(expectedText, { timeout: this.options.timeout });
      },
      `Element "${selector}" should have exact text "${expectedText}"`,
      options
    );
  }

  /**
   * Assert URL
   */
  async assertUrl(
    expected: string | RegExp,
    options: { soft?: boolean; message?: string } = {}
  ): Promise<ActionResult<AssertionResult>> {
    return this.runAssertion(
      async () => {
        if (typeof expected === 'string') {
          await expect(this.page).toHaveURL(expected);
        } else {
          await expect(this.page).toHaveURL(expected);
        }
      },
      `URL should match "${expected}"`,
      options
    );
  }

  /**
   * Assert page title
   */
  async assertTitle(
    expected: string | RegExp,
    options: { soft?: boolean; message?: string } = {}
  ): Promise<ActionResult<AssertionResult>> {
    return this.runAssertion(
      async () => {
        await expect(this.page).toHaveTitle(expected);
      },
      `Title should match "${expected}"`,
      options
    );
  }

  /**
   * Assert element count
   */
  async assertCount(
    selector: string,
    expectedCount: number,
    options: { soft?: boolean; message?: string } = {}
  ): Promise<ActionResult<AssertionResult>> {
    return this.runAssertion(
      async () => {
        const locator = this.page.locator(selector);
        await expect(locator).toHaveCount(expectedCount);
      },
      `Element "${selector}" should have count ${expectedCount}`,
      options
    );
  }

  /**
   * Assert element has attribute
   */
  async assertAttribute(
    selector: string,
    attribute: string,
    value: string | RegExp,
    options: { soft?: boolean; message?: string } = {}
  ): Promise<ActionResult<AssertionResult>> {
    return this.runAssertion(
      async () => {
        const locator = this.page.locator(selector);
        await expect(locator).toHaveAttribute(attribute, value);
      },
      `Element "${selector}" should have attribute "${attribute}" = "${value}"`,
      options
    );
  }

  /**
   * Assert element is enabled
   */
  async assertEnabled(
    selector: string,
    options: { soft?: boolean; message?: string } = {}
  ): Promise<ActionResult<AssertionResult>> {
    return this.runAssertion(
      async () => {
        const locator = this.page.locator(selector);
        await expect(locator).toBeEnabled();
      },
      `Element "${selector}" should be enabled`,
      options
    );
  }

  /**
   * Assert element is disabled
   */
  async assertDisabled(
    selector: string,
    options: { soft?: boolean; message?: string } = {}
  ): Promise<ActionResult<AssertionResult>> {
    return this.runAssertion(
      async () => {
        const locator = this.page.locator(selector);
        await expect(locator).toBeDisabled();
      },
      `Element "${selector}" should be disabled`,
      options
    );
  }

  /**
   * Visual comparison assertion
   */
  async assertScreenshot(
    name: string,
    options: { 
      soft?: boolean; 
      message?: string;
      fullPage?: boolean;
      mask?: string[];
    } = {}
  ): Promise<ActionResult<AssertionResult>> {
    return this.runAssertion(
      async () => {
        const maskLocators = options.mask?.map(s => this.page.locator(s)) || [];
        await expect(this.page).toHaveScreenshot(`${name}.png`, {
          fullPage: options.fullPage ?? false,
          mask: maskLocators,
        });
      },
      `Screenshot should match "${name}"`,
      options
    );
  }

  /**
   * Run assertion with error handling
   */
  private async runAssertion(
    assertion: () => Promise<void>,
    message: string,
    options: { soft?: boolean; message?: string }
  ): Promise<ActionResult<AssertionResult>> {
    const startTime = Date.now();

    try {
      await assertion();
      
      const result: AssertionResult = {
        passed: true,
        message: options.message || message,
      };

      if (options.soft) {
        this.softAssertionResults.push(result);
      }

      return {
        success: true,
        data: result,
        duration: Date.now() - startTime,
        retryCount: 0,
      };
    } catch (error) {
      const result: AssertionResult = {
        passed: false,
        message: options.message || message,
      };

      if (options.soft) {
        this.softAssertionResults.push(result);
        return {
          success: true, // Soft assertions don't fail immediately
          data: result,
          duration: Date.now() - startTime,
          retryCount: 0,
        };
      }

      return {
        success: false,
        data: result,
        error: error as Error,
        duration: Date.now() - startTime,
        retryCount: 0,
      };
    }
  }

  /**
   * Get all soft assertion results
   */
  getSoftAssertionResults(): AssertionResult[] {
    return [...this.softAssertionResults];
  }

  /**
   * Clear soft assertion results
   */
  clearSoftAssertions(): void {
    this.softAssertionResults = [];
  }

  /**
   * Verify all soft assertions passed
   */
  async verifySoftAssertions(): Promise<void> {
    const failures = this.softAssertionResults.filter(r => !r.passed);
    
    if (failures.length > 0) {
      const messages = failures.map(f => f.message).join('\n');
      throw new Error(`Soft assertion failures:\n${messages}`);
    }
  }
}