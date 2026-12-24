import { defineConfig } from '@playwright/test';

export const PLAYWRIGHT_TEST_FILES = ['app/api/image/**/*.test.ts'];

const BASE_URL = 'http://localhost:3000';

export default defineConfig({
    testDir: '.',
    testMatch: PLAYWRIGHT_TEST_FILES,
    timeout: 60_000,
    use: {
        baseURL: BASE_URL,
    },
    webServer: {
        command: 'npm run dev',
        url: BASE_URL,
        reuseExistingServer: true,
        timeout: 120_000,
    },
});
