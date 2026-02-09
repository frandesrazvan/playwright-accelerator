import { test, expect } from '@fixtures/test-fixtures';
import { LoginPage } from '@pages/login-page';
import { SearchPage } from '@pages/search-page';

/**
 * Agents Framework Demo Tests
 * 
 * Showcases the capabilities of the agent-based testing approach
 */

test.describe('Playwright Agents Framework Demo', () => {
  test.beforeEach(async ({ page }) => {
    console.log('🚀 Starting agent-based test');
  });

  test('Navigation Agent - Smart Navigation with Retry', async ({ page, navigationAgent, testReporter }) => {
    await testReporter.startTest('navigation-agent-demo');

    // Test 1: Navigate with automatic retries on failure
    const result = await navigationAgent.execute('https://example.com');
    expect(result.success).toBeTruthy();
    expect(result.data?.finalUrl).toContain('example.com');

    // Test 2: Navigate with URL validation
    await navigationAgent.execute('https://playwright.dev', {
      expectedUrlPattern: /playwright\.dev/,
      validateUrl: true,
    });

    // Test 3: Handle redirects
    const redirectResult = await navigationAgent.execute('http://google.com'); // Redirects to https
    expect(redirectResult.data?.finalUrl).toContain('https://');

    // Test 4: Navigation with different wait strategies
    await navigationAgent.execute('https://example.com', {
      waitUntil: 'networkidle',
    });

    // Capture metrics
    await testReporter.capturePerformanceMetrics();
    await testReporter.captureScreenshot('navigation-complete');
  });

  test('Form Agent - Intelligent Form Handling', async ({ page, formAgent, dataGenerator, navigationAgent }) => {
    // Navigate to a form page (using a real test site)
    await navigationAgent.execute('https://www.saucedemo.com');

    // Generate test data
    const testData = {
      username: 'standard_user',
      password: 'secret_sauce',
    };

    // Use Form Agent to fill and submit
    const fillResult = await formAgent.execute('#login_button_container', [
      {
        name: 'user-name',
        value: testData.username,
      },
      {
        name: 'password',
        value: testData.password,
      },
    ]);

    expect(fillResult.success).toBeTruthy();
    expect(fillResult.data?.fieldsFilledCount).toBe(2);

    // Submit form
    const submitResult = await formAgent.submitForm('#login_button_container', '#login-button');
    expect(submitResult.success).toBeTruthy();
    expect(submitResult.data?.errors).toHaveLength(0);
  });

  test('Interaction Agent - Complex User Interactions', async ({ page, interactionAgent, navigationAgent }) => {
    await navigationAgent.execute('https://demo.playwright.dev/todomvc');

    // Test multiple selector strategies
    const selectors = [
      '.new-todo',
      '[placeholder="What needs to be done?"]',
      'input.new-todo',
    ];

    // Smart element finding with fallbacks
    await interactionAgent.type(selectors[0], 'Buy groceries', { delay: 50 });
    await interactionAgent.pressKey('Enter');

    await interactionAgent.type(selectors[0], 'Walk the dog', { delay: 50 });
    await interactionAgent.pressKey('Enter');

    // Complex interactions
    await interactionAgent.doubleClick('.todo-list li:first-child label');
    
    // Hover effects
    await interactionAgent.hover('.todo-list li:first-child');
    
    // Check/uncheck
    await interactionAgent.setChecked('.todo-list li:first-child .toggle', true);
  });

  test('Assertion Agent - Intelligent Assertions with Soft Mode', async ({ 
    page, 
    assertionAgent, 
    navigationAgent 
  }) => {
    await navigationAgent.execute('https://example.com');

    // Soft assertions - continue even if some fail
    await assertionAgent.assertTitle(/Example Domain/i, { soft: true });
    await assertionAgent.assertVisible('h1', { soft: true });
    await assertionAgent.assertText('h1', 'Example Domain', { soft: true });
    await assertionAgent.assertUrl(/example\.com/, { soft: true });

    // Multiple assertions
    await assertionAgent.assertCount('p', 2, { soft: true });
    await assertionAgent.assertAttribute('a', 'href', /iana\.org/, { soft: true });

    // Get all soft assertion results
    const results = assertionAgent.getSoftAssertionResults();
    console.log(`Assertions passed: ${results.filter(r => r.passed).length}/${results.length}`);
  });

  test('Combined Agents - Real-world E2E Scenario', async ({ 
    page,
    navigationAgent,
    formAgent,
    interactionAgent,
    assertionAgent,
    dataGenerator,
    testReporter,
  }) => {
    await testReporter.startTest('combined-agents-e2e');

    // Step 1: Navigate to application
    console.log('Step 1: Navigation');
    await navigationAgent.execute('https://demo.playwright.dev/todomvc/#/');

    // Step 2: Add multiple todo items
    console.log('Step 2: Adding todos');
    const todos = [
      'Write test cases',
      'Review pull requests',
      'Update documentation',
      'Deploy to staging',
    ];

    for (const todo of todos) {
      await interactionAgent.type('.new-todo', todo);
      await interactionAgent.pressKey('Enter');
    }

    // Step 3: Verify todos were added
    console.log('Step 3: Verification');
    await assertionAgent.assertCount('.todo-list li', todos.length);

    // Step 4: Complete some todos
    console.log('Step 4: Completing todos');
    await interactionAgent.click('.todo-list li:nth-child(1) .toggle');
    await interactionAgent.click('.todo-list li:nth-child(3) .toggle');

    // Step 5: Filter todos
    console.log('Step 5: Filtering');
    await interactionAgent.click('a[href="#/active"]');
    await assertionAgent.assertCount('.todo-list li', 2);

    await interactionAgent.click('a[href="#/completed"]');
    await assertionAgent.assertCount('.todo-list li', 2);

    // Step 6: Clear completed
    console.log('Step 6: Clearing completed');
    await interactionAgent.click('.clear-completed');
    await assertionAgent.assertCount('.todo-list li', 0);

    // Capture final state
    await testReporter.captureScreenshot('test-complete');
    await testReporter.capturePerformanceMetrics();
  });

  test('Error Recovery - Agent Self-Healing', async ({ page, interactionAgent, navigationAgent }) => {
    await navigationAgent.execute('https://demo.playwright.dev/todomvc');

    // Test agent's ability to recover from errors
    // Try multiple selectors until one works
    const possibleSelectors = [
      '.wrong-selector',           // Will fail
      '#non-existent',             // Will fail
      '.new-todo',                 // Should work
    ];

    // Agent will try each selector with retry logic
    const result = await interactionAgent.click(possibleSelectors);
    
    // Even though first two selectors failed, agent should succeed
    expect(result.success).toBeTruthy();
    
    // Check retry count to verify it tried multiple times
    console.log(`Agent succeeded after ${result.retryCount} retries`);
  });

  test('Performance Testing with Agents', async ({ page, navigationAgent, testReporter }) => {
    await testReporter.startTest('performance-test');

    // Measure page load performance
    const startTime = Date.now();
    
    await navigationAgent.execute('https://playwright.dev');
    
    const loadTime = Date.now() - startTime;
    testReporter.addMetric('pageLoadTime', loadTime);

    // Capture detailed performance metrics
    await testReporter.capturePerformanceMetrics();
    await testReporter.captureNetworkMetrics();

    // Assert performance thresholds
    expect(loadTime).toBeLessThan(5000); // Page should load within 5 seconds

    // Generate performance report
    await testReporter.generateHtmlReport();
  });

  test('Visual Testing with Assertion Agent', async ({ page, assertionAgent, navigationAgent }) => {
    await navigationAgent.execute('https://example.com');

    // Take baseline screenshot
    await assertionAgent.assertScreenshot('example-homepage', {
      fullPage: true,
      mask: ['.dynamic-content'], // Mask dynamic elements
    });

    // Navigate to another page and compare
    await navigationAgent.execute('https://playwright.dev');
    
    await assertionAgent.assertScreenshot('playwright-homepage', {
      fullPage: false, // Just viewport
    });
  });

  test('API Testing with Agents', async ({ apiHelper }) => {
    // Test API health check
    const isHealthy = await apiHelper.waitForHealth('https://jsonplaceholder.typicode.com/posts/1');
    expect(isHealthy).toBeTruthy();

    // GET request
    const getResponse = await apiHelper.get('https://jsonplaceholder.typicode.com/posts/1');
    expect(getResponse.status).toBe(200);
    expect(getResponse.data).toHaveProperty('id');

    // POST request
    const postData = {
      title: 'Test Post',
      body: 'This is a test post created by agents',
      userId: 1,
    };

    const postResponse = await apiHelper.post(
      'https://jsonplaceholder.typicode.com/posts',
      postData
    );
    expect(postResponse.status).toBe(201);
    expect(postResponse.data).toMatchObject(postData);

    // PUT request
    const updateData = { ...postData, title: 'Updated Post' };
    const putResponse = await apiHelper.put(
      'https://jsonplaceholder.typicode.com/posts/1',
      updateData
    );
    expect(putResponse.status).toBe(200);

    // DELETE request
    const deleteResponse = await apiHelper.delete('https://jsonplaceholder.typicode.com/posts/1');
    expect(deleteResponse.status).toBe(200);
  });
});