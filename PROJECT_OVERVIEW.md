# nextTalk: Project Overview

## Introduction

nextTalk is a real-time chat application built as a college web development assignment. The main idea behind the project is to give users control over their communication. Instead of an open inbox where anyone can message a user, the user can decide whether they want to accept messages from non-friends. Similarly, when creating group chats, administrators can choose whether new members can see the conversation history or only messages from when they joined.



## System Architecture

## System Architecture

nextTalk follows a modern full-stack architecture with clear separation of concerns.

The backend serves as a REST API with real-time capabilities via Socket.IO, handling authentication, user management, conversations, and live messaging. The frontend is a single-page application that communicates with the backend through HTTP requests and WebSocket connections for live updates. The system uses Google Cloud Storage for media file storage, while OpenRouter handles AI integration.

Both the frontend and backend share validation schemas and response formats via a shared folder, which helps maintain consistency and reduces duplication.

## 1. Backend

### 1.1 Overall Architecture

The backend is an Express server with TypeScript that uses MongoDB for storage. The code is organized by features—each feature like auth, users, or conversations has its own folder with a service (business logic), controller (request handling), and routes. This makes it easier to find and maintain code.

The backend provides a REST API for typical operations like sending messages and managing friends, plus a Socket.IO server for real-time updates. When someone sends a message, Socket.IO broadcasts it instantly to other users in the conversation.

For file storage, the backend uses Google Cloud Storage. Instead of uploading files directly to the backend, the frontend gets a signed URL from the backend and uploads directly to the cloud. This keeps the backend lightweight and avoids storing large files on the server.

### 1.2 How Users Log In and Stay Logged In

When a user registers or logs in, the backend creates a short-lived JWT token (access token) and a longer-lived refresh token stored as a cookie. The access token is sent with every request to prove the user is authenticated. When the access token expires, the frontend uses the refresh token to get a new one without making the user log in again.

On startup, the frontend automatically tries to refresh the token and fetch the user's profile. If this succeeds, the user stays logged in even after closing and reopening the browser. If it fails, the user is sent to the login page.

### 1.3 Users, Friends, and Privacy Settings

Users can update their profile (name, avatar), search for other users by username, and manage friendships. Friendships work through requests—the user sends a request, and the other person accepts or declines.

There's also a focus mode that users can toggle to show they're busy or away.

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/v1/auth/register` | Create a new account |
| `POST` | `/api/v1/auth/login` | Log in |
| `GET` | `/api/v1/users/me` | Get the user's profile |
| `PATCH` | `/api/v1/users/me` | Update the user's profile |
| `GET` | `/api/v1/users/search` | Search for users |
| `POST` | `/api/v1/friends/request` | Send a friend request |
| `PATCH` | `/api/v1/friends/request/:id` | Accept or decline a request |
| `GET` | `/api/v1/friends` | List the user's friends |

### 1.4 Conversations and Messages

nextTalk supports two types of chats: direct messages between friends and group chats with multiple people.

For direct messages, the user can enable `allowMessageFromNonFriends` flag. If this is turned off, only people on the user's friends list can start a direct conversation with the user.

For group chats, one person creates the group and becomes the admin. Admins can add or remove members. Here's the important part: admins can toggle `allowHistoryForNewMembers`. If it's on, new members can see all previous messages. If it's off, new members only see messages from when they joined. This gives groups control over what information is shared with newcomers.

Messages can be text or media (images, audio, files). When sending media, the message includes a URL and file info, but the actual file is stored in Google Cloud Storage, not on the backend.

| Method | Path | Description |
|--------|------|-------------|
| `POST` | `/api/v1/conversations` | Create a chat |
| `GET` | `/api/v1/conversations` | List the user's chats |
| `GET` | `/api/v1/conversations/:id/messages` | Get message history |
| `POST` | `/api/v1/conversations/:id/messages` | Send a message |
| `PATCH` | `/api/v1/conversations/:id/settings` | Toggle history visibility |
| `POST` | `/api/v1/media/upload-url` | Get a URL to upload a file |
| `GET` | `/api/v1/conversations/:id/messages/:messageId/media-url` | Get a URL to view a file |

### 1.5 Real-Time Updates with Socket.IO

Socket.IO keeps the chat experience live. When the user sends a message, it appears instantly for everyone in the conversation without them having to refresh. The same goes for typing indicators and read receipts.

The frontend connects to Socket.IO when the app starts and joins a room for each conversation it opens. The backend broadcasts events like `message:new` and `typing:start` to everyone in that room.

### 1.6 AI Features

The backend has two AI endpoints that use OpenRouter to power them. One endpoint summarizes the recent messages in a conversation, and the other answers questions, optionally using a conversation as context. Both are rate-limited to prevent abuse and only send the last N messages to the AI service to keep things private.

### 1.7 Testing

The backend uses Vitest and Supertest for testing. Tests run against a separate test database  so they don't affect real data. File uploads to Google Cloud are mocked so tests don't actually upload files. The test suite covers authentication, users, friendships, messages, and AI features.

## 2. Frontend

### 2.1 How the Frontend is Built

The frontend is a React app written in TypeScript. It uses Redux to manage state and RTK Query to handle API requests and caching.

Forms use `react-hook-form` with the same validation schemas from the backend, so validation rules are consistent on both sides. Styling is done with Tailwind CSS.

The code is organized by features, just like the backend. For example, all conversation-related components, API calls, and hooks are in the `conversations` folder.

### 2.2 Responsive and Accessible Design

The frontend is designed mobile-first using Tailwind CSS utility classes. Layouts begin as single-column stacks on small screens and gradually expand into multi-column sidebars as the viewport grows, so the chat interface feels like a native app on phones while still making full use of desktop width. A custom color palette defines a warm brownish primary and a complementary secondary color, giving nextTalk a consistent, friendly look across buttons, toggles, and accent elements. Touch targets such as send buttons and checkboxes are large enough for comfortable tapping, and form inputs include clear focus states so keyboard navigation is easy to follow. Readable font sizes and adequate spacing keep the interface comfortable on any device. Color contrast, focus rings, and semantic HTML help ensure the app remains friendly for keyboard and screen-reader users. By testing from narrow phone widths upward, the design stays usable and accessible without requiring a separate mobile-only layout.

### 2.3 Logging In and Staying Logged In

The login and registration pages are simple forms. When the user submits, the app sends the user's credentials to the backend, gets back a token, and stores it. The token is automatically sent with every request.

After a page reload, the app tries to refresh the token and fetch the user's profile. While this is happening, a loading indicator appears so the page doesn't flicker. If the refresh fails, the user is sent back to the login page.

The refresh token is stored as an `HttpOnly` cookie, which means JavaScript can't read it. This is a security feature that prevents XSS attacks from stealing the user's token.

### 2.4 The Chat Interface

The main chat page shows a list of conversations on the left. Clicking one opens the chat on the right, where the user can see message history and send new messages.

Messages are displayed based on their type. Text messages are shown as bubbles, images are displayed with lazy-loaded URLs (so they only load when the user scrolls to them), audio files have a player, and other files are shown as download links.

At the bottom is a message composer. The user can type text, attach images, attach files (PDF or Word documents), or record audio directly in the browser using the MediaRecorder API.

### 2.5 Creating New Chats

There's a plus icon in the header that takes the user to a page for creating new chats. The user can either add a new friend or create a group.

To add a friend, the user searches for their username, and the app auto-fills their name. The user then sends them a friend request.

To create a group, the user selects friends from a list of checkboxes. The user needs at least one other person (so the group has at least two people, including the user). The user can also toggle whether new members can see old messages.

### 2.6 Profile and Privacy Settings

The profile page lets the user change their name and avatar. It also has two important toggles:

1. **Focus Mode**: Tells others the user is busy or away
2. **Allow Messages from Non-Friends**: Controls whether people who aren't the user's friends can message the user

The user's username and email are shown but can't be changed.

### 2.7 Uploading Files

When the user attaches a file to a message, the frontend doesn't upload it to the backend. Instead, it asks the backend for a signed URL from Google Cloud Storage, uploads the file directly there, and then sends the message with the file's location.

When viewing a message with an attachment, the frontend gets another signed URL to view the file. This keeps the backend from having to handle large files; The private buckets in the cloud make sure that the media data remains secure.

### 2.8 Real-Time Chat

The frontend connects to Socket.IO when it starts. When the user opens a conversation, it joins a room for that conversation. It then listens for events like new messages, read receipts, and typing indicators.

When someone sends a message, Socket.IO broadcasts it to everyone in the room, and it appears instantly without needing to refresh.

### 2.9 Testing

The frontend uses Vitest and React Testing Library. Tests mock the API and Socket.IO so they don't make real requests. They focus on testing user interactions and important features rather than implementation details.

## Reflection

Building nextTalk taught me a lot about full-stack web development. On the backend, I learned how to structure an Express app with services and controllers, handle authentication with JWTs, and use MongoDB with Mongoose. I also learned about real-time communication with Socket.IO and how to integrate with external services like Google Cloud Storage and OpenRouter.

On the frontend, I got better at React patterns like hooks and state management with Redux. I learned how RTK Query handles caching and synchronization, and how to build forms that validate on both client and server. The monorepo setup showed me how to share code between backend and frontend effectively.

The biggest challenge was handling real-time updates and keeping the UI in sync with the server. Using Socket.IO for events and Redux for state made this much easier. I also learned the importance of testing—writing tests early caught bugs I would have missed otherwise. Overall, this project gave me a solid foundation in building modern web applications with TypeScript, Express, React, and cloud services.
