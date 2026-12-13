# DataForge

DataForge is a full-stack data research platform for collecting, ingesting, cleaning, processing, visualizing, analyzing, and reporting on datasets.

## Features

- Dynamic field forms and mobile submissions
- CSV, XLSX, JSON, and Parquet dataset uploads
- Automated data profiling and immutable cleaning versions
- Pandas/Polars chunk processing and PySpark processing
- Descriptive statistics, correlations, hypothesis tests, and machine-learning workflows
- Chart recommendations, data visualizations, insights, and PDF reports
- JWT authentication and role-based users
- PostgreSQL support with SQLite fallback for local development

## Technology Stack

| Component | Technology |
|---|---|
| Frontend | React 18, Vite 5, Tailwind CSS |
| Backend | Python, Flask, Flask-SQLAlchemy, Flask-JWT-Extended |
| Database | SQLite for local development; PostgreSQL supported |
| Processing | Pandas, Polars, PyArrow, PySpark |
| Analytics | NumPy, SciPy, scikit-learn, Statsmodels |
| Background Jobs | Celery and Redis |
| Reports | ReportLab and Matplotlib |
| Mobile | Expo and React Native |

## Prerequisites

Install the following before running the project:

### Required

- **Python 3.11** — Recommended for PySpark and pinned backend packages
- **Node.js 18 or newer** — Node.js 20 LTS is recommended
- **npm** — Installed with Node.js
- **Git**
- **Java 17** — Required for PySpark

Verify the installations:

```powershell
py --version
node --version
npm --version
java -version
```

On Windows, confirm Java is available by running:

```powershell
java -version
```

If Java is not installed, use Microsoft JDK 17 or Oracle JDK 17 and set `JAVA_HOME` to the JDK installation directory.

### Optional

- **Redis** — Required only for Celery background workers
- **PostgreSQL** — Optional; the project defaults to SQLite when `DATABASE_URL` is not set
- **Docker Desktop** — Optional for PostgreSQL and Redis containers

## 1. Clone the Repository

```powershell
git clone <YOUR_REPOSITORY_URL>
cd DataForge
```

Replace `<YOUR_REPOSITORY_URL>` with the actual GitHub repository URL.

## 2. Backend Setup

Open PowerShell in the project root and create a virtual environment:

```powershell
cd backend
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
python -m pip install -r requirements.txt
```

If PowerShell blocks virtual-environment activation:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

Return to the project root:

```powershell
cd ..
```

## 3. Environment Configuration

Copy the example environment file:

```powershell
Copy-Item .env.example .env
```

The default local configuration uses SQLite, so no database service is required. The backend will create `dataforge.db` automatically.

Important local settings:

```env
FLASK_ENV=development
FLASK_APP=run.py
SECRET_KEY=dataforge-super-secret-key-change-in-production-2025
JWT_SECRET_KEY=dataforge-jwt-secret-key-change-in-production-2025
JWT_ACCESS_TOKEN_EXPIRES=86400

DATABASE_URL=
SQLITE_DB_PATH=dataforge.db

REDIS_URL=redis://localhost:6379/0
CELERY_BROKER_URL=redis://localhost:6379/0
CELERY_RESULT_BACKEND=redis://localhost:6379/0

UPLOAD_DIRECTORY=./data/raw
PROCESSED_DIRECTORY=./data/processed
REPORTS_DIRECTORY=./reports
TEMP_DIRECTORY=./data/temporary
MAX_UPLOAD_SIZE=524288000

CORS_ORIGINS=http://localhost:3000,http://localhost:5173
```

Set `DATABASE_URL` only if you want to use PostgreSQL instead of SQLite:

```env
DATABASE_URL=postgresql://dataforge_user:dataforge_password@localhost:5432/dataforge_db
```

## 4. Frontend Setup

From the project root:

```powershell
cd web
npm install
cd ..
```

The Vite development server runs on port `3000` and proxies `/api` requests to the Flask backend on port `5000`.

## 5. Run the Project

### Terminal 1: Backend

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python run.py
```

The backend seeds the database, users, project, form, and sample datasets on startup.

Backend URLs:

- API health: http://localhost:5000/api/health
- Backend server: http://localhost:5000

### Terminal 2: Frontend

```powershell
cd web
npm run dev
```

Frontend URL:

- Web application: http://localhost:3000

## Default Accounts

| Role | Email | Password |
|---|---|---|
| Administrator | `admin@dataforge.io` | `Admin1234!` |
| Researcher | `researcher@dataforge.io` | `Research1234!` |
| Field Collector | `collector@dataforge.io` | `Collector1234!` |

Change these credentials before any public or production deployment.

## Optional: Celery Worker

Start Redis locally, then open a third terminal:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
celery -A app.celery_app worker --loglevel=info --concurrency=4
```

If Redis is not installed on Windows, Docker Desktop can run it:

```powershell
docker run --name dataforge-redis -p 6379:6379 -d redis:7-alpine
```

## Optional: PostgreSQL

Start PostgreSQL and Redis with Docker:

```powershell
docker run --name dataforge-postgres -e POSTGRES_USER=dataforge_user -e POSTGRES_PASSWORD=dataforge_password -e POSTGRES_DB=dataforge_db -p 5432:5432 -d postgres:15-alpine
docker run --name dataforge-redis -p 6379:6379 -d redis:7-alpine
```

Then set `DATABASE_URL` in `.env`:

```env
DATABASE_URL=postgresql://dataforge_user:dataforge_password@localhost:5432/dataforge_db
```

Restart the backend after changing the database configuration.

## Optional: Mobile Application

From the project root:

```powershell
cd mobile
npm install
npm start
```

Use an Android emulator, iOS simulator, or Expo Go device to open the application. The mobile app requires the backend to be running and should use the machine's reachable IP address instead of `localhost` when connecting from a physical phone.

## Run Backend Tests

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
python -m pytest tests -v
```

## Build the Frontend for Production

```powershell
cd web
npm run build
npm run preview
```

The production build is created in `web/dist`.

## Common Commands

```powershell
# Backend with sample data seeding
cd backend
python run.py --seed

# Backend on a custom host or port
python run.py --host 0.0.0.0 --port 5000

# Frontend development server
cd web
npm run dev

# Frontend production build
npm run build

# Backend test suite
cd backend
python -m pytest tests -v
```

## Docker Compose

A `docker-compose.yml` file is included for PostgreSQL, Redis, backend, Celery worker, and web services. Docker support requires a web Dockerfile and a production frontend configuration to be present before the complete stack can be started.

Once those files are configured:

```powershell
docker compose up --build
```

The web service will be available at `http://localhost:3000` and the backend at `http://localhost:5000`.

## Troubleshooting

### Backend cannot start

- Confirm the Python virtual environment is active.
- Install dependencies from `backend/requirements.txt`.
- Confirm Java 17 is installed when using PySpark.
- Delete `dataforge.db` if a local database needs to be recreated.

### Frontend cannot call the backend

- Confirm the backend is running on port `5000`.
- Confirm the Vite server is running on port `3000`.
- Keep `VITE` API requests relative to `/api`; the proxy is configured in `web/vite.config.js`.

### PySpark fails to start

- Install Java 17 and set `JAVA_HOME`.
- Restart the terminal and backend after changing Java environment variables.
- Ensure `PYSPARK_PYTHON` points to the active Python interpreter if PySpark cannot find Python.

### Redis or Celery connection errors

- Confirm Redis is running on port `6379`.
- Use `celery -A app.celery_app worker --loglevel=info` to start the worker separately.

## Project Structure

```text
DataForge/
├── backend/          Flask API, models, processing, analytics, and tests
├── web/              React/Vite web application
├── mobile/           Expo/React Native mobile application
├── data/             Raw, processed, and temporary datasets
├── reports/          Generated reports
├── docker-compose.yml
├── .env.example
└── README.md
```

## Security Notes

- Replace development JWT and Flask secrets before production deployment.
- Change all default account passwords.
- Do not commit `.env`, databases, uploaded data, generated reports, or credentials.
- Configure PostgreSQL credentials and storage paths through environment variables.