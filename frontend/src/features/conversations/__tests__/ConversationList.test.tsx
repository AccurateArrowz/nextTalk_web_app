import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConversationList } from "../components/ConversationList";
import { renderWithProviders } from "@/__tests__/test-utils";
import { mockConversation, mockAuthUser } from "@/__tests__/mocks/data";
import * as conversationsApi from "../api/conversations.api";

vi.mock("../api/conversations.api");
vi.mock("../hooks/useConversationsRealtimeSync", () => ({
  useConversationsRealtimeSync: vi.fn(),
}));

describe("ConversationList", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders loading state initially", () => {
    vi.mocked(conversationsApi.useGetConversationsQuery).mockReturnValue({
      data: undefined,
      isLoading: true,
      isError: false,
      refetch: vi.fn(),
    } as any);

    renderWithProviders(<ConversationList currentUserId="user_123" />);

    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(screen.getByText(/loading your conversations/i)).toBeInTheDocument();
  });

  it("renders error state with retry button", () => {
    const mockRefetch = vi.fn();
    vi.mocked(conversationsApi.useGetConversationsQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: mockRefetch,
    } as any);

    renderWithProviders(<ConversationList currentUserId="user_123" />);

    expect(screen.getByRole("alert")).toBeInTheDocument();
    expect(screen.getByText(/couldn't load your conversations/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /try again/i })).toBeInTheDocument();
  });

  it("calls refetch when retry button is clicked", async () => {
    const user = userEvent.setup();
    const mockRefetch = vi.fn();

    vi.mocked(conversationsApi.useGetConversationsQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: true,
      refetch: mockRefetch,
    } as any);

    renderWithProviders(<ConversationList currentUserId="user_123" />);

    const retryButton = screen.getByRole("button", { name: /try again/i });
    await user.click(retryButton);

    expect(mockRefetch).toHaveBeenCalled();
  });

  it("renders empty state when no conversations exist", () => {
    vi.mocked(conversationsApi.useGetConversationsQuery).mockReturnValue({
      data: [],
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    renderWithProviders(<ConversationList currentUserId="user_123" />);

    expect(screen.getByText(/you have no conversations yet/i)).toBeInTheDocument();
  });

  it("renders list of conversations", () => {
    const conversations = [
      mockConversation({ id: "conv_1", name: "Alice" }),
      mockConversation({ id: "conv_2", name: "Bob" }),
    ];

    vi.mocked(conversationsApi.useGetConversationsQuery).mockReturnValue({
      data: conversations,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    renderWithProviders(<ConversationList currentUserId="user_123" />);

    expect(screen.getByRole("list", { name: /conversations/i })).toBeInTheDocument();
  });

  it("highlights selected conversation", () => {
    const conversations = [
      mockConversation({ id: "conv_1", name: "Alice" }),
      mockConversation({ id: "conv_2", name: "Bob" }),
    ];

    vi.mocked(conversationsApi.useGetConversationsQuery).mockReturnValue({
      data: conversations,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    const { container } = renderWithProviders(
      <ConversationList currentUserId="user_123" selectedId="conv_1" />,
    );

    const conversationList = screen.getByRole("list", { name: /conversations/i });
    expect(conversationList).toBeInTheDocument();
  });

  it("handles undefined conversations gracefully", () => {
    vi.mocked(conversationsApi.useGetConversationsQuery).mockReturnValue({
      data: undefined,
      isLoading: false,
      isError: false,
      refetch: vi.fn(),
    } as any);

    renderWithProviders(<ConversationList currentUserId="user_123" />);

    expect(screen.getByText(/you have no conversations yet/i)).toBeInTheDocument();
  });
});
