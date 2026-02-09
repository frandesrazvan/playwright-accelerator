import { Page, Locator } from '@playwright/test';
import { BaseAgent, AgentOptions, ActionResult } from './base-agent';

/**
 * Interaction Agent
 * 
 * Handles complex user interactions with:
 * - Smart waiting strategies
 * - Multiple selector fallbacks
 * - Scroll into view handling
 * - Hover, drag, and other advanced interactions
 */

export interface ClickOptions {
  force?: boolean;
  position?: { x: number; y: number };
  modifiers?: ('Alt' | 'Control' | 'Meta' | 'Shift')[];
  delay?: number;
  clickCount?: number;
}

export interface TypeOptions {
  delay?: number;
  clear?: boolean;
}

export class InteractionAgent extends BaseAgent {
  constructor(page: Page, options: AgentOptions = {}) {
    super(page, options);
  }

  /**
   * Default execute - performs a click action
   */
  async execute(
    selector: string | string[],
    options: ClickOptions = {}
  ): Promise<ActionResult> {
    return this.click(selector, options);
  }

  /**
   * Smart click with fallback selectors
   */
  async click(
    selectors: string | string[],
    options: ClickOptions = {}
  ): Promise<ActionResult> {
    const selectorArray = Array.isArray(selectors) ? selectors : [selectors];

    return this.executeWithRetry(async () => {
      const locator = await this.findElement(selectorArray);

      if (!locator) {
        throw new Error(`Could not find element with selectors: ${selectorArray.join(', ')}`);
      }

      // Scroll into view
      await locator.scrollIntoViewIfNeeded();

      // Wait for element to be actionable
      await locator.waitFor({ state: 'visible' });

      // Perform click
      await locator.click({
        force: options.force,
        position: options.position,
        modifiers: options.modifiers,
        delay: options.delay,
        clickCount: options.clickCount,
      });

      this.log('Click performed successfully');
    }, 'click');
  }

  /**
   * Double click
   */
  async doubleClick(selector: string): Promise<ActionResult> {
    return this.executeWithRetry(async () => {
      const locator = this.page.locator(selector);
      await locator.scrollIntoViewIfNeeded();
      await locator.dblclick();
    }, 'double click');
  }

  /**
   * Type text with optional delay (simulates human typing)
   */
  async type(
    selector: string,
    text: string,
    options: TypeOptions = {}
  ): Promise<ActionResult> {
    return this.executeWithRetry(async () => {
      const locator = this.page.locator(selector);
      await locator.scrollIntoViewIfNeeded();

      if (options.clear) {
        await locator.clear();
      }

      await locator.pressSequentially(text, { delay: options.delay ?? 50 });
      this.log(`Typed: ${text}`);
    }, 'type');
  }

  /**
   * Fill field instantly (faster than type)
   */
  async fill(selector: string, text: string): Promise<ActionResult> {
    return this.executeWithRetry(async () => {
      const locator = this.page.locator(selector);
      await locator.scrollIntoViewIfNeeded();
      await locator.fill(text);
      this.log(`Filled: ${text}`);
    }, 'fill');
  }

  /**
   * Hover over element
   */
  async hover(selector: string): Promise<ActionResult> {
    return this.executeWithRetry(async () => {
      const locator = this.page.locator(selector);
      await locator.scrollIntoViewIfNeeded();
      await locator.hover();
      this.log('Hover performed');
    }, 'hover');
  }

  /**
   * Drag and drop
   */
  async dragAndDrop(
    sourceSelector: string,
    targetSelector: string
  ): Promise<ActionResult> {
    return this.executeWithRetry(async () => {
      const source = this.page.locator(sourceSelector);
      const target = this.page.locator(targetSelector);

      await source.dragTo(target);
      this.log('Drag and drop performed');
    }, 'drag and drop');
  }

  /**
   * Select option from dropdown
   */
  async selectOption(
    selector: string,
    value: string | string[]
  ): Promise<ActionResult<string[]>> {
    return this.executeWithRetry(async () => {
      const locator = this.page.locator(selector);
      const selected = await locator.selectOption(value);
      this.log(`Selected: ${selected.join(', ')}`);
      return selected;
    }, 'select option');
  }

  /**
   * Check/uncheck checkbox
   */
  async setChecked(selector: string, checked: boolean): Promise<ActionResult> {
    return this.executeWithRetry(async () => {
      const locator = this.page.locator(selector);
      await locator.setChecked(checked);
      this.log(`Checkbox set to: ${checked}`);
    }, 'set checked');
  }

  /**
   * Press keyboard key
   */
  async pressKey(key: string): Promise<ActionResult> {
    return this.executeWithRetry(async () => {
      await this.page.keyboard.press(key);
      this.log(`Key pressed: ${key}`);
    }, 'press key');
  }

  /**
   * Upload file
   */
  async uploadFile(selector: string, filePath: string | string[]): Promise<ActionResult> {
    return this.executeWithRetry(async () => {
      const locator = this.page.locator(selector);
      await locator.setInputFiles(filePath);
      this.log(`File uploaded: ${filePath}`);
    }, 'upload file');
  }

  /**
   * Wait for element and get its text
   */
  async getText(selector: string): Promise<ActionResult<string>> {
    return this.executeWithRetry(async () => {
      const locator = this.page.locator(selector);
      await locator.waitFor({ state: 'visible' });
      const text = await locator.textContent() || '';
      return text.trim();
    }, 'get text');
  }

  /**
   * Get attribute value
   */
  async getAttribute(selector: string, attribute: string): Promise<ActionResult<string | null>> {
    return this.executeWithRetry(async () => {
      const locator = this.page.locator(selector);
      return await locator.getAttribute(attribute);
    }, 'get attribute');
  }
}