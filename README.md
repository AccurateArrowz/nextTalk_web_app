# NexTalk - Real-Time Chat Application

A modern, full-stack web application for real-time messaging and social networking. Built with Express.js, React, TypeScript, and Socket.IO for seamless real-time communication.

## Overview

NexTalk is a feature-rich chat platform that enables users to connect, communicate, and manage conversations in real-time. The application demonstrates best practices in modern web development with a monorepo architecture, comprehensive testing, and production-ready infrastructure.

## Key Features

- **Real-Time Messaging**: Instant message delivery using Socket.IO
- **User Authentication**: Secure JWT-based authentication with refresh tokens
- **Friendship Management**: Add, manage, and interact with friends
- **Conversation Management**: Create and manage group and direct conversations
- **User Profiles**: Customizable user profiles with avatars
- **Responsive Design**: Mobile-friendly UI built with React and Tailwind CSS
- **Type Safety**: Full TypeScript implementation across frontend and backend
- **Comprehensive Testing**: Unit and integration tests with high coverage

## Tech Stack

### Backend
- **Runtime**: Node.js
- **Framework**: Express.js 5.x
- **Language**: TypeScript
- **Database**: MongoDB with Mongoose ODM
- **Real-Time**: Socket.IO
- **Authentication**: JWT (jsonwebtoken)
- **Testing**: Vitest + Supertest
- **Additional**: Rate limiting, CORS, Helmet for security

### Frontend
- **Framework**: React 18.x
- **Build Tool**: Vite
- **Language**: TypeScript
- **State Management**: Redux Toolkit
- **Routing**: React Router v6
- **Forms**: React Hook Form + Zod validation
- **Real-Time**: Socket.IO Client
- **Styling**: Tailwind CSS
- **Testing**: Vitest + React Testing Library

### Shared
- **Workspace Package**: Shared types, schemas, and utilities
- **Validation**: Zod schemas for type-safe request/response validation

## Project Structure

```
nextTalk-web-app/
├── backend/                 # Express.js API server
│   ├── src/
│   │   ├── features/       # Domain features (auth, users, conversations, messages)
│   │   ├── routes/         # API route aggregation
│   │   ├── middleware/     # Auth, error handling, 404
│   │   ├── config/         # Environment, database, JWT setup
│   │   ├── app.ts          # Express app configuration
│   │   └── server.ts       # HTTP server bootstrap
│   └── package.json
├── frontend/                # React application
│   ├── src/
│   │   ├── features/       # Feature-based modules
│   │   ├── lib/            # Utilities (axios, socket, hooks)
│   │   ├── components/     # Reusable React components
│   │   └── App.tsx         # Root component
│   └── package.json
├── shared/                  # Monorepo workspace package
│   └── src/
│       ├── request.types.ts    # API response/error shapes
│       └── schemas/            # Zod validation schemas
└── package.json            # Monorepo root configuration
```

## Getting Started

### Prerequisites
- Node.js 18+ and npm/yarn
- MongoDB instance (local or cloud)

### Installation

1. **Clone the repository**
   ```bash
   git clone <repository-url>
   cd nextTalk-web-app
   ```

2. **Install dependencies**
   ```bash
   npm install
   ```

3. **Backend Setup**
   ```bash
   cd backend
   cp .env.example .env
   # Configure environment variables (MONGO_URI, JWT_SECRET, PORT, etc.)
   npm run dev
   ```

4. **Frontend Setup**
   ```bash
   cd frontend
   cp .env.example .env
   # Adjust API_URL if needed (default: http://localhost:3000)
   npm run dev
   ```

5. **Access the application**
   - Frontend: http://localhost:5173
   - Backend API: http://localhost:3000

## Available Scripts

### Backend
```bash
npm run dev              # Start development server with hot reload
npm run build           # Compile TypeScript to JavaScript
npm run start           # Run compiled server
npm run typecheck       # Type check without emitting files
npm run test            # Run all tests
npm run test:unit       # Run unit tests only
npm run test:integration # Run integration tests against MongoDB
npm run test:coverage   # Generate coverage reports
```

### Frontend
```bash
npm run dev             # Start development server
npm run build           # Build for production
npm run preview         # Preview production build
npm run lint            # Run ESLint
npm run test            # Run tests
npm run test:ui         # Run tests with UI
npm run test:coverage   # Generate coverage reports
```

## Architecture Highlights

### Backend Architecture
- **Feature-Based Organization**: Each domain (auth, users, conversations) is self-contained
- **Thin Controllers**: Route handlers delegate business logic to services
- **Shared Contracts**: Request/response shapes and validation schemas in the workspace package
- **Environment Configuration**: Centralized config management with validation
- **Middleware Pipeline**: Auth, error handling, and 404 middleware

### Frontend Architecture
- **Redux State Management**: Centralized state for auth, conversations, and messages
- **Feature Modules**: Self-contained feature folders with components and logic
- **Axios Client**: Single shared instance for all API calls
- **Socket.IO Integration**: Real-time event handling with proper auth
- **Form Validation**: Zod schemas with React Hook Form integration

## API Endpoints

### Authentication
- `POST /api/v1/auth/register` - Register new user
- `POST /api/v1/auth/login` - Login user
- `POST /api/v1/auth/refresh` - Refresh access token
- `GET /api/v1/auth/me` - Get current user profile

### Users
- `GET /api/v1/users/:id` - Get user profile
- `PUT /api/v1/users/:id` - Update user profile

### Friendships
- `POST /api/v1/friendships` - Send friend request
- `GET /api/v1/friendships` - Get friends list
- `PUT /api/v1/friendships/:id` - Accept/reject friend request

### Conversations
- `POST /api/v1/conversations` - Create conversation
- `GET /api/v1/conversations` - List user conversations
- `GET /api/v1/conversations/:id` - Get conversation details

### Messages
- `POST /api/v1/messages` - Send message
- `GET /api/v1/conversations/:id/messages` - Get conversation messages

## Environment Variables

### Backend
```
PORT=3000
MONGO_URI=mongodb://localhost:27017/nexttalk
JWT_SECRET=your-secret-key
CLIENT_ORIGIN=http://localhost:5173
NODE_ENV=development
```

### Frontend
```
VITE_API_URL=http://localhost:3000
```

## Testing

The project includes comprehensive test coverage:

- **Backend**: Unit tests for services, integration tests for API endpoints
- **Frontend**: Component tests, hook tests, and integration tests
- **Run tests**: `npm run test` in respective directories
- **Coverage**: `npm run test:coverage` for coverage reports

## Code Conventions

- **File Naming**: kebab-case for files
- **Code Naming**: PascalCase for types/interfaces, camelCase for variables/functions
- **Imports**: Absolute imports using path aliases
- **Error Handling**: Centralized error middleware on backend
- **Validation**: Zod schemas for all user inputs

## Security Features

- **JWT Authentication**: Secure token-based auth with refresh tokens
- **CORS**: Configured for specific origins
- **Helmet**: Security headers middleware
- **Rate Limiting**: Endpoint rate limiting to prevent abuse
- **Password Hashing**: bcryptjs for secure password storage
- **Environment Secrets**: Sensitive data kept in environment variables

## Contributing

When adding new features:
1. Maintain feature-based folder structure
2. Add tests alongside implementation
3. Use existing patterns and conventions
4. Keep route handlers thin
5. Validate inputs with Zod schemas


