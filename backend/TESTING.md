# Backend Testing Guide

## Overview

This backend uses **Vitest** + **Supertest** for comprehensive testing with high coverage. Tests are organized by feature in `__tests__/` subdirectories, following best practices for unit and integration testing.

### Test Statistics
- **Total Tests**: 170 passing
- **Test Files**: 11
- **Coverage Target**: 80% lines/statements/functions, 70% branches
- **Test Duration**: ~8 seconds

## Architecture

### Directory Structure
```
src/
├── __tests__/
│   ├── setup.ts                          # Global test lifecycle (DB connect/cleanup)
│   ├── test-app.ts                       # Shared Express app instance
│   └── helpers/
│       ├── auth.helper.ts                # Test user creation, token signing
│       └── mock-storage-provider.ts      # Mocked GCS provider
├── features/
│   ├── auth/__tests__/
│   │   ├── auth.service.unit.test.ts     # Service logic in isolation
│   │   └── auth.integration.test.ts      # Full HTTP routes
│   ├── users/__tests__/
│   │   ├── user.service.unit.test.ts
│   │   └── user.integration.test.ts
│   ├── friendships/__tests__/
│   │   └── friendship.integration.test.ts
│   ├── conversations/__tests__/
│   │   └── conversation.integration.test.ts
│   ├── messages/__tests__/
│   │   └── message.integration.test.ts
│   ├── media/__tests__/
│   │   └── media.integration.test.ts
│   ├── health/__tests__/
│   │   └── health.integration.test.ts
│   └── ...
└── middleware/__tests__/
    ├── require-auth.unit.test.ts
    └── validate-request.unit.test.ts
```

## Running Tests

### Commands
```bash
# Run all tests
npm test

# Watch mode (re-run on file changes)
npm run test:watch

# Run only unit tests
npm run test:unit

# Run only integration tests
npm run test:integration

# Generate coverage report
npm run test:coverage
```

### Environment Setup

Tests require a **local MongoDB instance** running on `mongodb://127.0.0.1:27017/nexttalk_test`.

**Setup:**
```bash
# macOS with Homebrew
brew install mongodb-community
brew services start mongodb-community

# Or use Docker
docker run -d -p 27017:27017 --name mongodb mongo:latest
```

The test database name **must contain "test"** to prevent accidental data loss (safety guard in `setup.ts`).

## Test Patterns

### Unit Tests (Services/Utils)

Unit tests isolate business logic by mocking dependencies:

```typescript
import { describe, it, expect, beforeEach, vi } from "vitest";
import { userService } from "@features/users/user.service.js";
import { userRepository } from "@features/users/user.repository.js";

vi.mock("@features/users/user.repository.js");

describe("UserService (unit)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("should return user by id", async () => {
    const mockUser = { id: "user-123", username: "testuser" };
    vi.mocked(userRepository.findById).mockResolvedValueOnce(mockUser as any);

    const result = await userService.getMe("user-123");

    expect(result).toEqual(mockUser);
    expect(userRepository.findById).toHaveBeenCalledWith("user-123");
  });
});
```

**Key patterns:**
- Mock external dependencies with `vi.mock()`
- Use `vi.mocked()` to type-safely access mocks
- Test error cases, edge cases, and happy paths
- Clear mocks between tests with `beforeEach`

### Integration Tests (Routes)

Integration tests exercise full HTTP request/response cycles through real middleware and database:

```typescript
import { describe, it, expect } from "vitest";
import request from "supertest";
import { app } from "@/__tests__/test-app.js";
import { createTestUser, authHeader } from "@/__tests__/helpers/auth.helper.js";

describe("User Routes (integration)", () => {
  it("should return authenticated user profile", async () => {
    const { user, accessToken } = await createTestUser({
      firstName: "John",
      lastName: "Doe"
    });

    const res = await request(app)
      .get("/api/v1/users/me")
      .set(authHeader(accessToken));

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.user.firstName).toBe("John");
  });

  it("should reject unauthenticated request", async () => {
    const res = await request(app).get("/api/v1/users/me");

    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
  });
});
```

**Key patterns:**
- Use `createTestUser()` to create real database fixtures
- Use `authHeader(token)` to set Bearer token
- Test both success and error paths
- Verify status codes, response shape, and data integrity
- Each test is isolated (creates its own fixtures)

## Test Helpers

### `createTestUser(options?)`

Creates a real user in the test database and returns user + access token:

```typescript
const { user, accessToken, plainPassword } = await createTestUser({
  username: "john_doe",
  email: "john@example.com",
  password: "Password123",
  role: "user",
  firstName: "John",
  lastName: "Doe",
  allowMessageFromNonFriends: false
});

// Use in requests:
const res = await request(app)
  .get("/api/v1/users/me")
  .set(authHeader(accessToken));
```

### `authHeader(token)`

Creates an Authorization header for Supertest:

```typescript
const res = await request(app)
  .get("/api/v1/users/me")
  .set(authHeader(accessToken));
```

### `generateNonExistentId()`

Generates a valid MongoDB ObjectId that doesn't exist in the database (for testing 404 errors):

```typescript
const res = await request(app)
  .get(`/api/v1/users/${generateNonExistentId()}`)
  .set(authHeader(accessToken));

expect(res.status).toBe(404);
```

### `createMockStorageProvider()`

Returns a mock GCS storage provider for testing media uploads without real network calls:

```typescript
vi.mock("@features/media/providers/storage-provider.factory.ts", () => {
  return {
    getStorageProvider: vi.fn(() => createMockStorageProvider())
  };
});
```

## Coverage Goals

Target coverage thresholds (enforced by vitest):
- **Lines**: 80%
- **Statements**: 80%
- **Functions**: 80%
- **Branches**: 70%

View coverage report:
```bash
npm run test:coverage
# Opens coverage/index.html in your browser
```

## Best Practices

### ✅ Do

- **Isolate tests**: Each test creates its own fixtures, no shared state
- **Test behavior, not implementation**: Focus on inputs/outputs, not internal details
- **Use descriptive names**: Test names should explain what is being tested
- **Test error cases**: Invalid input, missing auth, not found, permission denied, etc.
- **Mock external services**: GCS, Socket.IO, third-party APIs
- **Clean up after tests**: `afterEach` clears database collections automatically

### ❌ Don't

- **Don't share fixtures between tests**: Each test should be independent
- **Don't test implementation details**: Mock internals, test public interfaces
- **Don't skip error cases**: Test both happy path and error scenarios
- **Don't make real network calls**: Mock GCS, APIs, etc.
- **Don't rely on test execution order**: Tests should pass in any order

## Common Issues & Solutions

### Issue: "Cannot resolve a storage category from objectKey"
**Cause**: Media URL is not in the format `category/userId/uuid.ext`
**Solution**: Use proper object keys like `chat-attachment/user-id/test-image.jpg`

### Issue: "500 error instead of 404 when passing invalid ObjectId"
**Cause**: Passing string like "nonexistent-id" instead of valid MongoDB ObjectId
**Solution**: Use `generateNonExistentId()` helper to create valid but non-existent IDs

### Issue: "Socket server has not been initialised"
**Cause**: Socket.IO calls in services when not running in a full HTTP server context
**Solution**: Already handled with try-catch in `message.service.ts` and `conversation.service.ts`

### Issue: "vi.mock() hoisting error"
**Cause**: Calling functions at top level inside `vi.mock()` factory
**Solution**: Move function calls inside the factory return object

## Adding New Tests

### For a new feature:

1. **Create test directory**:
   ```bash
   mkdir -p src/features/my-feature/__tests__
   ```

2. **Write unit tests** (if service logic exists):
   ```typescript
   // src/features/my-feature/__tests__/my-feature.service.unit.test.ts
   import { describe, it, expect, vi } from "vitest";
   import { myService } from "@features/my-feature/my-feature.service.js";
   import { myRepository } from "@features/my-feature/my-feature.repository.js";

   vi.mock("@features/my-feature/my-feature.repository.js");

   describe("MyService (unit)", () => {
     it("should do something", async () => {
       // Test implementation
     });
   });
   ```

3. **Write integration tests**:
   ```typescript
   // src/features/my-feature/__tests__/my-feature.integration.test.ts
   import { describe, it, expect } from "vitest";
   import request from "supertest";
   import { app } from "@/__tests__/test-app.js";
   import { createTestUser, authHeader } from "@/__tests__/helpers/auth.helper.js";

   describe("MyFeature Routes (integration)", () => {
     it("should handle POST /my-feature", async () => {
       const { accessToken } = await createTestUser();

       const res = await request(app)
         .post("/api/v1/my-feature")
         .set(authHeader(accessToken))
         .send({ /* payload */ });

       expect(res.status).toBe(201);
     });
   });
   ```

4. **Run tests**:
   ```bash
   npm test
   ```

## Debugging Tests

### Run a single test file:
```bash
npm test -- src/features/auth/__tests__/auth.integration.test.ts
```

### Run tests matching a pattern:
```bash
npm test -- --grep "should register"
```

### Enable verbose output:
```bash
npm test -- --reporter=verbose
```

### Debug in VS Code:
Add to `.vscode/launch.json`:
```json
{
  "type": "node",
  "request": "launch",
  "name": "Debug Tests",
  "runtimeExecutable": "npm",
  "runtimeArgs": ["run", "test:watch"],
  "console": "integratedTerminal",
  "internalConsoleOptions": "neverOpen"
}
```

## CI/CD Integration

Tests run automatically on every commit (if configured in your CI/CD pipeline). Example GitHub Actions:

```yaml
name: Backend Tests
on: [push, pull_request]
jobs:
  test:
    runs-on: ubuntu-latest
    services:
      mongodb:
        image: mongo:latest
        options: >-
          --health-cmd mongosh
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 27017:27017
    steps:
      - uses: actions/checkout@v3
      - uses: actions/setup-node@v3
        with:
          node-version: '22'
      - run: npm ci
      - run: npm test
        working-directory: backend
```

## Resources

- [Vitest Documentation](https://vitest.dev/)
- [Supertest Documentation](https://github.com/visionmedia/supertest)
- [Testing Library Best Practices](https://testing-library.com/docs/queries/about)
- [MongoDB Testing Guide](https://docs.mongodb.com/manual/core/databases-and-collections/)
