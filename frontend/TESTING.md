# Testing Guide - NextTalk Frontend

This document describes the testing setup and best practices for the NextTalk React frontend.

## Overview

The frontend uses **Vitest** for unit and integration testing, combined with **React Testing Library (RTL)** for component testing. Tests are co-located with source code in `__tests__/` subdirectories within each feature.

## Setup

### Installation

All testing dependencies have been installed:
- `vitest` - Fast unit test framework
- `@vitest/ui` - UI for test results
- `@testing-library/react` - React component testing utilities
- `@testing-library/jest-dom` - Custom matchers for DOM assertions
- `@testing-library/user-event` - User interaction simulation
- `jsdom` - DOM implementation for Node.js

### Configuration Files

- **vitest.config.ts** - Main Vitest configuration with jsdom environment
- **vitest.setup.ts** - Global test setup (mocks, cleanup, etc.)

## Running Tests

```bash
# Run all tests once
npm test

# Run tests in watch mode
npm test -- --watch

# Run tests with UI dashboard
npm run test:ui

# Generate coverage report
npm run test:coverage
```

## Project Structure

Tests are organized in `__tests__/` subdirectories within each feature:

```
src/
├── features/
│   ├── auth/
│   │   ├── __tests__/
│   │   │   ├── LoginForm.test.tsx
│   │   │   ├── RegisterForm.test.tsx
│   │   │   └── useAuth.test.ts
│   │   ├── components/
│   │   ├── hooks/
│   │   ├── api/
│   │   └── store/
│   ├── conversations/
│   │   ├── __tests__/
│   │   │   ├── ConversationList.test.tsx
│   │   │   └── conversations.api.test.ts
│   │   ├── components/
│   │   ├── api/
│   │   └── types/
│   └── friendships/
│       ├── __tests__/
│       │   └── friendships.api.test.ts
│       ├── api/
│       └── types/
├── lib/
│   ├── __tests__/
│   │   ├── token-manager.test.ts
│   │   └── get-api-error-message.test.ts
│   ├── api/
│   ├── auth/
│   └── socket/
└── __tests__/
    ├── test-utils.tsx
    └── mocks/
        ├── handlers.ts
        └── data.ts
```

## Test Utilities

### renderWithProviders

Located in `src/__tests__/test-utils.tsx`, this utility wraps components with Redux Provider and React Router:

```tsx
import { renderWithProviders } from "@/__tests__/test-utils";
import { MyComponent } from "./MyComponent";

it("renders component", () => {
  renderWithProviders(<MyComponent />);
  // Component now has access to Redux store and Router
});
```

With preloaded state:

```tsx
renderWithProviders(<MyComponent />, {
  preloadedState: {
    auth: {
      status: "authenticated",
      user: mockAuthUser(),
    },
  },
});
```

### Mock Data Factories

Located in `src/__tests__/mocks/data.ts`, provides consistent test data:

```tsx
import {
  mockAuthUser,
  mockFriendProfile,
  mockConversation,
  mockConversationMessage,
} from "@/__tests__/mocks/data";

// Use with overrides
const user = mockAuthUser({ username: "testuser" });
const conversation = mockConversation({ id: "conv_123" });
```

## Writing Tests

### Component Tests

Test user interactions and rendering:

```tsx
import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { LoginForm } from "../components/LoginForm";
import { renderWithProviders } from "@/__tests__/test-utils";

describe("LoginForm", () => {
  it("renders email and password inputs", () => {
    renderWithProviders(<LoginForm />);
    
    expect(screen.getByLabelText(/email/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/password/i)).toBeInTheDocument();
  });

  it("submits form with valid data", async () => {
    const user = userEvent.setup();
    renderWithProviders(<LoginForm />);

    await user.type(screen.getByLabelText(/email/i), "test@example.com");
    await user.type(screen.getByLabelText(/password/i), "password123");
    await user.click(screen.getByRole("button", { name: /log in/i }));

    // Assert expected behavior
  });
});
```

### Utility Function Tests

Test pure functions directly:

```tsx
import { describe, it, expect } from "vitest";
import { getApiErrorMessage } from "../api/get-api-error-message";

describe("getApiErrorMessage", () => {
  it("returns error message from API response", () => {
    const error = {
      status: 400,
      data: { message: "Invalid email" },
    };

    expect(getApiErrorMessage(error, "fallback")).toBe("Invalid email");
  });

  it("returns fallback when message is missing", () => {
    const error = { status: 400, data: {} };

    expect(getApiErrorMessage(error, "fallback")).toBe("fallback");
  });
});
```

### Hook Tests

For testing custom hooks, use `renderHook` with a wrapper:

```tsx
import { describe, it, expect } from "vitest";
import { renderHook } from "@testing-library/react";
import { useAuth } from "../hooks/useAuth";
import { renderWithProviders } from "@/__tests__/test-utils";

describe("useAuth", () => {
  it("returns authenticated state", () => {
    const { result } = renderHook(() => useAuth(), {
      wrapper: ({ children }) => renderWithProviders(children),
    });

    expect(result.current.status).toBe("authenticated");
  });
});
```

## Best Practices

### 1. Test Behavior, Not Implementation

```tsx
// ✅ Good - Tests user-visible behavior
it("shows error message when login fails", async () => {
  const user = userEvent.setup();
  renderWithProviders(<LoginForm />);
  
  await user.type(screen.getByLabelText(/email/i), "test@example.com");
  await user.type(screen.getByLabelText(/password/i), "wrong");
  await user.click(screen.getByRole("button", { name: /log in/i }));
  
  expect(screen.getByRole("alert")).toBeInTheDocument();
});

// ❌ Bad - Tests implementation details
it("calls loginMutation with correct payload", async () => {
  // Overly coupled to implementation
});
```

### 2. Use Semantic Queries

```tsx
// ✅ Good - Semantic queries that match user perspective
screen.getByRole("button", { name: /submit/i })
screen.getByLabelText(/email/i)
screen.getByText(/success/i)

// ❌ Avoid - Implementation-dependent queries
screen.getByTestId("submit-btn")
screen.getByClassName("email-input")
```

### 3. Test User Interactions

```tsx
import userEvent from "@testing-library/user-event";

it("handles user input", async () => {
  const user = userEvent.setup();
  renderWithProviders(<MyForm />);
  
  // Use userEvent for realistic interactions
  await user.type(screen.getByLabelText(/name/i), "John");
  await user.click(screen.getByRole("button"));
});
```

### 4. Use Mock Data Factories

```tsx
// ✅ Good - Consistent, overridable test data
const user = mockAuthUser({ username: "alice" });
const conversation = mockConversation({ type: "group" });

// ❌ Bad - Hardcoded test data scattered everywhere
const user = { id: "123", username: "alice", ... };
```

### 5. Test Important Features First

Priority order:
1. **Critical paths** - Auth, conversations, friend requests
2. **Error handling** - API failures, validation errors
3. **State management** - Redux slices, API caching
4. **Utilities** - Pure functions, helpers
5. **Edge cases** - Empty states, loading states

## Coverage Goals

Target coverage by feature:
- **Auth**: 80%+ (critical for app security)
- **Conversations**: 75%+ (core feature)
- **Friendships**: 70%+ (core feature)
- **Utilities**: 90%+ (reusable code)
- **Overall**: 70%+ minimum

## Common Testing Patterns

### Testing Loading States

```tsx
it("shows loading spinner while fetching", () => {
  vi.mocked(useGetConversationsQuery).mockReturnValue({
    data: undefined,
    isLoading: true,
    isError: false,
    refetch: vi.fn(),
  } as any);

  renderWithProviders(<ConversationList currentUserId="user_123" />);
  
  expect(screen.getByRole("status")).toBeInTheDocument();
});
```

### Testing Error States

```tsx
it("shows error message and retry button", () => {
  const mockRefetch = vi.fn();
  vi.mocked(useGetConversationsQuery).mockReturnValue({
    data: undefined,
    isLoading: false,
    isError: true,
    refetch: mockRefetch,
  } as any);

  renderWithProviders(<ConversationList currentUserId="user_123" />);
  
  expect(screen.getByRole("alert")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
});
```

### Testing Empty States

```tsx
it("shows empty state when no conversations exist", () => {
  vi.mocked(useGetConversationsQuery).mockReturnValue({
    data: [],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  } as any);

  renderWithProviders(<ConversationList currentUserId="user_123" />);
  
  expect(screen.getByText(/no conversations yet/i)).toBeInTheDocument();
});
```

## Debugging Tests

### Run Single Test File

```bash
npm test -- src/features/auth/__tests__/LoginForm.test.tsx
```

### Run Tests Matching Pattern

```bash
npm test -- --grep "LoginForm"
```

### Debug in Browser

```bash
npm test -- --inspect-brk
```

Then open `chrome://inspect` in Chrome DevTools.

### Print DOM

```tsx
import { screen } from "@testing-library/react";

it("debug test", () => {
  renderWithProviders(<MyComponent />);
  screen.debug(); // Prints current DOM
});
```

## Mocking Strategies

### Mock API Calls

```tsx
import { vi } from "vitest";
import * as conversationsApi from "../api/conversations.api";

vi.mock("../api/conversations.api");

it("test", () => {
  vi.mocked(conversationsApi.useGetConversationsQuery).mockReturnValue({
    data: [mockConversation()],
    isLoading: false,
    isError: false,
    refetch: vi.fn(),
  } as any);
});
```

### Mock Modules

```tsx
vi.mock("@/lib/socket/socket-client", () => ({
  connectSocket: vi.fn(),
  disconnectSocket: vi.fn(),
}));
```

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [React Testing Library Docs](https://testing-library.com/react)
- [Testing Best Practices](https://kentcdodds.com/blog/common-mistakes-with-react-testing-library)
- [API Reference](../../backend/docs/Api.md)

## Next Steps

1. Increase test coverage for critical features
2. Add integration tests for complex user flows
3. Set up CI/CD pipeline to run tests on every commit
4. Add visual regression testing for UI components
5. Document API mocking strategy for backend integration
