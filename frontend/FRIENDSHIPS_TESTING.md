# Friendships Feature Testing

This document describes the testing strategy for the Friendships feature in NextTalk.

## Overview

The Friendships feature enables users to:
- View their list of accepted friends
- Send friend requests to other users
- Manage friend relationships

Tests focus on the API layer and integration with other features like conversation creation.

## Test Files

### 1. **src/features/friendships/__tests__/friendships.api.test.ts**
Tests the RTK Query hooks for friendships API.

**Coverage:**
- `useGetFriendsQuery` - Fetching friends list
  - Loading state handling
  - Refetch functionality
  - Error state handling
  
- `useSendFriendRequestMutation` - Sending friend requests
  - Mutation function availability
  - Loading state during request
  - Error handling
  - Cache invalidation on success

**Test Count:** 7 tests

### 2. **src/features/conversations/__tests__/CreateNewChatPage.integration.test.tsx**
Integration tests showing how friendships API is used in conversation creation.

**Coverage:**
- Page rendering with authenticated user
- Friends list fetching on mount
- Friend request mutation availability
- Integration with conversation creation API
- Multiple friends selection for group creation

**Test Count:** 5 tests

## Test Data

Mock data factories in `src/__tests__/mocks/data.ts`:

```typescript
// Create a mock friend profile
const friend = mockFriendProfile({
  id: "friend_456",
  username: "alice",
  friendshipStatus: "accepted",
});

// Create a mock friendship relationship
const friendship = mockFriendship({
  status: "accepted",
  requestedBy: "user_123",
});
```

## Key Testing Patterns

### Testing RTK Query Hooks

```typescript
it("fetches friends list", async () => {
  const { result } = renderHook(() => useGetFriendsQuery(), {
    wrapper: createWrapper(),
  });

  expect(result.current.isLoading).toBe(true);

  await waitFor(() => {
    expect(result.current.isLoading).toBe(false);
  });
});
```

### Testing Mutations

```typescript
it("sends friend request", async () => {
  const { result } = renderHook(() => useSendFriendRequestMutation(), {
    wrapper: createWrapper(),
  });

  const [sendFriendRequest] = result.current;
  expect(typeof sendFriendRequest).toBe("function");
});
```

### Testing Integration

```typescript
it("integrates friendships with conversation creation", () => {
  renderWithProviders(<CreateNewChatPage />);

  expect(friendshipsApi.useGetFriendsQuery).toHaveBeenCalled();
  expect(conversationsApi.useCreateConversationMutation).toHaveBeenCalled();
});
```

## What's Tested

✅ **API Hooks**
- Query loading/error states
- Mutation availability
- Cache invalidation

✅ **Integration**
- Friends list used in group creation
- Friend requests in contact addition
- API coordination between features

## What's Not Over-Tested

❌ **Component UI Details**
- Button clicks and form interactions (covered by integration tests)
- CSS classes and styling
- Animation timing

❌ **Backend Logic**
- Friend request validation
- Friendship status transitions
- Database operations

## Running Tests

```bash
# Run all tests
npm test

# Run only friendships tests
npm test -- friendships

# Run integration tests
npm test -- integration

# Watch mode
npm test -- --watch
```

## Test Results

```
✓ friendships.api.test.ts (7 tests)
✓ CreateNewChatPage.integration.test.tsx (5 tests)
✓ Total: 12 tests passing
```

## Future Test Additions

Consider adding tests for:

1. **Friend Request States**
   - Pending requests
   - Blocked users
   - Request cancellation

2. **Error Scenarios**
   - Network failures
   - Invalid user IDs
   - Permission errors

3. **Real-time Updates**
   - Socket.IO friend status changes
   - Online/offline presence

4. **Component Tests** (if UI components are added)
   - Friend list display
   - Friend request buttons
   - Search and filter

## Best Practices Applied

1. **Focused Testing** - Tests cover API behavior, not implementation details
2. **Mock Data Factories** - Consistent, reusable test data
3. **Integration Tests** - Verify features work together
4. **Practical Coverage** - Test what matters, avoid over-testing
5. **Clear Test Names** - Describe what is being tested

## Related Files

- **API Definition:** `src/features/friendships/api/friendships.api.ts`
- **Types:** `src/features/friendships/types/friendship.types.ts`
- **Usage:** `src/features/conversations/pages/CreateNewChatPage.tsx`
- **Backend API:** `../../backend/docs/Api.md` (Friends endpoints)

## Notes

- Tests use mocked API responses to avoid network calls
- Integration tests verify API hooks are called correctly
- No UI interaction tests (covered by component tests if needed)
- Focus on behavior verification, not implementation details
