import { test, expect } from '@fixtures/test-fixtures';
import { LoginPage } from '@pages/login-page';
import { SearchPage } from '@pages/search-page';

/**
 * Page Objects with Agents Demo
 * 
 * Shows how page objects work with agents for cleaner tests
 */

test.describe('Page Objects with Agents', () => {
  
  test('Login Page - Multiple Authentication Methods', async ({ page, dataGenerator }) => {
    const loginPage = new LoginPage(page);
    
    // Navigate to login page
    await loginPage.navigate();
    
    // Validate form is displayed
    await loginPage.validateLoginForm();
    
    // Test with generated credentials
    const testUser = {
      email: dataGenerator.uniqueEmail(),
      password: dataGenerator.password(12, true),
    };

    // Attempt login (will fail with fake credentials on real site)
    try {
      await loginPage.login(testUser.email, testUser.password);
    } catch (error) {
      // Expected to fail with test credentials
      const errorMessage = await loginPage.getLoginError();
      console.log('Expected error:', errorMessage);
    }

    // Test forgot password flow
    await loginPage.clickForgotPassword();
    expect(page.url()).toMatch(/forgot|reset/i);
  });

  test('Search Page - Advanced Search Features', async ({ page }) => {
    const searchPage = new SearchPage(page);
    
    // Navigate to search
    await searchPage.navigate();
    
    // Test basic search
    await searchPage.search('playwright');
    
    const results = await searchPage.getResults();
    console.log(`Found ${results.length} results`);
    
    if (results.length > 0) {
      // Test result interaction
      await searchPage.clickResult(0);
      
      // Go back to results
      await page.goBack();
      
      // Test filters
      await searchPage.applyFilter('category', 'Documentation');
      
      // Test sorting
      await searchPage.sortBy('relevance');
      
      // Test pagination if available
      const resultCount = await searchPage.getResultCount();
      if (resultCount > 10) {
        await searchPage.goToNextPage();
        await searchPage.goToPreviousPage();
      }
      
      // Clear filters
      await searchPage.clearAllFilters();
    }
    
    // Test no results scenario
    await searchPage.search('xyzabc123nonexistent');
    const hasNoResults = await searchPage.hasNoResults();
    expect(hasNoResults).toBeTruthy();
  });

  test('Complete User Journey with Page Objects', async ({ page, dataGenerator }) => {
    const loginPage = new LoginPage(page);
    const searchPage = new SearchPage(page);
    
    // Step 1: Login (using a demo site that doesn't require real auth)
    await page.goto('https://demo.playwright.dev/todomvc');
    
    // Step 2: Perform search-like functionality (filtering todos)
    const todoInput = page.locator('.new-todo');
    
    // Add items that we can search/filter
    const items = [
      'Buy groceries',
      'Walk the dog',
      'Write documentation',
      'Review code',
      'Deploy application',
    ];
    
    for (const item of items) {
      await todoInput.fill(item);
      await todoInput.press('Enter');
    }
    
    // Step 3: Filter items (similar to search)
    await page.click('a[href="#/active"]');
    let visibleItems = await page.locator('.todo-list li').count();
    expect(visibleItems).toBe(items.length);
    
    // Complete some items
    await page.click('.todo-list li:first-child .toggle');
    await page.click('.todo-list li:nth-child(2) .toggle');
    
    // Filter completed
    await page.click('a[href="#/completed"]');
    visibleItems = await page.locator('.todo-list li').count();
    expect(visibleItems).toBe(2);
    
    // Clear completed
    await page.click('.clear-completed');
    
    // Verify cleared
    await page.click('a[href="#/"]');
    const remainingItems = await page.locator('.todo-list li').count();
    expect(remainingItems).toBe(items.length - 2);
  });
});