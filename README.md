# CSE343 Web Development — Lab 10

Dockerized Express + MongoDB Posts API (from Lab 9) with a React + Vite frontend (`client/`), automated Jest + Supertest + Docker build CI via GitHub Actions, and Railway deployment configuration.

## Author

- **Name:** Seif Emad Eldin Sallam
- **Email:** `24p0386@eng.asu.edu.eg`

## Environment Variables

Copy `.env.example` to `.env` for local development (never commit `.env`):

| Variable | Description | Default |
| --- | --- | --- |
| `PORT` | HTTP port the server binds to on `0.0.0.0` | `5000` |
| `MONGO_URI` | MongoDB connection string (`MONGODB_URI` also supported as fallback) | — |
| `MONGO_DB` | MongoDB database name | `lab10` |
| `MONGO_COLLECTION` | Collection storing posts | `posts` |
| `CLIENT_URL` | Allowed CORS origin(s), comma-separated | Allow all when unset |

Frontend build variable (`client/`):

| Variable | Description | Default |
| --- | --- | --- |
| `VITE_API_URL` | Base URL of the deployed backend API | `http://localhost:5000` |

## Run Tests Locally

```powershell
npm ci
npm test
```

## Run with Docker (Backend Only)

```powershell
docker build -t lab10-backend .
docker run -p 5000:5000 --env-file .env lab10-backend
```

## Run Full Stack with Docker Compose (MongoDB + Backend + Frontend)

```powershell
docker compose up --build
```

- Backend API: `http://localhost:5000` (health check: `http://localhost:5000/api/health`)
- Frontend UI: `http://localhost:3000`
- MongoDB: `mongodb://localhost:27017/lab10`

## API Endpoints

| Method | Path | Description |
| --- | --- | --- |
| `GET` | `/` | API info |
| `GET` | `/api/health` | Health check (`{ "status": "ok" }`) |
| `POST` | `/posts` | Create a post |
| `GET` | `/posts` | List all posts |
| `GET` | `/posts/:id` | Get a single post |
| `PUT` | `/posts/:id` | Update a post |
| `DELETE` | `/posts/:id` | Delete a post |
| `POST` | `/posts/:id/comments` | Add a comment |
| `GET` | `/posts/:id/comments` | List comments on a post |

## Railway Deployment

1. **Backend service** (repo root `/`):
   - Connect GitHub repo `Seif-Sallam-1/Lab10_Web`
   - Add MongoDB service (`+ New` → `Database` → `MongoDB`)
   - Set variable `MONGO_URI=${{MongoDB.MONGO_URL}}`
   - Generate a public domain under **Settings → Networking**
   - Enable **Wait for CI** under **Settings**
2. **Frontend service (Bonus)** (Root Directory `/client`):
   - Set build variable `VITE_API_URL=https://<backend-domain>.up.railway.app`
   - Generate a public domain under **Settings → Networking**
   - Set `CLIENT_URL=https://<frontend-domain>.up.railway.app` on the backend service
