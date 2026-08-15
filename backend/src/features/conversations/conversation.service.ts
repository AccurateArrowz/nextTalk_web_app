import { ConversationModel } from "@features/conversations/conversation.model.js";
import { MessageModel } from "@features/messages/message.model.js";
import { friendshipService } from "@features/friendships/friendship.service.js";
import { userRepository } from "@features/users/user.repository.js";
import type { Types } from "mongoose";
import type {
  IConversation} from "@features/conversations/conversation.types.js";
import type { Message } from "@features/messages/message.types.js";


// ─── Service ─────────────────────────────────────────────────────────────────

class ConversationService {
  /**
   * Create a group conversation.
   * The creator is automatically assigned the "admin" role.
   * All participantIds become members.
   */
  async createGroup(
    creatorId: string,
    input: { name: string; participantIds: string[]; allowHistoryForNewMembers?: boolean }
  ): Promise<IConversation> {
    const uniqueIds = [...new Set([...input.participantIds, creatorId])];

    if (uniqueIds.length < 2) {
      const err = new Error("A group conversation needs at least 2 participants");
      (err as any).statusCode = 400;
      throw err;
    }

    const existingUsers = await userRepository
      .findList({ _id: { $in: uniqueIds } })
      .select("_id");

    if (existingUsers.length !== uniqueIds.length) {
      const err = new Error("One or more participants were not found");
      (err as any).statusCode = 404;
      throw err;
    }

    const participants = uniqueIds.map((id) => ({
      userId: id,
      role: id === creatorId ? ("admin" as const) : ("member" as const),
      joinedAt: new Date(),
      visibleFrom: null // all founding members see full history
    }));

    const conversation = await ConversationModel.create({
      type: "group",
      name: input.name,
      participants,
      allowHistoryForNewMembers: input.allowHistoryForNewMembers ?? false
    });

    return conversation;
  }

  /**
   * Get or create a direct (1-on-1) conversation between two users.
   * Uses the directKey unique index for idempotency.
   */
  async getOrCreateDirect(userId: string, targetUserId: string): Promise<IConversation> {
    if (userId === targetUserId) {
      const err = new Error("Cannot create a conversation with yourself");
      (err as any).statusCode = 400;
      throw err;
    }

    const target = await userRepository.findById(targetUserId);
    if (!target) {
      const err = new Error("Target user not found");
      (err as any).statusCode = 404;
      throw err;
    }

    const areFriends = await friendshipService.areFriends(userId, targetUserId);
    if (!areFriends) {
      const err = new Error("You can only message users after they accept your friend request");
      (err as any).statusCode = 403;
      throw err;
    }

    const ids = [userId, targetUserId].sort();
    const directKey = ids.join("_");

    let conversation = await ConversationModel.findOne({ directKey });

    if (!conversation) {
      conversation = await ConversationModel.create({
        type: "direct",
        participants: [
          { userId, role: "member", joinedAt: new Date(), visibleFrom: null },
          { userId: targetUserId, role: "member", joinedAt: new Date(), visibleFrom: null }
        ],
        directKey
      });
    }

    return conversation;
  }

  /** Return all conversations the user is a participant in, newest first. */
  async listForUser(userId: string): Promise<IConversation[]> {
    const conversations = await ConversationModel.find({
      "participants.userId": userId
    })
      .sort({ updatedAt: -1 })
      .populate("participants.userId", "username firstName lastName avatarUrl status")
      .populate("lastMessage.senderId", "username firstName lastName avatarUrl");

    return conversations;
  }

  /** Get a single conversation by ID (must be a participant). */
  async getById(userId: string, conversationId: string): Promise<IConversation> {
    const conversation = await ConversationModel.findOne({
      _id: conversationId,
      "participants.userId": userId
    })
      .populate("participants.userId", "username firstName lastName avatarUrl status")
      .populate("lastMessage.senderId", "username firstName lastName avatarUrl");

    if (!conversation) {
      const err = new Error("IConversation not found");
      (err as any).statusCode = 404;
      throw err;
    }

    return conversation;
  }

  /**
   * Admin invites a new participant to a group conversation.
   * If allowHistoryForNewMembers is false, the new member's visibleFrom is set to now.
   * If allowHistoryForNewMembers is true, visibleFrom stays null (full history visible).
   */
  async inviteParticipant(
    adminId: string,
    conversationId: string,
    targetUserId: string
  ): Promise<IConversation> {
    const conversation = await ConversationModel.findById(conversationId);

    if (!conversation || conversation.type !== "group") {
      const err = new Error("Group conversation not found");
      (err as any).statusCode = 404;
      throw err;
    }

    this.assertAdmin(adminId, conversation);

    const alreadyMember = conversation.participants.some(
      (p: any) => p.userId.toString() === targetUserId
    );
    if (alreadyMember) {
      const err = new Error("User is already a member of this conversation");
      (err as any).statusCode = 409;
      throw err;
    }

    const target = await userRepository.findById(targetUserId);
    if (!target) {
      const err = new Error("User not found");
      (err as any).statusCode = 404;
      throw err;
    }

    const visibleFrom = conversation.allowHistoryForNewMembers ? null : new Date();

    conversation.participants.push({
      userId: targetUserId as unknown as Types.ObjectId,
      role: "member",
      joinedAt: new Date(),
      visibleFrom
    });

    await conversation.save();
    return conversation;
  }

  /**
   * Admin removes a participant from a group conversation.
   * An admin cannot remove themselves (must transfer admin first — not in scope).
   */
  async removeParticipant(
    adminId: string,
    conversationId: string,
    targetUserId: string
  ): Promise<IConversation> {
    const conversation = await ConversationModel.findById(conversationId);

    if (!conversation || conversation.type !== "group") {
      const err = new Error("Group conversation not found");
      (err as any).statusCode = 404;
      throw err;
    }

    this.assertAdmin(adminId, conversation);

    if (adminId === targetUserId) {
      const err = new Error("Admin cannot remove themselves from the group");
      (err as any).statusCode = 400;
      throw err;
    }

    const initialLength = conversation.participants.length;
    conversation.participants = conversation.participants.filter(
      (p: any) => p.userId.toString() !== targetUserId
    );

    if (conversation.participants.length === initialLength) {
      const err = new Error("User is not a member of this conversation");
      (err as any).statusCode = 404;
      throw err;
    }

    if (conversation.participants.length < 2) {
      const err = new Error("A group conversation needs at least 2 participants");
      (err as any).statusCode = 400;
      throw err;
    }

    await conversation.save();
    return conversation;
  }

  /**
   * Admin toggles whether new joiners can see full history.
   * When set to true: retroactively clears visibleFrom for all existing restricted members.
   * When set to false: only affects future joins.
   */
  async toggleHistoryAccess(
    adminId: string,
    conversationId: string,
    allow: boolean
  ): Promise<IConversation> {
    const conversation = await ConversationModel.findById(conversationId);

    if (!conversation || conversation.type !== "group") {
      const err = new Error("Group conversation not found");
      (err as any).statusCode = 404;
      throw err;
    }

    this.assertAdmin(adminId, conversation);

    conversation.allowHistoryForNewMembers = allow;

    // Retroactive unlock: clear visibleFrom for all existing restricted members
    if (allow) {
      for (const participant of conversation.participants) {
        participant.visibleFrom = null;
      }
    }

    await conversation.save();
    return conversation;
  }

  /**
   * Fetch paginated messages for a conversation.
   * Respects each participant's visibleFrom cutoff.
   * Cursor-based pagination using the message _id (before a given id).
   */
  async getMessages(
    userId: string,
    conversationId: string,
    options: { before?: string; limit?: number }
  ): Promise<{ messages: Message[]; hasMore: boolean }> {
    const conversation = await ConversationModel.findOne({
      _id: conversationId,
      "participants.userId": userId
    });

    if (!conversation) {
      const err = new Error("Conversation not found");
      (err as any).statusCode = 404;
      throw err;
    }

    const participant = conversation.participants.find((p: any) => p.userId.toString() === userId);

    const limit = Math.min(options.limit ?? 50, 100);

    const query: Record<string, any> = {
      conversationId,
      deletedAt: null,
      deletedForMe: { $not: { $elemMatch: { userId } } }
    };

    // Respect participant's message history visibility cutoff
    if (participant?.visibleFrom) {
      query.createdAt = { $gte: participant.visibleFrom };
    }

    // Cursor pagination: fetch messages older than `before` id
    if (options.before) {
      const cursorDoc = await MessageModel.findById(options.before);
      if (!cursorDoc || cursorDoc.conversationId.toString() !== conversationId) {
        const err = new Error("Message cursor not found");
        (err as any).statusCode = 404;
        throw err;
      }
      query.createdAt = {
        ...(query.createdAt ?? {}),
        $lt: cursorDoc.createdAt
      };
    }

    const messages = await MessageModel.find(query)
      .sort({ createdAt: -1 }) // newest first
      .limit(limit + 1);       // +1 to determine hasMore

    const hasMore = messages.length > limit;
    const page = messages.slice(0, limit);

    return {
      messages: page,
      hasMore
    };
  }

  // ─── Private helpers ──────────────────────────────────────────────────────

  private assertAdmin(userId: string, conversation: any): void {
    const participant = conversation.participants.find(
      (p: any) => p.userId.toString() === userId
    );

    if (!participant) {
      const err = new Error("You are not a member of this conversation");
      (err as any).statusCode = 403;
      throw err;
    }

    if (participant.role !== "admin") {
      const err = new Error("Only admins can perform this action");
      (err as any).statusCode = 403;
      throw err;
    }
  }
}

export const conversationService = new ConversationService();
