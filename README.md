# Attendance_System
IT is both mobile and web application

| Folder | What it is |
|---|---|
| `apps/api` | Node.js / Express backend (port 5000) |
| `apps/web` | Angular admin app (port 4200) |
| `apps/mobile` | Flutter app |

## First-time setup

Needs Node.js, MySQL (8.0 recommended, 5.5 also works), and Flutter (for mobile).

1. Run `npm install` in this folder.
2. Copy `apps/api/.env.example` to `apps/api/.env`, then fill in `DB_PASS` and `JWT_SECRET`.
3. Run `npm run db:setup` to create the database, or update an existing one. It keeps your data.
4. Run `npm run db:seed` to add the default company and the first login: `admin` / `admin123`. Change this password after signing in.

## Run

| Command | What it does |
|---|---|
| `npm run dev` | Starts the backend and web app together |
| `npm run dev:api` | Backend only |
| `npm run dev:web` | Web app only |
| `npm run dev:mobile` | Flutter app |

### Mobile app and the backend address

The app calls `http://localhost:5000/api` by default, which a phone or emulator cannot reach on its own.

- Android phone over USB, or emulator: run `adb reverse tcp:5000 tcp:5000`, then `npm run dev:mobile`.
- Phone on the same Wi-Fi: run `npm run dev:mobile -- --dart-define=API_URL=http://<your-pc-ip>:5000/api`.
