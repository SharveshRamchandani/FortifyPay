# FortifyPay: Enterprise-Grade AI-Powered Microservices Ledger & SOAR Platform

[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![FastAPI](https://img.shields.io/badge/Framework-FastAPI-009688.svg?style=flat&logo=fastapi)](https://fastapi.tiangolo.com)
[![React](https://img.shields.io/badge/Frontend-React%2019-61DAFB.svg?style=flat&logo=react)](https://react.dev)
[![Terraform](https://img.shields.io/badge/Infra-Terraform-7B42BC.svg?style=flat&logo=terraform)](https://www.terraform.io)
[![Docker](https://img.shields.io/badge/Container-Docker-2496ED.svg?style=flat&logo=docker)](https://www.docker.com)

**FortifyPay** is a production-ready, distributed, ACID-compliant ledger and transactional payment platform. It features real-time, AI-driven Intrusion Detection (IDS) and an automated Security Orchestration, Automation, and Response (SOAR) mitigation engine.

Built on a modern microservices architecture, FortifyPay secures and processes transactions with distributed locks, handles high-throughput asynchronous ledger operations via Celery and Redis, and secures endpoints using JWT and multi-factor authentication (MFA/TOTP).

---

## 🏗️ System Architecture

FortifyPay isolates concerns into independent microservices communicating securely via REST APIs, leveraging a shared PostgreSQL database cluster, Redis caching, and Celery background queues.

```mermaid
graph TD
    %% Clients
    User([Client / Web Admin]) -->|React 19 + TS| Frontend[Vite Frontend Dashboard]
    
    %% API Requests Gateway
    Frontend -->|Port 8001| AuthService[Auth Service]
    Frontend -->|Port 8002| WalletService[Wallet Service]
    Frontend -->|Port 8003| TxService[Transaction Service]
    
    %% Authentication & Authorization
    AuthService -->|MFA / JWT Validation| DB[(PostgreSQL Database)]
    AuthService -->|Rate Limiting| RedisCache[(Redis Cache & Limiter)]
    
    %% Core Ledger Operations
    WalletService -->|Balance CRUD & Row-Locking| DB
    WalletService -->|Idempotency Keys / Limiting| RedisCache
    
    TxService -->|Idempotency / Rate Limiting| RedisCache
    TxService -->|Pessimistic Row-Locking DB Tx| DB
    TxService -->|Queue Task| RedisBroker[(Redis Broker)]
    
    %% Asynchronous Processing
    RedisBroker --> CeleryWorker[Celery Task Worker]
    CeleryWorker -->|ACID Transfers / State Transition| DB
    
    %% Security & Intelligence (IDS / SOAR)
    TxService -->|Async Ingest Log Event| IDSService[AI Intrusion Detection Service]
    IDSService -->|Isolation Forest / LSTM| AIModel[Anomaly Detector]
    
    %% SOAR Automated Responses
    IDSService -->|Dynamic Block IP| K8s[Kubernetes NetworkPolicies]
    IDSService -->|Incident Slack Alert| Slack[Slack Channel Webhook]
    IDSService -->|Audit Incident Tracking| GitHub[GitHub Repo Issues API]
```

---

## ✨ Key Platform Features

### 1. Secure Multi-Tenant Ledger (`services/wallet` & `services/transaction`)
*   **ACID Compliance**: Core ledger state modifications occur inside transaction scopes with strict database boundaries.
*   **Pessimistic Row-Locking**: To prevent classic double-spend and race conditions (e.g., concurrent withdrawals), wallets are queried and locked (`WITH FOR UPDATE`) in a sorted order to eliminate deadlock opportunities.
*   **Asynchronous Processing**: High-throughput transaction requests are immediately staged as `pending` in the SQL ledger and dispatched to a **Celery** background worker pool powered by **Redis**.

### 2. Distributed Idempotency Layer
*   Uses **Redis** to lease execution lock-keys derived from HTTP headers (`X-Idempotency-Key`).
*   Ensures that duplicated, dropped, or retried transaction requests are served their cached execution result rather than re-processing balances.

### 3. AI Intrusion Detection System (IDS) (`services/ids`)
*   **Isolation Forest Anomaly Classifier**: Unsupervised machine learning (Scikit-Learn) fitted on standard telemetry logs evaluating tabular transaction signals (amount, processing latency, server errors, request frequency).
*   **LSTM Sequence Autoencoder**: Deep learning (Keras/TensorFlow fallback) modeling sequential API navigation trajectories to classify pathway attacks (e.g., brute-force authentication looping).

### 4. SOAR Automated Mitigation Engine
*   When a critical threat is diagnosed, the SOAR engine executes automatically:
    1.  **Kubernetes Network Isolations**: Deploys dynamic NetworkPolicy manifests dropping network packets from the attacker's IP.
    2.  **Slack SecOps Broadcasts**: Triggers Slack webhooks formatting rich alerts containing correlation IDs and risk diagnostics.
    3.  **GitHub Incident Audit Logs**: Creates formatted GitHub repository issues tagging relevant security forensics.

### 5. Reactive Admin Panel UI (`frontend`)
*   **Dual Operation Modes**: Seamlessly toggle between **Live Local APIs** and an **Offline Sandbox Simulator**.
*   **Interactive Threat Launcher**: Simulated attack triggers (High-Value and Sequence Anomalies) validating real-time security dashboard updates and SOAR workflows.
*   **Rich UI Aesthetics**: Premium dark theme with vibrant glassmorphic layers, custom typography, micro-animations, and live logs telemetry.

### 6. Cloud-Native Infrastructure Configuration (`infrastructure/terraform`)
*   Fully scriptable **Terraform** deployment targeting **AWS**:
    *   **VPC & Subnets**: Public/private isolation with NAT and Internet Gateways.
    *   **EKS Cluster**: Scalable Kubernetes worker node configurations.
    *   **PostgreSQL RDS**: High-Availability Multi-AZ relational databases with storage encryption.
    *   **ElastiCache Redis**: Replicated caching layer with transit and at-rest encryption.

---

## 📂 Project Directory Structure

```text
FortifyPay/
├── services/                    # Python Backend Microservices
│   ├── auth/                    # FastAPI auth, local claims, TOTP MFA setup
│   ├── wallet/                  # Wallet database models, CRUD, deposits/withdrawals
│   ├── transaction/             # Ledger engine & asynchronous Celery tasks
│   ├── ids/                     # Real-time AI Anomaly Detector & SOAR scripts
│   └── shared/                  # Common modules (Async DB pools, rate limiters, logging)
├── frontend/                    # Vite + TypeScript + React Dashboard UI
│   ├── src/
│   │   ├── App.tsx              # Comprehensive Sandbox Console & UI Engine
│   │   ├── index.css            # Base TailwindCSS styles and design tokens
│   │   └── main.tsx             # React SPA mounting bootstrap
│   ├── package.json
│   └── vite.config.ts
├── infrastructure/
│   └── terraform/               # HashiCorp Terraform AWS VPC/EKS/RDS modules
├── alembic/                     # Relational DB Schema version migration maps
├── requirements/                # Python package dependency files
│   ├── base.txt                 # FastAPI, SQLAlchemy, Scikit-learn dependencies
│   ├── dev.txt                  # Black formatting, Alembic, Ruff, MyPy linting
│   └── test.txt                 # Pytest, pytest-asyncio, Testcontainers
├── docker-compose.yml           # Unified orchestration definition for local development
└── alembic.ini                  # Alembic DB environment settings config
```

---

## ⚙️ Environment Configuration

Copy the example environment settings to configure your credentials:

```bash
cp .env.example .env
```

Below are key parameters contained in `.env.example`:

| Variable | Description | Default Value |
| :--- | :--- | :--- |
| `JWT_SECRET_KEY` | Cryptographic secret key for encoding JWT access tokens | `super_secure_unpredictable_...` |
| `POSTGRES_DB` | Relational database identifier | `fortifypay_db` |
| `REDIS_PASSWORD` | Access credential for the Redis container cache | `secure_redis_password_change_me` |
| `SLACK_WEBHOOK_URL` | Webhook URL pointing to SecOps slack channel | (Fill to receive Slack alerts) |
| `GITHUB_TOKEN` | Personal Access Token to issue GitHub security bugs | (Fill to issue GitHub tickets) |
| `K8S_NAMESPACE` | Kubernetes namespace target for SOAR network policies | `fortifypay-prod` |

---

## 🚀 Local Development Quickstart

### Prerequisites
*   **Docker & Docker Compose**
*   **Python 3.10+** (if running services outside containers)
*   **Node.js 18+ & npm** (for frontend UI)

### Step 1: Spin up Databases, Caches, and Services
Deploy the unified container infrastructure (Postgres, Redis, Auth, Wallet, Transaction, and IDS services):

```bash
docker-compose up -d --build
```

Verify services status:
```bash
docker-compose ps
```

### Step 2: Initialize Database Migrations
Use **Alembic** to synchronize database states and run migration logic against the PostgreSQL engine:

```bash
# Inside virtual environment
pip install -r requirements/dev.txt
alembic upgrade head
```

### Step 3: Start the Frontend Application
Navigate into the React directory, install dependency packages, and run the hot-reloading development server:

```bash
cd frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173) in your browser.

---

## 🧠 AI Intrusion Detection Models

### 1. Isolation Forest (Tabular Data Classifier)
Exposes endpoint `/analyze`. Standard system requests log features `[amount, response_duration_ms, error_count, requests_per_minute]`.
*   **Normal Behavior Profile**: Small amount ($150 ± $80), fast duration (45ms ± 15ms), low errors (~0), quiet request rates (~10 req/min).
*   **Anomaly Boundaries**: Isolation Forest decisions return a threat score mapping `[0.0 - 1.0]`. If `tabular_score > 0.8`, an anomaly is flagged.

### 2. LSTM Autoencoder (Sequence Pipeline Classifier)
Profiles API execution navigation. Integer mappings correspond to sequence routes (e.g. `1` for Auth, `2` for Wallets, `3` for Transfers).
*   **Normal Profile**: Standard user progression patterns (e.g. `[1, 2, 3, 2, 3]`).
*   **Anomaly Boundaries**: The model measures reconstruction errors. Sequences deviating significantly or indicating looping states (such as brute force `[1, 1, 1, 1, 1]`) produce a reconstruction loss surpassing threshold limits, triggering the SOAR mitigation suite.

---

## 🧪 Testing & Verification

FortifyPay contains automated suites verifying transactional operations, database states, and threat models.

### Running Backend Unit & Integration Tests
Execute testing operations using `pytest`. Integration tests boot clean instances of PostgreSQL and Redis dynamically using **Testcontainers**:

```bash
pytest --cov=services requirements/test.txt
```

### Linting & Static Typing Code Quality
Ensure standard format conformance before committing code changes:

```bash
# Run Ruff linting check
ruff check services/

# Run MyPy strict type diagnostics
mypy services/

# Reformat code automatically using Black
black services/
```

---

## ☁️ Terraform Production Deployment

The `infrastructure/terraform` folder targets enterprise cloud architectures:
1.  **Network Isolation**: Sets up an AWS VPC with isolated Private Subnets housing databases (RDS Postgres) and cache layers (ElastiCache Redis cluster), exposing only the EKS Orchestration plane to public web traffic via Load Balancers.
2.  **State Management**: Protects transaction audits and caching nodes through storage volume encryption at-rest (AWS KMS keys) and TLS transit filters.
3.  **Scalability**: Provisions EKS node groups scaling dynamically up to 5 container worker instances based on transaction throughput pressures.

Deploying to cloud sandbox:
```bash
cd infrastructure/terraform
terraform init
terraform plan
terraform apply
```

---

## 📄 License
Distributed under the MIT License. See [LICENSE](LICENSE) for more details.