import { vi } from "vitest";

/**
 * Mock handlers for common API responses and utilities.
 * These are used across tests to mock API calls, token management, and socket connections.
 */

// Mock token manager
export const mockTokenManager = {
  getAccessToken: vi.fn(() => "mock-access-token"),
  setAccessToken: vi.fn(),
};

// Mock socket client
export const mockSocketClient = {
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
  getSocket: vi.fn(() => ({
    on: vi.fn(),
    off: vi.fn(),
    emit: vi.fn(),
    disconnect: vi.fn(),
  })),
};

// Mock API error response
export const mockApiError = (message: string, status: number = 400) => ({
  status,
  data: {
    success: false,
    message,
  },
});

// Mock successful API response
export const mockApiSuccess = <T,>(data: T, message?: string) => ({
  status: 200,
  data: {
    success: true,
    data,
    message,
  },
});

// Mock paginated API response
export const mockApiPaginatedSuccess = <T,>(
  data: T[],
  pagination: { page: number; limit: number; total: number; totalPages: number },
  message?: string,
) => ({
  status: 200,
  data: {
    success: true,
    data,
    pagination,
    message,
  },
});
