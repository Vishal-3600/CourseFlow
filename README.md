# CourseFlow — Course Delivery & Enrollment Platform

CourseFlow is a full-stack web application for online course delivery and enrollment. Instructors can create and manage courses with structured modules and lessons, while students can browse, enroll, and track their learning progress.

## Tech Stack

| Layer    | Technology                    |
|----------|-------------------------------|
| Frontend | React 18 + Vite 5, React Router, Axios, Tailwind CSS |
| Backend  | Spring Boot 3, Spring Security, Spring Data JPA |
| Database | MySQL 8                       |
| Auth     | JWT (JSON Web Tokens)         |
| Build    | Maven (backend), npm (frontend) |

## Prerequisites

- **Java 21** (JDK)
- **Node.js 18+** and npm
- **MySQL 8**
- **Maven 3.9+**

## Local Setup

### 1. Clone the repository

```bash
git clone <repo-url>
cd LearnPro
```

### 2. Configure environment variables

Copy the example environment file and fill in your values:

```bash
cp .env.example .env
```

See the [Environment Variables](#environment-variables) section below for details.

### 3. Database setup

Create the MySQL database:

```sql
CREATE DATABASE courseflow;
```

Flyway migrations run automatically on backend startup and will create all required tables.

### 4. Backend

```bash
cd backend
mvn clean install
mvn spring-boot:run
```

The API server starts at `http://localhost:8080`.

### 5. Frontend

```bash
cd frontend
npm install
npm run dev
```

The dev server starts at `http://localhost:5173`.

## Environment Variables

All environment variables are documented in [`.env.example`](.env.example):

| Variable                | Description                              | Default                        |
|-------------------------|------------------------------------------|--------------------------------|
| `DB_URL`                | JDBC connection string for MySQL         | `jdbc:mysql://localhost:3306/courseflow` |
| `DB_USERNAME`           | Database username                        | `root`                         |
| `DB_PASSWORD`           | Database password                        | *(empty)*                      |
| `JWT_SECRET`            | Secret key for signing JWTs (≥256 bits)  | —                              |
| `JWT_EXPIRATION`        | JWT token expiration in milliseconds     | `86400000` (24 hours)          |
| `SERVER_PORT`           | Backend server port                      | `8080`                         |
| `CORS_ALLOWED_ORIGINS`  | Allowed CORS origins                     | `http://localhost:5173`        |
| `VITE_API_BASE_URL`     | Frontend → Backend API base URL          | `http://localhost:8080`        |

## Running Tests

### Backend

```bash
cd backend
mvn test
```

### Frontend

```bash
cd frontend
npm run test
```

## Project Structure

```
LearnPro/
├── backend/               # Spring Boot API
│   ├── src/
│   │   ├── main/
│   │   │   ├── java/      # Application source code
│   │   │   └── resources/ # Config & Flyway migrations
│   │   └── test/          # Unit & integration tests
│   └── pom.xml
├── frontend/              # React + Vite SPA
│   ├── src/
│   │   ├── components/    # Reusable UI components
│   │   ├── pages/         # Route-level page components
│   │   ├── services/      # API client layer
│   │   └── App.jsx
│   ├── package.json
│   └── vite.config.js
├── docs/                  # Project documentation
├── .env.example           # Environment variable template
├── .gitignore
├── README.md
└── SUBMISSION.md
```

## Documentation

Detailed documentation is available in the [`/docs/`](docs/) folder:

- [Architecture](docs/architecture.md) — System architecture and design
- [Database Schema](docs/schema.md) — Entity-relationship model and table definitions
- [Project Plan](docs/plan.md) — Development plan and milestones
- [Decisions](docs/decisions.md) — Architectural decision records
- [AI Prompts](docs/ai-prompts.md) — AI-assisted development prompts and logs
