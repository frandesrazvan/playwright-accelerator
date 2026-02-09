export interface EnvironmentConfig {
  name: string;
  baseUrl: string;
  apiUrl: string;
  timeout: number;
  retries: number;
}

const environments: Record<string, EnvironmentConfig> = {
  local: {
    name: 'local',
    baseUrl: 'http://localhost:3000',
    apiUrl: 'http://localhost:3001/api',
    timeout: 30000,
    retries: 0,
  },
  dev: {
    name: 'development',
    baseUrl: 'https://dev.example.com',
    apiUrl: 'https://api.dev.example.com',
    timeout: 30000,
    retries: 1,
  },
  staging: {
    name: 'staging',
    baseUrl: 'https://staging.example.com',
    apiUrl: 'https://api.staging.example.com',
    timeout: 45000,
    retries: 2,
  },
  production: {
    name: 'production',
    baseUrl: 'https://www.example.com',
    apiUrl: 'https://api.example.com',
    timeout: 60000,
    retries: 2,
  },
};

export function getEnvironment(): EnvironmentConfig {
  const env = process.env.TEST_ENV || 'local';
  const config = environments[env];
  
  if (!config) {
    throw new Error(`Unknown environment: ${env}. Available: ${Object.keys(environments).join(', ')}`);
  }
  
  return config;
}

export const ENV = getEnvironment();