import { test as base, Page, BrowserContext } from '@playwright/test';
import { 
  NavigationAgent, 
  FormAgent, 
  InteractionAgent, 
  AssertionAgent 
} from '@agents/index';
import { ApiHelper } from '@utils/api-helper';
import { DataGenerator } from '@utils/data-generator';
import { TestReporter } from '@utils/test-reporter';

/**
 * Custom Test Fixtures
 * 
 * Extends Playwright's base test with:
 * - Pre-configured agents
 * - Utility helpers
 * - Test data generators
 * - Custom reporters
 */

export interface TestFixtures {
  // Agents
  navigationAgent: NavigationAgent;
  formAgent: FormAgent;
  interactionAgent: InteractionAgent;
  assertionAgent: AssertionAgent;
  
  // Utilities
  apiHelper: ApiHelper;
  dataGenerator: DataGenerator;
  testReporter: TestReporter;
  
  // Enhanced page with auto-waiting
  autoPage: Page;
  
  // Test data
  testUser: {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
  };
}

export const test = base.extend<TestFixtures>({
  // Navigation Agent fixture
  navigationAgent: async ({ page }, use) => {
    const agent = new NavigationAgent(page, { verbose: true });
    await use(agent);
  },

  // Form Agent fixture
  formAgent: async ({ page }, use) => {
    const agent = new FormAgent(page, { verbose: true });
    await use(agent);
  },

  // Interaction Agent fixture
  interactionAgent: async ({ page }, use) => {
    const agent = new InteractionAgent(page, { verbose: true });
    await use(agent);
  },

  // Assertion Agent fixture
  assertionAgent: async ({ page }, use) => {
    const agent = new AssertionAgent(page, { verbose: true });
    await use(agent);
    // Verify soft assertions after test
    await agent.verifySoftAssertions();
  },

  // API Helper fixture
  apiHelper: async ({ request }, use) => {
    const helper = new ApiHelper(request);
    await use(helper);
  },

  // Data Generator fixture
  dataGenerator: async ({}, use) => {
    const generator = new DataGenerator();
    await use(generator);
  },

  // Test Reporter fixture
  testReporter: async ({ page }, use) => {
    const reporter = new TestReporter(page);
    await reporter.startTest();
    await use(reporter);
    await reporter.endTest();
  },

  // Auto-waiting page
  autoPage: async ({ page }, use) => {
    // Set default timeouts
    page.setDefaultTimeout(30000);
    page.setDefaultNavigationTimeout(30000);

    // Add request/response listeners
    page.on('request', request => {
      console.log(`>> Request: ${request.method()} ${request.url()}`);
    });

    page.on('response', response => {
      if (response.status() >= 400) {
        console.log(`<< Response Error: ${response.status()} ${response.url()}`);
      }
    });

    await use(page);
  },

  // Test user data
  testUser: async ({ dataGenerator }, use) => {
    const user = {
      email: dataGenerator.email(),
      password: dataGenerator.password(),
      firstName: dataGenerator.firstName(),
      lastName: dataGenerator.lastName(),
    };
    await use(user);
  },
});

export { expect } from '@playwright/test';