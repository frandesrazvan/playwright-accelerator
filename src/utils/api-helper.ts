import { APIRequestContext, APIResponse } from '@playwright/test';

/**
 * API Helper Utility
 * 
 * Simplifies API testing with:
 * - Request builders
 * - Response validators
 * - Authentication handling
 * - Request/Response logging
 */

export interface ApiRequestOptions {
  headers?: Record<string, string>;
  params?: Record<string, string>;
  timeout?: number;
}

export interface ApiResponse<T = any> {
  status: number;
  data: T;
  headers: Record<string, string>;
  duration: number;
}

export class ApiHelper {
  private request: APIRequestContext;
  private baseHeaders: Record<string, string>;
  private authToken?: string;

  constructor(request: APIRequestContext) {
    this.request = request;
    this.baseHeaders = {
      'Content-Type': 'application/json',
      'Accept': 'application/json',
    };
  }

  /**
   * Set authentication token
   */
  setAuthToken(token: string): void {
    this.authToken = token;
    this.baseHeaders['Authorization'] = `Bearer ${token}`;
  }

  /**
   * GET request
   */
  async get<T = any>(
    url: string,
    options: ApiRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const startTime = Date.now();

    const response = await this.request.get(url, {
      headers: { ...this.baseHeaders, ...options.headers },
      params: options.params,
      timeout: options.timeout,
    });

    return this.processResponse<T>(response, startTime);
  }

  /**
   * POST request
   */
  async post<T = any>(
    url: string,
    data?: any,
    options: ApiRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const startTime = Date.now();

    const response = await this.request.post(url, {
      headers: { ...this.baseHeaders, ...options.headers },
      data,
      params: options.params,
      timeout: options.timeout,
    });

    return this.processResponse<T>(response, startTime);
  }

  /**
   * PUT request
   */
  async put<T = any>(
    url: string,
    data?: any,
    options: ApiRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const startTime = Date.now();

    const response = await this.request.put(url, {
      headers: { ...this.baseHeaders, ...options.headers },
      data,
      params: options.params,
      timeout: options.timeout,
    });

    return this.processResponse<T>(response, startTime);
  }

  /**
   * DELETE request
   */
  async delete<T = any>(
    url: string,
    options: ApiRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const startTime = Date.now();

    const response = await this.request.delete(url, {
      headers: { ...this.baseHeaders, ...options.headers },
      params: options.params,
      timeout: options.timeout,
    });

    return this.processResponse<T>(response, startTime);
  }

  /**
   * PATCH request
   */
  async patch<T = any>(
    url: string,
    data?: any,
    options: ApiRequestOptions = {}
  ): Promise<ApiResponse<T>> {
    const startTime = Date.now();

    const response = await this.request.patch(url, {
      headers: { ...this.baseHeaders, ...options.headers },
      data,
      params: options.params,
      timeout: options.timeout,
    });

    return this.processResponse<T>(response, startTime);
  }

  /**
   * Process API response
   */
  private async processResponse<T>(
    response: APIResponse,
    startTime: number
  ): Promise<ApiResponse<T>> {
    const duration = Date.now() - startTime;
    
    // Log response
    console.log(`API Response: ${response.status()} ${response.url()} (${duration}ms)`);

    // Parse response body
    let data: T;
    const contentType = response.headers()['content-type'];
    
    if (contentType?.includes('application/json')) {
      data = await response.json();
    } else {
      data = (await response.text()) as unknown as T;
    }

    // Check for errors
    if (!response.ok()) {
      console.error(`API Error: ${response.status()} ${response.statusText()}`);
      console.error('Response:', data);
    }

    return {
      status: response.status(),
      data,
      headers: response.headers(),
      duration,
    };
  }

  /**
   * Wait for API to be healthy
   */
  async waitForHealth(
    healthUrl: string,
    maxAttempts: number = 10,
    delay: number = 2000
  ): Promise<boolean> {
    for (let i = 0; i < maxAttempts; i++) {
      try {
        const response = await this.get(healthUrl, { timeout: 5000 });
        if (response.status === 200) {
          console.log('✅ API is healthy');
          return true;
        }
      } catch (error) {
        console.log(`Health check attempt ${i + 1}/${maxAttempts} failed`);
      }
      
      if (i < maxAttempts - 1) {
        await new Promise(resolve => setTimeout(resolve, delay));
      }
    }

    console.error('❌ API health check failed');
    return false;
  }

  /**
   * Create a mock server response
   */
  async mockResponse(
    url: string,
    response: { status: number; body: any }
  ): Promise<void> {
    // This would integrate with Playwright's route handling
    console.log(`Mocking ${url} with status ${response.status}`);
  }
}