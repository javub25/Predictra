import { configDefaults, defineConfig } from "vitest/config";

const PLAYWRIGHT_TEST_FILES = ["app/api/image/**/*.test.ts"];

export default defineConfig({
    resolve: {
        tsconfigPaths: true,
    },
    test: {
        exclude: [...configDefaults.exclude, ...PLAYWRIGHT_TEST_FILES],
    },
});
