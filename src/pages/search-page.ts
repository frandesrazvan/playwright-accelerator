import { Page } from '@playwright/test';
import { BasePage } from './base-page';

/**
 * Search Page Object
 * 
 * Demonstrates:
 * - Search functionality
 * - Filters and facets
 * - Results handling
 * - Pagination
 * - Auto-suggestions
 */

export class SearchPage extends BasePage {
  private searchSelectors = {
    searchInput: '[type="search"], #search, .search-input, [aria-label*="Search"]',
    searchButton: 'button[type="submit"], .search-button, [aria-label*="Search button"]',
    clearButton: '.clear-search, [aria-label*="Clear"]',
    
    // Results
    resultsList: '.search-results, .results-list, [role="list"]',
    resultItem: '.search-result, .result-item, [role="listitem"]',
    resultTitle: '.result-title, h3, h2',
    resultDescription: '.result-description, .description, p',
    resultLink: 'a[href]',
    noResults: '.no-results, .empty-state',
    resultCount: '.result-count, .results-summary',
    
    // Filters
    filterPanel: '.filters, .filter-panel, aside',
    filterCategory: '[data-filter="category"], .filter-category',
    filterPrice: '[data-filter="price"], .filter-price',
    filterRating: '[data-filter="rating"], .filter-rating',
    applyFilters: '.apply-filters, button[type="submit"]',
    clearFilters: '.clear-filters, .reset-filters',
    
    // Sorting
    sortDropdown: 'select[name="sort"], .sort-dropdown',
    sortOptions: 'option',
    
    // Pagination
    pagination: '.pagination, nav[aria-label*="Pagination"]',
    nextPage: '.next-page, [aria-label*="Next"]',
    prevPage: '.prev-page, [aria-label*="Previous"]',
    pageNumber: '.page-number, [aria-label*="Page"]',
    
    // Auto-suggestions
    suggestions: '.suggestions, .autocomplete, [role="listbox"]',
    suggestionItem: '.suggestion-item, [role="option"]',
  };

  constructor(page: Page) {
    super(page);
  }

  getUrlPattern(): RegExp {
    return /\/(search|results|find)/i;
  }

  protected getDefaultPath(): string {
    return '/search';
  }

  async waitForReady(): Promise<void> {
    await this.page.waitForSelector(this.searchSelectors.searchInput, { state: 'visible' });
    await this.waitForLoaderToDisappear();
  }

  /**
   * Perform a search
   */
  async search(query: string, pressEnter: boolean = false): Promise<void> {
    console.log(`🔍 Searching for: "${query}"`);

    // Clear existing search
    await this.clearSearch();

    // Type search query
    await this.interactionAgent.type(this.searchSelectors.searchInput, query, { delay: 50 });

    if (pressEnter) {
      await this.interactionAgent.pressKey('Enter');
    } else {
      await this.interactionAgent.click(this.searchSelectors.searchButton);
    }

    // Wait for results
    await this.waitForSearchResults();
  }

  /**
   * Quick search without clearing
   */
  async quickSearch(query: string): Promise<void> {
    await this.interactionAgent.fill(this.searchSelectors.searchInput, query);
    await this.interactionAgent.pressKey('Enter');
    await this.waitForSearchResults();
  }

  /**
   * Clear search input
   */
  async clearSearch(): Promise<void> {
    const clearButton = this.page.locator(this.searchSelectors.clearButton);
    
    if (await clearButton.isVisible()) {
      await clearButton.click();
    } else {
      await this.interactionAgent.fill(this.searchSelectors.searchInput, '');
    }
  }

  /**
   * Get search results
   */
  async getResults(): Promise<Array<{
    title: string;
    description: string;
    url: string;
  }>> {
    const results = [];
    const items = this.page.locator(this.searchSelectors.resultItem);
    const count = await items.count();

    for (let i = 0; i < count; i++) {
      const item = items.nth(i);
      
      const title = await item.locator(this.searchSelectors.resultTitle).textContent() || '';
      const description = await item.locator(this.searchSelectors.resultDescription).textContent() || '';
      const url = await item.locator(this.searchSelectors.resultLink).getAttribute('href') || '';

      results.push({
        title: title.trim(),
        description: description.trim(),
        url,
      });
    }

    return results;
  }

  /**
   * Get result count
   */
  async getResultCount(): Promise<number> {
    const countText = await this.page.locator(this.searchSelectors.resultCount).textContent() || '';
    const match = countText.match(/(\d+)/);
    return match ? parseInt(match[1]) : 0;
  }

  /**
   * Check if no results found
   */
  async hasNoResults(): Promise<boolean> {
    return await this.page.locator(this.searchSelectors.noResults).isVisible();
  }

  /**
   * Click on search result by index
   */
  async clickResult(index: number): Promise<void> {
    const result = this.page.locator(this.searchSelectors.resultItem).nth(index);
    const link = result.locator(this.searchSelectors.resultLink);
    
    await link.click();
    await this.page.waitForLoadState('domcontentloaded');
  }

  /**
   * Apply filters
   */
  async applyFilter(filterType: 'category' | 'price' | 'rating', value: string): Promise<void> {
    console.log(`🎯 Applying filter: ${filterType} = ${value}`);

    const filterSelectors = {
      category: this.searchSelectors.filterCategory,
      price: this.searchSelectors.filterPrice,
      rating: this.searchSelectors.filterRating,
    };

    // Find and click/select filter
    const filterElement = this.page.locator(filterSelectors[filterType]);
    
    // Check if it's a checkbox, radio, or select
    const tagName = await filterElement.evaluate(el => el.tagName.toLowerCase());
    
    if (tagName === 'select') {
      await filterElement.selectOption(value);
    } else if (tagName === 'input') {
      const type = await filterElement.getAttribute('type');
      if (type === 'checkbox' || type === 'radio') {
        await filterElement.check();
      } else {
        await filterElement.fill(value);
      }
    } else {
      // Assume it's a clickable element with the value as text
      await this.page.locator(`${filterSelectors[filterType]} >> text="${value}"`).click();
    }

    // Apply filters
    await this.interactionAgent.click(this.searchSelectors.applyFilters);
    await this.waitForSearchResults();
  }

  /**
   * Clear all filters
   */
  async clearAllFilters(): Promise<void> {
    await this.interactionAgent.click(this.searchSelectors.clearFilters);
    await this.waitForSearchResults();
  }

  /**
   * Sort results
   */
  async sortBy(option: string): Promise<void> {
    console.log(`📊 Sorting by: ${option}`);
    
    await this.interactionAgent.selectOption(this.searchSelectors.sortDropdown, option);
    await this.waitForSearchResults();
  }

  /**
   * Navigate to next page
   */
  async goToNextPage(): Promise<void> {
    await this.interactionAgent.click(this.searchSelectors.nextPage);
    await this.waitForSearchResults();
  }

  /**
   * Navigate to previous page
   */
  async goToPreviousPage(): Promise<void> {
    await this.interactionAgent.click(this.searchSelectors.prevPage);
    await this.waitForSearchResults();
  }

  /**
   * Navigate to specific page
   */
  async goToPage(pageNumber: number): Promise<void> {
    await this.interactionAgent.click(`${this.searchSelectors.pageNumber} >> text="${pageNumber}"`);
    await this.waitForSearchResults();
  }

  /**
   * Get auto-suggestions
   */
  async getAutoSuggestions(): Promise<string[]> {
    // Wait for suggestions to appear
    await this.page.locator(this.searchSelectors.suggestions).waitFor({ state: 'visible', timeout: 3000 });

    const suggestions = [];
    const items = this.page.locator(this.searchSelectors.suggestionItem);
    const count = await items.count();

    for (let i = 0; i < count; i++) {
      const text = await items.nth(i).textContent();
      if (text) suggestions.push(text.trim());
    }

    return suggestions;
  }

  /**
   * Select auto-suggestion
   */
  async selectSuggestion(index: number): Promise<void> {
    const suggestion = this.page.locator(this.searchSelectors.suggestionItem).nth(index);
    await suggestion.click();
    await this.waitForSearchResults();
  }

  /**
   * Wait for search results to load
   */
  private async waitForSearchResults(): Promise<void> {
    await Promise.race([
      this.page.locator(this.searchSelectors.resultsList).waitFor({ state: 'visible', timeout: 10000 }),
      this.page.locator(this.searchSelectors.noResults).waitFor({ state: 'visible', timeout: 10000 }),
    ]);

    await this.waitForLoaderToDisappear();
    await this.page.waitForLoadState('networkidle');
  }

  /**
   * Validate search functionality
   */
  async validateSearchFunctionality(): Promise<void> {
    // Test empty search
    await this.search('');
    await this.assertionAgent.assertVisible(this.searchSelectors.noResults, { 
      soft: true, 
      message: 'Should show no results for empty search' 
    });

    // Test valid search
    await this.search('test');
    const results = await this.getResults();
    
    if (results.length > 0) {
      await this.assertionAgent.assertVisible(this.searchSelectors.resultsList, { 
        soft: true, 
        message: 'Should show results list' 
      });
    }

    // Test special characters
    await this.search('!@#$%^&*()');
    // Should handle gracefully without errors
  }
}