<div align="center">

# 🌱 Safacity

### Smart Waste Reporting System

*Empowering citizens to report waste, and helping authorities respond faster.*

![Status](https://img.shields.io/badge/status-active-brightgreen)
![Docker](https://img.shields.io/badge/docker-compose-2496ED?logo=docker&logoColor=white)
![Platform](https://img.shields.io/badge/platform-web%20%7C%20mobile-blue)
![License](https://img.shields.io/badge/license-TODO-lightgrey)

</div>

---

## Table of Contents

- [Overview](#overview)
- [Key Features](#key-features)
- [System Architecture](#system-architecture)
- [Tech Stack](#tech-stack)
- [Project Structure](#project-structure)
- [Getting Started](#getting-started)
- [Configuration](#configuration)
- [Usage](#usage)
- [API Overview](#api-overview)
- [Roadmap](#roadmap)
- [Contributing](#contributing)
- [Author](#author)
- [License](#license)

---

## Overview

Unmanaged waste is a growing problem in many urban and semi-urban areas, largely because authorities lack timely, accurate information about where waste accumulates. **Green Pulse** closes this gap by giving citizens a simple way to report waste issues, and giving administrators the tools to track, prioritize and resolve them.

The platform is made up of a web application, a mobile application, a backend API and an AI service, all orchestrated with Docker Compose.

## Key Features

- **Citizen reporting**: submit waste reports with photos, descriptions and location data.
- **AI-assisted analysis**: automatic processing of report images to support classification and prioritization.
- **Admin dashboard**: view, filter and manage reports through a web interface.
- **Mobile access**: report issues on the go from a dedicated mobile app.
- **Containerized deployment**: reproducible setup with a single command.

## System Architecture

```
┌──────────────┐     ┌──────────────┐
│   Frontend   │     │    Mobile    │
│    (Web)     │     │     App      │
└──────┬───────┘     └──────┬───────┘
       │      REST API      │
       └─────────┬──────────┘
                 ▼
         ┌───────────────┐        ┌────────────────┐
         │    Backend    │ ─────► │   AI Services  │
         │      API      │ ◄───── │ (Image/Report  │
         └───────┬───────┘        │   Analysis)    │
                 │                └────────────────┘
                 ▼
         ┌───────────────┐
         │   Database    │
         └───────────────┘
```

## Tech Stack

> **TODO:** Replace the placeholders with the technologies used in each module.

| Layer        | Technology                         |
|--------------|------------------------------------|
| Frontend     | TODO (e.g., React, Vite)           |
| Mobile       | TODO (e.g., Flutter, React Native) |
| Backend      | TODO (e.g., Node.js/Express, FastAPI) |
| AI Services  | TODO (e.g., Python, TensorFlow/PyTorch) |
| Database     | TODO (e.g., MongoDB, PostgreSQL)   |
| Infrastructure | Docker, Docker Compose           |

## Project Structure

```
Green_pulse/
├── Ai_services/          # AI/ML service for report analysis
├── Backend/              # REST API and business logic
├── Frontend/             # Web application
├── Mobile/               # Mobile application
├── scratch/              # Experiments and prototypes
├── docker-compose.yml    # Multi-service orchestration
├── .dockerignore
├── .gitignore
└── README.md
```

## Getting Started

### Prerequisites

| Tool            | Version  | Purpose                    |
|-----------------|----------|----------------------------|
| Git             | latest   | Clone the repository       |
| Docker          | 20.10+   | Run containerized services |
| Docker Compose  | 2.0+     | Orchestrate services       |

### Installation

1. **Clone the repository**

   ```bash
   git clone https://github.com/Narayan123-arch/Green_pulse.git
   cd Green_pulse
   ```

2. **Configure environment variables**

   Create the required `.env` files (see [Configuration](#configuration)).

3. **Build and start all services**

   ```bash
   docker-compose up --build
   ```

4. **Access the application**

   | Service     | URL                         |
   |-------------|-----------------------------|
   | Frontend    | `http://localhost:TODO`     |
   | Backend API | `http://localhost:TODO`     |
   | AI Service  | `http://localhost:TODO`     |

5. **Stop the services**

   ```bash
   docker-compose down
   ```

### Running Modules Individually

Each module can also be run on its own. See the setup instructions in the respective folders:
`Backend/` · `Frontend/` · `Mobile/` · `Ai_services/`

## Configuration

Create a `.env` file in each module that needs one. Example:

```env
# Backend
PORT=TODO
DATABASE_URL=TODO
JWT_SECRET=TODO
AI_SERVICE_URL=TODO
```

> ⚠️ Never commit `.env` files or secrets to version control.

## Usage

1. Open the web or mobile application.
2. Register or sign in.
3. Create a new report: attach a photo, add a description and confirm the location.
4. The backend stores the report and sends the image to the AI service for analysis.
5. Administrators review incoming reports from the dashboard and update their status.

## API Overview

> **TODO:** Update with the actual endpoints.

| Method | Endpoint            | Description              |
|--------|---------------------|--------------------------|
| POST   | `/api/auth/login`   | Authenticate a user      |
| POST   | `/api/reports`      | Submit a waste report    |
| GET    | `/api/reports`      | List all reports         |
| GET    | `/api/reports/:id`  | Get report details       |
| PATCH  | `/api/reports/:id`  | Update report status     |

## Roadmap

- [ ] Real-time notifications for report status updates
- [ ] Map view with waste hotspot visualization
- [ ] Analytics dashboard for authorities
- [ ] Multi-language support
- [ ] Reward system for active contributors

## Contributing

Contributions are welcome.

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/your-feature`
3. Commit your changes: `git commit -m "Add your feature"`
4. Push the branch: `git push origin feature/your-feature`
5. Open a Pull Request

## Author

**Narayan Acharya**
Roll No: 231718
Institution: NCIT
Email: [narayan.231718@ncit.edu.np](mailto:narayan.231718@ncit.edu.np)
GitHub: [@Narayan123-arch](https://github.com/Narayan123-arch)

## License

This project is licensed under the **TODO** License. See the `LICENSE` file for details.