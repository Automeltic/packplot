# PackPlot

PackPlot transforms any npm package's dependency tree into an interactive, zoomable graph. Drop a `package.json` file or provide a registry URL, and get a live visual map of all direct and transitive dependencies with vulnerability highlighting, duplicate detection, and SVG export.

## Features

- **Interactive Force-Directed Graph**: Zoom, pan, drag nodes, and explore your dependency tree
- **Vulnerability Highlighting**: Color-coded nodes based on CVE severity (critical/high/medium/low)
- **Duplicate Module Detection**: Identify packages with multiple versions
- **Unused Leaf Detection**: Find packages with zero dependents
- **Filter & Search**: Focus on specific packages or severity levels
- **SVG Export**: Download clean graphs for documentation
- **Dark Mode**: Toggle between light and dark themes

## Quick Start

### Prerequisites

- Node.js 18+
- PostgreSQL 14+
- Redis 6+

### Installation

```bash
npm install
```

### Configuration

Copy `.env.example` to `.env` and configure your database and Redis connections:

```bash
cp .env.example .env
```

### Database Setup

```bash
npm run db:migrate
```

### Development

```bash
npm run dev
```

The frontend runs at http://localhost:5173 and the API at http://localhost:3001.

### Production Build

```bash
npm run build
npm start
```

## Architecture

- **Backend**: Fastify (Node.js) with PostgreSQL and Redis
- **Frontend**: React 18 with TypeScript and D3.js
- **Graph Rendering**: D3.js force simulation with Canvas for performance
- **API**: RESTful JSON endpoints

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/v1/analyze` | Submit package.json or registry URL |
| GET | `/api/v1/analyses/:id` | Get analysis status |
| GET | `/api/v1/analyses/:id/graph` | Get dependency graph data |
| GET | `/api/v1/analyses/:id/vulnerabilities` | Get vulnerability list |
| GET | `/api/v1/analyses/:id/export` | Download SVG |
| POST | `/api/v1/auth/register` | Register new user |
| POST | `/api/v1/auth/login` | Login |
| GET | `/api/v1/users/me/analyses` | List user's analyses |

## Tech Stack

- **Backend**: Fastify, TypeScript, PostgreSQL, Redis
- **Frontend**: React 18, TypeScript, D3.js, Zustand
- **Testing**: Vitest, React Testing Library, Playwright
- **Deployment**: Docker, AWS ECS/Fargate

## License

MIT
