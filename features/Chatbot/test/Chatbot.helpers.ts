
export const createMock = <T>(shape: Record<string, unknown>): T =>
    shape as unknown as T;
