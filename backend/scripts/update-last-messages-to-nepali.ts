/**
 * Insert a new romanized-Nepali text message into every conversation and
 * update that conversation's lastMessage snapshot.
 *
 * Usage (from the backend directory):
 *   npx tsx scripts/update-last-messages-to-nepali.ts
 */
import "dotenv/config";
import mongoose from "mongoose";
import { ConversationModel } from "@features/conversations/conversation.model.js";
import { MessageModel } from "@features/messages/message.model.js";

const NEPALI_MESSAGES = [
  "Namaste! K cha hajur?",
  "Aja ko mausam ekdum ramro cha.",
  "Timi kasto hunuhuncha?",
  "Malai Nepal ghumna man lagyo.",
  "Tapai ko din kasto gayo?",
  "Mero pariwar sabaikai ramro cha.",
  "Yo khabar mitho cha.",
  "Hami feri bhetauna paauda khushi lagyo.",
  "Tapaiko sahayog ko laagi dhanyabad.",
  "Arko pali garnum hai.",
];

async function main() {
  const mongoUri = process.env.MONGO_URI;
  if (!mongoUri) {
    throw new Error("MONGO_URI is not set in the environment");
  }

  await mongoose.connect(mongoUri);
  console.log("Connected to database");

  const conversations = await ConversationModel.find();
  console.log(`Found ${conversations.length} conversation(s)`);

  for (let i = 0; i < conversations.length; i++) {
    const conversation = conversations[i];
    const previousMessage = await MessageModel.findOne({
      conversationId: conversation._id,
    }).sort({ createdAt: -1 });

    const senderId =
      previousMessage?.senderId ?? conversation.participants[0].userId;

    const newMessage = await MessageModel.create({
      conversationId: conversation._id,
      senderId,
      type: "text",
      content: NEPALI_MESSAGES[i % NEPALI_MESSAGES.length],
      readBy: [{ userId: senderId }],
    });

    await ConversationModel.findByIdAndUpdate(conversation._id, {
      $set: {
        lastMessage: {
          text: newMessage.content,
          senderId: newMessage.senderId,
          sentAt: newMessage.createdAt,
        },
      },
    });

    console.log(
      `Inserted message ${newMessage._id} in conversation ${conversation._id}`
    );
  }

  console.log("\nUpdate complete");
  await mongoose.disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await mongoose.disconnect();
  process.exit(1);
});
