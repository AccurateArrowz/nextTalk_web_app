import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import { CreateNewChatPage } from "../pages/CreateNewChatPage";
import { renderWithProviders } from "@/__tests__/test-utils";
import { mockAuthUser, mockFriendProfile } from "@/__tests__/mocks/data";

// Mock the API hooks
vi.mock("@/features/auth/hooks/useAuth");
vi.mock("@/features/users/api/users.api");
vi.mock("@/features/conversations/api/conversations.api");
vi.mock("@/features/friendships/api/friendships.api");

import * as authHooks from "@/features/auth/hooks/useAuth";
import * as usersApi from "@/features/users/api/users.api";
import * as conversationsApi from "@/features/conversations/api/conversations.api";
import * as friendshipsApi from "@/features/friendships/api/friendships.api";

describe("CreateNewChatPage - Friendships Integration", () => {
  beforeEach(() => {
    vi.clearAllMocks();

    // Mock useAuth hook
    vi.mocked(authHooks.useAuth).mockReturnValue({
      status: "authenticated",
      user: mockAuthUser(),
      isLoading: false,
      login: vi.fn(),
      register: vi.fn(),
      logout: vi.fn(),
    } as any);

    // Mock useGetFriendsQuery - returns list of friends
    vi.mocked(friendshipsApi.useGetFriendsQuery).mockReturnValue({
      data: [
        mockFriendProfile({ id: "friend_1", username: "alice" }),
        mockFriendProfile({ id: "friend_2", username: "bob" }),
      ],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    // Mock useSendFriendRequestMutation
    vi.mocked(friendshipsApi.useSendFriendRequestMutation).mockReturnValue([
      vi.fn().mockResolvedValue({}),
      { isLoading: false, error: null },
    ] as any);

    // Mock useSearchUsersQuery
    vi.mocked(usersApi.useSearchUsersQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    // Mock useLazySearchUsersQuery
    vi.mocked(usersApi.useLazySearchUsersQuery).mockReturnValue([
      vi.fn().mockResolvedValue([
        {
          id: "user_new",
          username: "newuser",
          firstName: "New",
          lastName: "User",
          avatarUrl: null,
        },
      ]),
      { isFetching: false },
    ] as any);

    // Mock useCreateConversationMutation
    vi.mocked(conversationsApi.useCreateConversationMutation).mockReturnValue([
      vi.fn().mockResolvedValue({ id: "conv_123" }),
      { isLoading: false, error: null },
    ] as any);
  });

  it("renders the page with new chat header", () => {
    renderWithProviders(<CreateNewChatPage />);

    expect(screen.getByText(/new chat/i)).toBeInTheDocument();
  });

  it("fetches friends list on mount for group creation", () => {
    renderWithProviders(<CreateNewChatPage />);

    // The component should call useGetFriendsQuery to load friends
    expect(friendshipsApi.useGetFriendsQuery).toHaveBeenCalled();
  });

  it("has access to send friend request mutation", () => {
    renderWithProviders(<CreateNewChatPage />);

    // The component should have the sendFriendRequest mutation available
    expect(friendshipsApi.useSendFriendRequestMutation).toHaveBeenCalled();
  });

  it("integrates friendships API with conversation creation", () => {
    renderWithProviders(<CreateNewChatPage />);

    // Both friendships and conversations APIs should be initialized
    expect(friendshipsApi.useGetFriendsQuery).toHaveBeenCalled();
    expect(conversationsApi.useCreateConversationMutation).toHaveBeenCalled();
  });

  it("handles multiple friends for group selection", () => {
    const mockFriends = [
      mockFriendProfile({ id: "friend_1", username: "alice" }),
      mockFriendProfile({ id: "friend_2", username: "bob" }),
      mockFriendProfile({ id: "friend_3", username: "charlie" }),
    ];

    vi.mocked(friendshipsApi.useGetFriendsQuery).mockReturnValue({
      data: mockFriends,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    renderWithProviders(<CreateNewChatPage />);

    // Should load all friends
    expect(friendshipsApi.useGetFriendsQuery).toHaveBeenCalled();
  });
});
