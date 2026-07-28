/**
 * Seed script: create 10 Nepali-named friends for the target user, establish
 * accepted friendships, create a direct conversation with each, and send
 * 10 text messages per conversation.
 *
 * Usage (from the backend directory):
 *   npx tsx scripts/seed-friends-and-messages.ts
 */
import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { UserModel } from "@features/users/user.model.js";
import { FriendshipModel } from "@features/friendships/friendship.model.js";
import { ConversationModel } from "@features/conversations/conversation.model.js";
import { MessageModel } from "@features/messages/message.model.js";

const TARGET_USER_ID = "6a5779e0158eb44b76da3aea";
const DEFAULT_PASSWORD = "password123";

const NEPALI_FRIENDS = [
  { firstName: "Aarav", lastName: "Sharma", username: "aarav_sharma" },
  { firstName: "Priya", lastName: "Gurung", username: "priya_gurung" },
  { firstName: "Suman", lastName: "Tamang", username: "suman_tamang" },
  { firstName: "Nisha", lastName: "Adhikari", username: "nisha_adhikari" },
  { firstName: "Ramesh", lastName: "Khadka", username: "ramesh_khadka" },
  { firstName: "Anjali", lastName: "Magar", username: "anjali_magar" },
  { firstName: "Bibek", lastName: "Bhandari", username: "bibek_bhandari" },
  { firstName: "Sunita", lastName: "Rai", username: "sunita_rai" },
  { firstName: "Prakash", lastName: "Poudel", username: "prakash_poudel" },
  { firstName: "Kriti", lastName: "Shrestha", username: "kriti_shrestha" },
];

const MESSAGES = [
  "Namaste! K cha hajur?",
  "Thik chu, timi kasto hunuhuncha?",
  "Malai pani thik cha, dhanyabad.",
  "Aja din kasto gayo?",
  "Ramro nai gayo, tapaiko chai?",
  "Mero pani ekdum ramro.",
  "Tapaiko parivar kasto cha?",
  "Sabaiko ramrai cha, dhanyabad sodhnu bhayeko ma.",
  "Hami feri kura garna pauda khushi lagyo.",
  "Huss, arko pali garnum hai.",
];

async function main() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI is not set in the environment");
  }

  await mongoose.connect(mongoUri);
  console.log("Connected to database");

  const targetUser = await UserModel.findById(TARGET_USER_ID);
  if (!targetUser) {
    throw new Error(`Target user ${TARGET_USER_ID} not found`);
  }

  const hashedPassword = await bcrypt.hash(DEFAULT_PASSWORD, 12);

  for (const friend of NEPALI_FRIENDS) {
    const email = `${friend.username}@example.com`;

    let friendUser = await UserModel.findOne({ username: friend.username });
    if (!friendUser) {
      friendUser = await UserModel.create({
        username: friend.username,
        email,
        password: hashedPassword,
        firstName: friend.firstName,
        lastName: friend.lastName,
      });
      console.log(`Created user: ${friend.username} (${friendUser._id})`);
    } else {
      console.log(`User already exists: ${friend.username} (${friendUser._id})`);
    }

    const existingFriendship = await FriendshipModel.findOne({
      $or: [
        { userId: targetUser._id, friendId: friendUser._id },
        { userId: friendUser._id, friendId: targetUser._id },
      ],
    });

    if (!existingFriendship) {
      await FriendshipModel.create({
        userId: targetUser._id,
        friendId: friendUser._id,
        status: "accepted",
        requestedBy: targetUser._id,
      });
      console.log(`Created friendship: ${targetUser._id} <-> ${friendUser._id}`);
    } else {
      console.log(`Friendship already exists: ${targetUser._id} <-> ${friendUser._id}`);
    }

    const ids = [targetUser._id.toString(), friendUser._id.toString()].sort();
    const directKey = ids.join("_");

    let conversation = await ConversationModel.findOne({ directKey });
    if (!conversation) {
      conversation = await ConversationModel.create({
        type: "direct",
        participants: [
          { userId: targetUser._id, role: "member", joinedAt: new Date(), visibleFrom: null },
          { userId: friendUser._id, role: "member", joinedAt: new Date(), visibleFrom: null },
        ],
        directKey,
      });
      console.log(`Created conversation: ${conversation._id}`);
    } else {
      console.log(`Conversation already exists: ${conversation._id}`);
    }

    const existingMessageCount = await MessageModel.countDocuments({
      conversationId: conversation._id,
    });

    if (existingMessageCount > 0) {
      console.log(
        `Conversation ${conversation._id} already has ${existingMessageCount} messages; skipping`
      );
      continue;
    }

    const createdMessages = [];
    for (let i = 0; i < MESSAGES.length; i++) {
      const senderId = i % 2 === 0 ? targetUser._id : friendUser._id;
      const msg = await MessageModel.create({
        conversationId: conversation._id,
        senderId,
        type: "text",
        content: MESSAGES[i],
        readBy: [{ userId: senderId }],
      });
      createdMessages.push(msg);
    }

    const lastMsg = createdMessages[createdMessages.length - 1];
    await ConversationModel.findByIdAndUpdate(conversation._id, {
      $set: {
        lastMessage: {
          text: lastMsg.content,
          senderId: lastMsg.senderId,
          sentAt: lastMsg.createdAt,
        },
      },
    });

    console.log(
      `Sent ${createdMessages.length} messages in conversation ${conversation._id}`
    );
  }

  console.log("\nSeed complete");
  console.log(`Default password for all new users: ${DEFAULT_PASSWORD}`);
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
