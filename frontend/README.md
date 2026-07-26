# NexTalk frontend — auth slice

## Install

```bash
npm install
```

`package.json` already lists everything used here (axios, socket.io-client, react-router-dom,
react-hook-form, @hookform/resolvers, zod, clsx, tailwind-merge, tailwindcss/postcss/autoprefixer).

Then:

```bash
cp .env.example .env   # adjust URLs if your API isn't on localhost:3000
npm run dev
```

**One thing `npm install` won't do for you:** `@nexttalk/shared` isn't in `package.json` because it's
your monorepo's workspace package, not an npm registry package — add it the way your monorepo already
links workspaces (e.g. `"@nexttalk/shared": "*"` with npm/yarn workspaces, or `"workspace:*"` with pnpm)
in the `dependencies` block, then reinstall. This code imports `loginUserSchema`, `registerUserSchema`,
`LoginUserInput`, `RegisterUserInput` from it directly and won't build until that link exists.

## Things to double check on your end

1. **No `/auth/me` endpoint documented.** `/auth/refresh` only returns `{ accessToken }`, not the
   user object. That means after a hard page reload, `AuthContext` knows the user IS authenticated
   (refresh succeeded) but has no profile data to show — `HomePage` currently renders a placeholder
   in that case. Cleanest fix: add a `GET /api/v1/auth/me` (auth required) that returns the same
   `user` shape as login/register, and I'll wire it into the boot effect in `AuthContext.tsx`.

2. **Socket auth contract.** I'm sending the access token as `{ auth: { token } }` on socket
   connection (the common Socket.IO pattern) — confirm this matches what your backend's
   `io.use(...)` middleware actually reads. If it expects the token elsewhere, it's a one-line change
   in `lib/socket/socket-client.ts`.

3. **Auth loading state.** The auth provider now exposes an `isLoading` flag while the initial refresh
   check is in progress, so screens can show a consistent loading UI before deciding whether the user
   is authenticated or not.

3. **`avatarUrl`** in `registerUserSchema` is a plain optional string (not URL-validated) per the
   schema you shared — the register form doesn't collect it yet since there's no file/URL input
   spec'd. Say if you want an avatar URL field added.

4. `apiClient` in `lib/axios/api-client.ts` is the single shared axios instance — every future
   feature (messages, conversations, friendships) should build its `api/*.ts` on top of this one,
   not create new axios instances.
