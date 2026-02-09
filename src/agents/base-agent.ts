import { Page, BrowserContext, Locator } from '@playwright/test';

export interface AgentOptions {
  timeout?: number;
  retries?: number;
  verbose?: boolean;
}

export interface ActionResult<T = void> {
  success: boolean;
  data?: T;
  error?: Error;
  duration: number;
  retryCount: number;
}

export abstract class BaseAgent {
  protected page: Page;
  protected context: BrowserContext;
  protected options: Required<AgentOptions>;

  constructor(page: Page, options: AgentOptions = {}) {
    this.page = page;
    this.context = page.context();
    this.options = {
      timeout: options.timeout ?? 30000,
      retries: options.retries ?? 3,
      verbose: options.verbose ?? false,
    };
  }

  /**
   * Log messages when verbose mode is enabled
   */
  protected log(message: string, data?: unknown): void {
    if (this.options.verbose) {
      console.log(`[${this.constructor.name}] ${message}`, data ?? '');
    }
  }

  /**
   * Execute an action with automatic retry logic
   */
  protected async executeWithRetry<T>(
    action: () => Promise<T>,
    actionName: string
  ): Promise<ActionResult<T>> {
    const startTime = Date.now();
    let lastError: Error | undefined;
    let retryCount = 0;

    for (let attempt = 0; attempt <= this.options.retries; attempt++) {
      try {
        this.log(`Executing ${actionName} (attempt ${attempt + 1})`);
        const data = await action();
        
        return {
          success: true,
          data,
          duration: Date.now() - startTime,
          retryCount,
        };
      } catch (error) {
        lastError = error as Error;
        retryCount = attempt;
        this.log(`Attempt ${attempt + 1} failed: ${lastError.message}`);
        
        if (attempt < this.options.retries) {
          await this.page.waitForTimeout(1000 * (attempt + 1)); // Exponential backoff
        }
      }
    }

    return {
      success: false,
      error: lastError,
      duration: Date.now() - startTime,
      retryCount,
    };
  }

  /**
   * Wait for page to be in a stable state
   */
  protected async waitForStableState(): Promise<void> {
    await Promise.all([
      this.page.waitForLoadState('domcontentloaded'),
      this.page.waitForLoadState('networkidle').catch(() => {}), // Don't fail if network doesn't idle
    ]);
  }

  /**
   * Smart element finder with multiple strategies
   */
  protected async findElement(
    selectors: string[],
    options: { timeout?: number } = {}
  ): Promise<Locator | null> {
    const timeout = options.timeout ?? this.options.timeout;

    for (const selector of selectors) {
      try {
        const locator = this.page.locator(selector);
        await locator.waitFor({ state: 'visible', timeout: timeout / selectors.length });
        this.log(`Found element with selector: ${selector}`);
        return locator;
      } catch {
        this.log(`Selector not found: ${selector}`);
      }
    }

    return null;
  }

  /**
   * Take a screenshot for debugging
   */
  protected async captureState(name: string): Promise<string> {
    const path = `test-results/screenshots/${name}-${Date.now()}.png`;
    await this.page.screenshot({ path, fullPage: true });
    return path;
  }

  /**
   * Abstract method - each agent must define its primary action
   */
  abstract execute(...args: unknown[]): Promise<ActionResult>;
}