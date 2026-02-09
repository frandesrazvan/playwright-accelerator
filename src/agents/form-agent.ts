import { Page, Locator } from '@playwright/test';
import { BaseAgent, AgentOptions, ActionResult } from './base-agent';

/**
 * Form Agent
 * 
 * Intelligent form handling with:
 * - Auto-detection of form fields
 * - Smart field filling based on field type
 * - Validation error detection
 * - Form submission with result validation
 */

export interface FormField {
  selector?: string;
  name?: string;
  label?: string;
  value: string | boolean | string[];
  type?: 'text' | 'email' | 'password' | 'checkbox' | 'radio' | 'select' | 'file';
}

export interface FormResult {
  fieldsFilledCount: number;
  validationErrors: string[];
  submitted: boolean;
}

export class FormAgent extends BaseAgent {
  constructor(page: Page, options: AgentOptions = {}) {
    super(page, options);
  }

  /**
   * Fill a form with provided data
   */
  async execute(
    formSelector: string,
    fields: FormField[]
  ): Promise<ActionResult<FormResult>> {
    return this.executeWithRetry(async () => {
      const form = this.page.locator(formSelector);
      await form.waitFor({ state: 'visible' });

      let fieldsFilledCount = 0;

      for (const field of fields) {
        const locator = await this.resolveFieldLocator(form, field);
        
        if (!locator) {
          this.log(`Could not find field: ${JSON.stringify(field)}`);
          continue;
        }

        await this.fillField(locator, field);
        fieldsFilledCount++;
      }

      // Check for validation errors
      const validationErrors = await this.detectValidationErrors(form);

      return {
        fieldsFilledCount,
        validationErrors,
        submitted: false,
      };
    }, 'fill form');
  }

  /**
   * Resolve field locator using multiple strategies
   */
  private async resolveFieldLocator(
    form: Locator,
    field: FormField
  ): Promise<Locator | null> {
    const strategies = [
      // By explicit selector
      () => field.selector ? form.locator(field.selector) : null,
      // By name attribute
      () => field.name ? form.locator(`[name="${field.name}"]`) : null,
      // By label text
      () => field.label ? form.getByLabel(field.label) : null,
      // By placeholder
      () => field.label ? form.getByPlaceholder(field.label) : null,
    ];

    for (const strategy of strategies) {
      const locator = strategy();
      if (locator) {
        try {
          await locator.first().waitFor({ state: 'visible', timeout: 2000 });
          return locator.first();
        } catch {
          // Try next strategy
        }
      }
    }

    return null;
  }

  /**
   * Fill a field based on its type
   */
  private async fillField(locator: Locator, field: FormField): Promise<void> {
    const tagName = await locator.evaluate(el => el.tagName.toLowerCase());
    const inputType = await locator.getAttribute('type') || 'text';
    const fieldType = field.type || this.inferFieldType(tagName, inputType);

    this.log(`Filling field type: ${fieldType}`);

    switch (fieldType) {
      case 'checkbox':
        if (field.value === true) {
          await locator.check();
        } else {
          await locator.uncheck();
        }
        break;

      case 'radio':
        await locator.check();
        break;

      case 'select':
        if (Array.isArray(field.value)) {
          await locator.selectOption(field.value);
        } else {
          await locator.selectOption(field.value as string);
        }
        break;

      case 'file':
        await locator.setInputFiles(field.value as string | string[]);
        break;

      default:
        await locator.clear();
        await locator.fill(field.value as string);
        break;
    }
  }

  /**
   * Infer field type from element properties
   */
  private inferFieldType(tagName: string, inputType: string): FormField['type'] {
    if (tagName === 'select') return 'select';
    if (inputType === 'checkbox') return 'checkbox';
    if (inputType === 'radio') return 'radio';
    if (inputType === 'file') return 'file';
    if (inputType === 'email') return 'email';
    if (inputType === 'password') return 'password';
    return 'text';
  }

  /**
   * Detect validation errors in the form
   */
  private async detectValidationErrors(form: Locator): Promise<string[]> {
    const errorSelectors = [
      '.error',
      '.error-message',
      '[class*="error"]',
      '[class*="invalid"]',
      '.field-error',
      '[role="alert"]',
    ];

    const errors: string[] = [];

    for (const selector of errorSelectors) {
      const errorElements = form.locator(selector);
      const count = await errorElements.count();

      for (let i = 0; i < count; i++) {
        const text = await errorElements.nth(i).textContent();
        if (text?.trim()) {
          errors.push(text.trim());
        }
      }
    }

    return [...new Set(errors)]; // Remove duplicates
  }

  /**
   * Submit form and wait for result
   */
  async submitForm(
    formSelector: string,
    submitSelector?: string
  ): Promise<ActionResult<{ success: boolean; errors: string[] }>> {
    return this.executeWithRetry(async () => {
      const form = this.page.locator(formSelector);

      // Find and click submit button
      const submitButton = submitSelector
        ? form.locator(submitSelector)
        : form.locator('button[type="submit"], input[type="submit"], button:has-text("Submit")').first();

      await Promise.all([
        this.page.waitForLoadState('networkidle').catch(() => {}),
        submitButton.click(),
      ]);

      // Wait a bit for validation errors to appear
      await this.page.waitForTimeout(500);

      const errors = await this.detectValidationErrors(form);

      return {
        success: errors.length === 0,
        errors,
      };
    }, 'submit form');
  }
}