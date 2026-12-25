# tieBreak

A TypeScript React group polling app. Polls and account profiles are stored in MongoDB; public vote links work without an account. Poll changes are sent to connected browsers over WebSockets.

## Configure MongoDB

1. Create a MongoDB Atlas cluster (or use a MongoDB server you control).
2. In Atlas, create a database user and allow your development IP in Network Access.
3. Copy `.env.example` to `.env`.
4. Replace the placeholder `MONGODB_URI` with your MongoDB connection string. Keep `.env` private; do not commit it or paste the URI into chat.

The app uses the `tiebreak` database by default. Collections are created automatically:

- `polls` stores polls and votes.
- `profiles` stores the editable name, email, and avatar for this browser profile.

## Run locally

Install dependencies with `npm install`, then run `npm run typecheck` to check the TypeScript. Start the API/WebSocket server and Vite together with `npm run dev`. Vite serves the UI and proxies `/api` and `/ws` to the TypeScript backend on port 3001.

For production, run `npm start`. This builds the frontend and serves the app, API, and WebSocket endpoint on the port configured by `PORT` (3001 by default).

You can check the backend connection at `/health`; it should return `database: "mongodb"`.

## Important limitations

This starter demo does not implement real authentication or authorization. A saved profile is keyed to a browser-generated ID, not a verified account. Do not store sensitive user information or deploy publicly with private polls until authentication and per-poll access controls are added. Use MongoDB Atlas IP allowlisting and a database user with permissions limited to this app's database.
