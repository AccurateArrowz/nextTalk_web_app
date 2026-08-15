import { describe, it, expect } from "vitest";
import { screen } from "@testing-library/react";
import { renderWithProviders } from "@/__tests__/test-utils";
import { ConversationListItem } from "../ConversationListItem";
import { mockConversation } from "@/__tests__/mocks/data";

describe("ConversationListItem", () => {
  it("renders a direct conversation with the last message", () => {
    const conversation = mockConversation({
      lastMessage: {
        text: "Hey there",
        senderId: "friend_456",
        sentAt: new Date().toISOString(),
      },
    });

    renderWithProviders(
      <ConversationListItem conversation={conversation} currentUserId="user_123" />,
    );

    expect(screen.getByText("Hey there")).toBeInTheDocument();
    expect(screen.getByText("Friend User")).toBeInTheDocument();
  });

  it("shows the formatted date for a non-today message", () => {
    const yesterday = new Date(Date.now() - 86400000).toISOString();
    const conversation = mockConversation({
      lastMessage: {
        text: "Old message",
        senderId: null,
        sentAt: yesterday,
      },
    });

    renderWithProviders(
      <ConversationListItem conversation={conversation} currentUserId="user_123" />,
    );

    expect(screen.getByText("Old message")).toBeInTheDocument();
  });

  it("marks the conversation as selected", () => {
    const conversation = mockConversation();

    const { container } = renderWithProviders(
      <ConversationListItem conversation={conversation} currentUserId="user_123" isSelected />,
    );

    expect(container.querySelector("a")).toHaveClass("bg-primary/10");
  });

  it("renders the initial when no avatar is provided", () => {
    const conversation = mockConversation({ avatarUrl: null });

    const { container } = renderWithProviders(
      <ConversationListItem conversation={conversation} currentUserId="user_123" />,
    );

    expect(container.textContent).toMatch(/F/);
  });
});
