# CotokaX 💻
### Enterprise Device Lifecycle & Digital Workspace Management Platform

CotokaX is a cloud-native platform that automates the complete lifecycle of corporate IT assets—from procurement, approval, and zero-touch Autopilot configuration to real-time software deployment, compliance scanning, Helpdesk ticketing, and retirement.

Inspired by enterprise device-as-a-service (DaaS) dashboards, CotokaX provides IT administrators with a single control pane and employees with a self-service workspace portal.

---

## 🏛️ System Architecture

```mermaid
graph TD
    React[React + TS Frontend] -->|REST APIs| API[ASP.NET Core 8 Web API]
    React -->|WebSockets| SignalR[SignalR Hubs]
    API -->|Entity Framework Core| DB[(SQLite / SQL Server)]
    API -->|SignalR Broadcast| SignalR
    API -->|Semantic Fallback NLP| AI[AI Assistant Service]
    API -->|Autopilot Simulator| APS[Windows Autopilot background thread]
```

### Technology Stack
* **Frontend**: React (Vite), TypeScript, Tailwind CSS v4, Material UI (MUI v6), Redux Toolkit, React Router, Axios, Lucide React.
* **Backend**: ASP.NET Core 8, C#, Entity Framework Core, SignalR, JWT, Swagger.
* **Database**: SQLite (`cotokax.db` for zero-configuration local execution) and MS SQL Server (Azure SQL production target).
* **AI Engine**: Local Analytics Natural Language processing engine with Azure OpenAI integration fallback.
* **Containers**: Docker, Docker Compose, Nginx.

---

## 🔑 Seeding Login Credentials

The database is automatically created and seeded at backend boot. You can log in using these preset credentials:

| Username | Password | Role | Access Scope |
|---|---|---|---|
| `admin` | `Admin123!` | **Admin** | Global IT Settings, Inventory, Autopilot, Software, Compliance |
| `manager` | `Manager123!` | **IT Manager** | Procurements, Approvals, Analytics, Devices, IT Helpdesk |
| `tech` | `Tech123!` | **Technician** | IT Incident Queue, Software Distributions, Compliance, Scans |
| `employee` | `Employee123!` | **Employee** | Workstation stats, Software requests, Helpdesk Ticketing |

> [!NOTE]
> If Multi-Factor Authentication (MFA) is toggled on, enter the verification code **`123456`** to pass the challenge.

---

## 🚀 Setup & Execution Guide

### Prerequisites
* [Node.js](https://nodejs.org) (v18 or higher)
* [.NET 8 SDK](https://dotnet.microsoft.com/en-us/download/dotnet/8.0) (for compiling backend)

---

### Step 1: Run the Backend API Server
1. Navigate to the backend folder:
   ```bash
   cd backend
   ```
2. Build and run the project:
   ```bash
   dotnet run
   ```
   * The API server will boot and run on `http://localhost:5000`.
   * The database `cotokax.db` will be initialized automatically in the `backend/` folder on first run.
   * View the interactive OpenAPI Swagger catalog documentation at `http://localhost:5000/swagger`.

---

### Step 2: Run the React Frontend
1. Navigate to the frontend folder:
   ```bash
   cd frontend
   ```
2. Install npm package dependencies:
   ```bash
   npm install
   ```
3. Boot the Vite development server:
   ```bash
   npm run dev
   ```
   * Open your browser and navigate to `http://localhost:5173`.

---

## 🐳 Running with Docker
To spin up the entire application using containers, execute:
```bash
cd docker
docker-compose up --build
```
* The frontend Nginx server will serve on `http://localhost:8080`.
* The C# REST API endpoints will map to `http://localhost:5000`.
