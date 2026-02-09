import { Page } from '@playwright/test';
import { BasePage } from './base-page';
import { FormAgent } from '@agents/form-agent';

/**
 * Login Page Object
 * 
 * Demonstrates:
 * - Form handling with agents
 * - Multiple authentication methods
 * - Error handling
 * - Social login
 */

export class LoginPage extends BasePage {
  private formAgent: FormAgent;

  // Selectors specific to login page
  private loginSelectors = {
    form: '#login-form, form[name="login"], .login-form',
    emailInput: '#email, #username, [name="email"], [name="username"]',
    passwordInput: '#password, [name="password"]',
    submitButton: 'button[type="submit"], #login-button, .login-btn',
    rememberMe: '#remember, [name="remember"]',
    forgotPassword: 'a[href*="forgot"], .forgot-password',
    signupLink: 'a[href*="signup"], .signup-link',
    errorMessage: '.error-message, .login-error, [role="alert"]',
    successMessage: '.success-message, .login-success',
    // Social login
    googleButton: '.google-login, #google-signin, [aria-label*="Google"]',
    facebookButton: '.facebook-login, #facebook-signin, [aria-label*="Facebook"]',
    githubButton: '.github-login, #github-signin, [aria-label*="GitHub"]',
    // Two-factor
    otpInput: '#otp, [name="otp"], .otp-input',
    otpSubmit: '#verify-otp, .verify-btn',
  };

  constructor(page: Page) {
    super(page);
    this.formAgent = new FormAgent(page);
  }

  getUrlPattern(): RegExp {
    return /\/(login|signin|auth)/i;
  }

  protected getDefaultPath(): string {
    return '/login';
  }

  async waitForReady(): Promise<void> {
    await this.page.waitForSelector(this.loginSelectors.emailInput, { state: 'visible' });
    await this.waitForLoaderToDisappear();
  }

  /**
   * Login with email and password
   */
  async login(email: string, password: string, rememberMe: boolean = false): Promise<boolean> {
    console.log(`🔐 Attempting login with email: ${email}`);

    // Fill login form using FormAgent
    const result = await this.formAgent.execute(
      this.loginSelectors.form,
      [
        {
          selector: this.loginSelectors.emailInput,
          value: email,
          type: 'email',
        },
        {
          selector: this.loginSelectors.passwordInput,
          value: password,
          type: 'password',
        },
        {
          selector: this.loginSelectors.rememberMe,
          value: rememberMe,
          type: 'checkbox',
        },
      ]
    );

    if (!result.success) {
      throw new Error(`Failed to fill login form: ${result.error?.message}`);
    }

    // Submit form
    const submitResult = await this.formAgent.submitForm(
      this.loginSelectors.form,
      this.loginSelectors.submitButton
    );

    if (!submitResult.success) {
      console.error('❌ Login failed:', submitResult.data?.errors);
      return false;
    }

    // Wait for navigation or success message
    await this.waitForLoginSuccess();

    console.log('✅ Login successful');
    return true;
  }

  /**
   * Quick login helper
   */
  async quickLogin(email: string, password: string): Promise<void> {
    await this.interactionAgent.fill(this.loginSelectors.emailInput, email);
    await this.interactionAgent.fill(this.loginSelectors.passwordInput, password);
    await this.interactionAgent.click(this.loginSelectors.submitButton);
    await this.waitForLoginSuccess();
  }

  /**
   * Login with social provider
   */
  async loginWithSocial(provider: 'google' | 'facebook' | 'github'): Promise<void> {
    console.log(`🔐 Attempting social login with: ${provider}`);

    const selectors = {
      google: this.loginSelectors.googleButton,
      facebook: this.loginSelectors.facebookButton,
      github: this.loginSelectors.githubButton,
    };

    // Click social login button
    await this.interactionAgent.click(selectors[provider]);

    // Wait for popup/redirect
    const newPagePromise = this.page.context().waitForEvent('page');
    const newPage = await newPagePromise;

    // Handle OAuth flow (simplified)
    await newPage.waitForLoadState('domcontentloaded');
    
    // You would implement actual OAuth handling here
    console.log(`📱 Handling ${provider} OAuth flow...`);

    // Close popup and return to main page
    await newPage.close();
    
    await this.waitForLoginSuccess();
  }

  /**
   * Handle two-factor authentication
   */
  async enterTwoFactorCode(code: string): Promise<void> {
    console.log('🔒 Entering two-factor authentication code');

    await this.interactionAgent.fill(this.loginSelectors.otpInput, code);
    await this.interactionAgent.click(this.loginSelectors.otpSubmit);

    await this.waitForLoginSuccess();
  }

  /**
   * Click forgot password link
   */
  async clickForgotPassword(): Promise<void> {
    await this.interactionAgent.click(this.loginSelectors.forgotPassword);
    await this.page.waitForURL(/\/(forgot|reset|recover)/i);
  }

  /**
   * Click sign up link
   */
  async clickSignUp(): Promise<void> {
    await this.interactionAgent.click(this.loginSelectors.signupLink);
    await this.page.waitForURL(/\/(signup|register|join)/i);
  }

  /**
   * Get login error message
   */
  async getLoginError(): Promise<string> {
    const errorLocator = this.page.locator(this.loginSelectors.errorMessage).first();
    
    try {
      await errorLocator.waitFor({ state: 'visible', timeout: 3000 });
      return await errorLocator.textContent() || '';
    } catch {
      return '';
    }
  }

  /**
   * Check if login was successful
   */
  async isLoggedIn(): Promise<boolean> {
    // Check multiple indicators of successful login
    const indicators = [
      async () => {
        const url = this.page.url();
        return url.includes('/dashboard') || url.includes('/home') || url.includes('/profile');
      },
      async () => {
        const successMsg = this.page.locator(this.loginSelectors.successMessage);
        return await successMsg.isVisible();
      },
      async () => {
        // Check if login form is no longer visible
        const loginForm = this.page.locator(this.loginSelectors.form);
        return !(await loginForm.isVisible());
      },
    ];

    for (const check of indicators) {
      if (await check()) {
        return true;
      }
    }

    return false;
  }

  /**
   * Wait for successful login
   */
  private async waitForLoginSuccess(): Promise<void> {
    // Wait for either navigation or success message
    await Promise.race([
      this.page.waitForURL(/\/(dashboard|home|profile)/i, { timeout: 10000 }).catch(() => {}),
      this.page.locator(this.loginSelectors.successMessage).waitFor({ state: 'visible', timeout: 10000 }).catch(() => {}),
      this.page.waitForSelector('.user-menu, .user-profile, [aria-label*="User"]', { state: 'visible', timeout: 10000 }).catch(() => {}),
    ]);

    await this.waitForLoaderToDisappear();
  }

  /**
   * Validate login form is displayed correctly
   */
  async validateLoginForm(): Promise<void> {
    await this.assertionAgent.assertVisible(this.loginSelectors.emailInput, { message: 'Email input should be visible' });
    await this.assertionAgent.assertVisible(this.loginSelectors.passwordInput, { message: 'Password input should be visible' });
    await this.assertionAgent.assertVisible(this.loginSelectors.submitButton, { message: 'Submit button should be visible' });
    await this.assertionAgent.assertEnabled(this.loginSelectors.submitButton, { message: 'Submit button should be enabled' });
  }
}