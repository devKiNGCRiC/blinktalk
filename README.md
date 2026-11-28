# 💬 BlinkTalk: Random Stranger Chat

Open the site, get matched with a random person, talk, and hit **Next**. No account needed. Signing up is optional and unlocks unlimited chats, filters and friends.

![BlinkTalk stranger chat with an icebreaker, a reaction and a typing indicator](docs/screenshots/stranger-chat.png)

## ✨ Features

**Stranger chat (everyone)**
- One tap to match with a random person. No login wall.
- **Interest tags:** matched with someone who shares one for a few seconds, then with anyone
- A live **"N online"** count and a search timer while you wait, with **Widen search** when filters find nobody
- A **typing indicator** and an **icebreaker** question you can drop into your message box and edit
- **Reactions** on messages (❤️ 😂 😮 😢 👍 🔥), and Save chat / Report / Leave in a **⋯ menu**
- **Esc Esc** to skip on desktop, **tap Next twice** on phones (so a mis-tap can't end a good chat)
- A **"New messages"** button when you've scrolled up, and your unsent text is kept for each chat
- A dot on the **Meet** tab when something happens in your stranger chat while you're on another tab

**Safety**
- **Report** (spam, harassment, sexual content, under 18, other) also skips the chat
- 3 reports from different people in 24 hours → a **24-hour ban** (account, device and IP)
- Bad-word filter, and links from anonymous users are removed
- A warning before you send something that looks like a phone number or email
- Rate limits on messages, on Next, and on login/signup
- An 18+ and rules checkbox before the first chat

**Anonymous vs. signed up**

| | Anonymous | Signed up |
|---|---|---|
| Stranger chats per day | 15 | Unlimited |
| Interest tags | 1 | Up to 5 |
| Gender / country filter | – | ✓ |
| Language matching | – | ✓ |
| First in the queue when busy | – | ✓ |
| Send links | – | ✓ |
| Shown to the stranger as | "Stranger" | Name, avatar, country flag |
| Add friend after a chat | – | ✓ (both must accept) |
| Friends list with history, ✓✓ read receipts, replies, reactions | – | ✓ |

**Friends**
- Search your friends, and tap a friend's name to see their **profile** (bio, country, last seen)
- Replies, reactions, copy, and delete for me / **delete for everyone** (asks first, since it can't be undone)
- Unfriend or **Block** from the ⋯ menu; blocked people can't message you

**Account**
- **Forgot password:** a 6-digit code by email, valid for 15 minutes and locked after 5 wrong tries
- Forms tell you what's missing next to each field instead of greying out the button
- Settings keep unsaved profile edits (with a Save / Discard bar), list the people you blocked, and let you **delete your account** with your friendships and private messages

**Everything else:** 5 themes (Midnight Neon, Sunset, Clean Light, Matcha, Y2K Pink), profiles with generated avatars, presence and unread badges, automatic reconnects, a phone layout with a bottom tab bar, and keyboard-friendly dialogs and menus.

## 📸 Screenshots

| Start a chat | Meet a signed-up stranger |
|---|---|
| ![Start screen with an interest tag, account perks, the 18+ checkbox and the live online count](docs/screenshots/start.png) | ![Chat with a signed-up stranger: name, country and an Accept friend button](docs/screenshots/friend-request.png) |
| **Friends you made in stranger chat** | **Sign up** |
| ![Friends list with a private chat and read receipts](docs/screenshots/friends.png) | ![Sign-up screen with field hints and a live password checklist](docs/screenshots/signup.png) |
| **Settings** | **On your phone** |
| ![Settings: section links, avatar, display name, bio, gender, country and language](docs/screenshots/settings.png) | <img src="docs/screenshots/mobile-start.png" alt="Phone: start screen" width="49%"> <img src="docs/screenshots/mobile-chat.png" alt="Phone: stranger chat" width="49%"> |

**Five themes:** Midnight Neon (above), Sunset, Clean Light, Matcha and Y2K Pink.

| Sunset | Clean Light | Matcha | Y2K Pink |
|---|---|---|---|
| ![Sunset theme](docs/screenshots/theme-sunset.png) | ![Clean Light theme](docs/screenshots/theme-light.png) | ![Matcha theme](docs/screenshots/theme-matcha.png) | ![Y2K Pink theme](docs/screenshots/theme-y2k.png) |

## 🛠️ Tech Stack

| Part | Tech |
|---|---|
| Frontend | React 19, Vite, CSS Modules + CSS variables for themes, Socket.IO client |
| Backend | Node.js, Express, Socket.IO |
| Database | MongoDB with Mongoose |
| Auth | JWT (also used to authenticate the socket connection) |
| Email | Nodemailer over SMTP (password reset codes) |
| Tests | `node:test` + in-memory MongoDB for the backend, Vitest for the frontend |

## 🚀 Getting Started

### Prerequisites
- Node.js **20.19 or newer**
- MongoDB, either installed locally or a free [MongoDB Atlas](https://www.mongodb.com/cloud/atlas) cluster

### Setup

```bash
git clone https://github.com/devKiNGCRiC/blinktalk.git
cd blinktalk
npm install                 # backend dependencies
npm install --prefix client # frontend dependencies
cp .env.example .env        # then set MONGODB_URI and JWT_SECRET (see below)
```

On Windows Command Prompt, use `copy .env.example .env` instead of `cp`. Step-by-step Windows instructions are in [Run it from VS Code on Windows (cmd)](#run-it-from-vs-code-on-windows-cmd).

### Environment variables

| Variable | Default | What it does |
|---|---|---|
| `MONGODB_URI` | `mongodb://localhost:27017/blinktalk` | Database connection |
| `JWT_SECRET` | (required) | Signs login tokens. Use a long random string |
| `PORT` | `5000` | API + app port |
| `ANON_DAILY_LIMIT` | `15` | Stranger chats per day for anonymous users |
| `STRANGER_TAG_WAIT_MS` | `5000` | How long to look for a shared interest before matching anyone |
| `STRANGER_FILTER_WAIT_MS` | `15000` | When to ask "Widen your search?" |
| `STRANGER_SEARCH_COOLDOWN_MS` | `1500` | Minimum time between two Next presses |
| `REPORT_BAN_THRESHOLD` | `3` | Reports from different people (in 24 h) that trigger a 24 h ban |
| `AUTH_RATE_LIMIT` | `20` | Login/signup attempts per IP every 10 minutes |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `MAIL_FROM` | (off) | Email for password reset codes. Without `SMTP_HOST`, development servers print the code in the console |
| `TRUST_PROXY` | (off) | Set to `1` behind a proxy (Render, Railway, Nginx) so limits use the real IP |

### Run in development

```bash
npm run dev
```

This starts the API on http://localhost:5000 and the React app on **http://localhost:5173** (open this one). Both reload when you save a change.

### Run in production mode

```bash
npm run build   # builds the React app into client/dist
npm start       # serves the app + API on http://localhost:5000
```

### Run it from VS Code on Windows (cmd)

1. Open the `BlinkTalk` folder in VS Code (**File → Open Folder…**).
2. Open a terminal with **Terminal → New Terminal** (or <kbd>Ctrl</kbd>+<kbd>`</kbd>). If it opens PowerShell, click the **⌄** next to the **+** in the terminal panel and choose **Command Prompt**. To make cmd the default, run **Terminal: Select Default Profile** from the Command Palette (<kbd>Ctrl</kbd>+<kbd>Shift</kbd>+<kbd>P</kbd>) and pick **Command Prompt**.
3. Check that Node.js is 20.19 or newer:
   ```cmd
   node -v
   ```
4. Install the dependencies (first time only):
   ```cmd
   npm install
   npm install --prefix client
   ```
5. Create your settings file (first time only), then open `.env` in VS Code and set `MONGODB_URI` and `JWT_SECRET`:
   ```cmd
   copy .env.example .env
   ```
   - **Local MongoDB:** keep `MONGODB_URI=mongodb://localhost:27017/blinktalk` and make sure the **MongoDB** service is running (search "Services" in the Start menu).
   - **MongoDB Atlas:** paste your `mongodb+srv://…` connection string.
   - **JWT_SECRET:** run `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` and paste the result.
6. Start the app:
   ```cmd
   npm run dev
   ```
   Wait for **MongoDB Connected** in the terminal, then open **http://localhost:5173** (or <kbd>Ctrl</kbd>+click the link in the terminal).
7. To stop it, click in the terminal, press <kbd>Ctrl</kbd>+<kbd>C</kbd>, and answer `Y` if cmd asks "Terminate batch job".

**Try stranger chat by yourself:** open http://localhost:5173 in a normal window and in a private (Incognito / InPrivate) window, press **Start chatting** in both, and they match each other.

**Try password reset without an email account:** leave `SMTP_HOST` empty, click **Forgot password?**, and the 6-digit code is printed in the VS Code terminal.

**Common problems**

| You see | Fix |
|---|---|
| `'node' is not recognized` | Install Node.js from [nodejs.org](https://nodejs.org), then close and reopen VS Code |
| `MongooseServerSelectionError` or `ECONNREFUSED 127.0.0.1:27017` | MongoDB isn't running. Start the MongoDB service, or use an Atlas connection string |
| `EADDRINUSE: address already in use :::5000` | An older copy is still running. Close that terminal, or set `PORT=5001` in `.env` |
| The page opens but Start chatting stays on "Connecting…" | Open http://localhost:5173 (not 5000) while using `npm run dev`, and check the terminal for errors |

## 🧪 Tests

```bash
npm test
```

This runs the backend unit and integration tests (matching, limits, reports, friends, messaging, password reset, account deletion) against a throwaway in-memory MongoDB, so no database setup is needed. The first run downloads a MongoDB binary. It then runs the frontend unit tests (formatting, grouping, form validation, drafts).

## 📁 Project Structure

```
BlinkTalk/
├── backend/
│   ├── config/          # Database, JWT and email (mailer) helpers
│   ├── controllers/     # REST API logic
│   ├── middleware/      # Auth + input validation
│   ├── models/          # Mongoose schemas (User, Message, Room, UsageCounter, Report, Ban)
│   ├── routes/          # REST endpoints
│   ├── socket/          # Real-time events for friends (messages, receipts, typing, reactions)
│   ├── stranger/        # Stranger chat: matcher, moderation, rate limits, socket handler
│   └── server.js        # Entry point, also serves client/dist
├── client/              # React + Vite app
│   └── src/
│       ├── api/         # REST calls
│       ├── context/     # Auth, socket, theme, toast and chat state
│       ├── components/  # Avatar, Composer, Menu, Modal, PasswordInput, …
│       ├── features/    # auth, sidebar, chat (friends), stranger, settings
│       ├── lib/         # Helpers (formatting, grouping, themes, validation, drafts, focus trap)
│       └── styles/      # Theme variables + global styles
├── tests/               # Backend unit (tests/unit) and integration tests
└── docs/                # Design spec, plan and README screenshots
```

## 🌐 Deployment (Render + MongoDB Atlas)

1. Create a free MongoDB Atlas cluster and copy its connection string.
2. On [Render](https://render.com), create a **Web Service** from this GitHub repository:
   - **Build command:** `npm install && npm run build`
   - **Start command:** `npm start`
   - **Environment variables:** `MONGODB_URI`, `JWT_SECRET` (a long random string), `NODE_ENV=production`, `TRUST_PROXY=1`
   - **For password reset emails:** `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS` and `MAIL_FROM` from any SMTP provider (for example Gmail with an app password, Brevo or Mailgun). Without them, reset codes can't be delivered in production.
3. Deploy. The one service serves both the API and the React app.

To generate a JWT secret:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## 🗺️ Roadmap

See [ROADMAP.md](ROADMAP.md). Ideas for later: premium plans (filters could move there), image sharing between friends, and group rooms coming back.

## 📝 License

[MIT](LICENSE)

## 👨‍💻 Author

Created by [devKiNGCRiC](https://github.com/devKiNGCRiC), MCA student, India.
