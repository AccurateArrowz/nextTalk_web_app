import "dotenv/config";
import bcrypt from "bcryptjs";
import mongoose from "mongoose";
import { UserModel } from "@features/users/user.model.js";
import { FriendshipModel } from "@features/friendships/friendship.model.js";
import { ConversationModel } from "@features/conversations/conversation.model.js";
import { MessageModel } from "@features/messages/message.model.js";

const TARGET_USER_ID = "6a6819f4307f795b420eb381";
const DEFAULT_PASSWORD = "password123";

const FRIENDS = [
  {
    firstName: "Alex",
    lastName: "Johnson",
    username: "alex_johnson",
    dialogue: [
      "Hey Alex! How was your weekend?",
      "Pretty chill, just caught up on sleep. Yours?",
      "Same here, did a little hiking on Sunday.",
      "That sounds nice. We should plan one soon.",
    ],
  },
  {
    firstName: "Maria",
    lastName: "Garcia",
    username: "maria_garcia",
    dialogue: [
      "Good morning, Maria! Ready for the meeting?",
      "Morning! Almost, just reviewing my notes.",
      "You'll do great. Let me know if you need anything.",
      "Thanks, I really appreciate it.",
    ],
  },
  {
    firstName: "James",
    lastName: "Smith",
    username: "james_smith",
    dialogue: [
      "Hey James, are we still on for lunch today?",
      "Yes, 1 PM at the usual place?",
      "Perfect, see you then.",
      "Cool, I'm already craving that burger.",
    ],
  },
  {
    firstName: "Priya",
    lastName: "Patel",
    username: "priya_patel",
    dialogue: [
      "Priya, did you see the new episode?",
      "Not yet, no spoilers please!",
      "Haha, I won't say a word. It was wild though.",
      "Now I'm even more curious. I'll watch it tonight.",
    ],
  },
  {
    firstName: "Daniel",
    lastName: "Lee",
    username: "daniel_lee",
    dialogue: [
      "Daniel, happy Friday! Any weekend plans?",
      "Thanks! Just going to relax and maybe watch a movie.",
      "Sounds perfect. I might join you virtually.",
      "Haha, let's sync up and watch something together.",
    ],
  },
  {
    firstName: "Sarah",
    lastName: "Brown",
    username: "sarah_brown",
    dialogue: [
      "Sarah, can you recommend a good coffee spot?",
      "Try Brew and Bean on 5th, their latte is amazing.",
      "Nice, I'll check it out tomorrow.",
      "You won't regret it. Let me know what you think.",
    ],
  },
  {
    firstName: "Ryan",
    lastName: "Davis",
    username: "ryan_davis",
    dialogue: [
      "Ryan, did you finish that book you were reading?",
      "Just last night! The ending was unexpected.",
      "I know, right? I did not see that twist coming.",
      "We need to find our next read now.",
    ],
  },
  {
    firstName: "Emily",
    lastName: "Wilson",
    username: "emily_wilson",
    dialogue: [
      "Emily, I just got a new plant for my desk.",
      "Ooh, what kind?",
      "A small pothos. Hopefully I don't kill it.",
      "Those are pretty low maintenance, you'll be fine.",
    ],
  },
  {
    firstName: "Chris",
    lastName: "Taylor",
    username: "chris_taylor",
    dialogue: [
      "Chris, any update on the gym membership?",
      "I signed up today! Starting Monday.",
      "Awesome, we can go together sometimes.",
      "Definitely, that'll keep me motivated.",
    ],
  },
  {
    firstName: "Olivia",
    lastName: "Martinez",
    username: "olivia_martinez",
    dialogue: [
      "Olivia, the weather is finally nice today.",
      "I know, I walked to work instead of taking the bus.",
      "That's great. I might do the same on my way back.",
      "Enjoy the sunshine!",
    ],
  },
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

  for (const friend of FRIENDS) {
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
    for (let i = 0; i < friend.dialogue.length; i++) {
      const senderId = i % 2 === 0 ? targetUser._id : friendUser._id;
      const msg = await MessageModel.create({
        conversationId: conversation._id,
        senderId,
        type: "text",
        content: friend.dialogue[i],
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
