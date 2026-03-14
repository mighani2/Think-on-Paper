# Technology Stack

**Analysis Date:** 2025-02-15

## Languages

**Primary:**
- TypeScript 5.5.4 - Used across entire codebase (frontend and backend)
- JavaScript (ES2020 target) - Compiled output from TypeScript

**Supporting:**
- CSS - Tailwind CSS for styling, PostCSS for processing
- SQL - PostgreSQL via Prisma ORM

## Runtime

**Environment:**
- Node.js 20+ (inferred from @types/node version)

**Package Manager:**
- npm - Used for both frontend and backend dependencies
- Lockfiles: `package-lock.json` present in both root and server directories

## Frameworks

**Frontend:**
- React 18.3.1 - UI framework
- Vite 5.2.0 - Build tool and dev server
- React Flow (@xyflow/react) 12.3.0 - Interactive node-based canvas
- Tailwind CSS 3.4.17 - Utility-first CSS framework
- @emotion/react 11.13.3 - CSS-in-JS library for styling

**Backend:**
- Express 4.21.0 - REST API server
- Prisma 6.5.0 - ORM for PostgreSQL
- tsx 4.19.0 - TypeScript execution and watch mode

**Testing:**
- No test framework configured (noted in CLAUDE.md)

**Build/Dev:**
- Vite 5.2.0 - Frontend bundler and dev server
- TypeScript 5.5.4 - Type checking
- Autoprefixer (latest) - CSS vendor prefixing
- PostCSS (latest) - CSS transformation
- Concurrently 9.0.0 - Run multiple npm scripts in parallel

## Key Dependencies

**Critical (Frontend):**
- react@18.3.1 - Core UI library
- @xyflow/react@12.3.0 - Graph/node-based UI canvas
- lucide-react@0.522.0 - Icon library (22,000+ SVG icons)
- tailwindcss@3.4.17 - CSS framework

**Critical (Backend):**
- @prisma/client@6.5.0 - Database client and query builder
- express@4.21.0 - HTTP server framework
- jsonwebtoken@9.0.2 - JWT authentication token signing/verification
- bcryptjs@2.4.3 - Password hashing and comparison
- cors@2.8.5 - Cross-origin resource sharing middleware
- dotenv@16.4.5 - Environment variable management

**Type Definitions:**
- @types/react@18.3.1
- @types/react-dom@18.3.1
- @types/node@20.11.18
- @types/express@4.17.21
- @types/jsonwebtoken@9.0.7
- @types/bcryptjs@2.4.6
- @types/cors@2.8.17

## Configuration

**Environment:**
- `.env` file in server directory (see INTEGRATIONS.md for required vars)
- No frontend .env file (configuration via vite.config.ts proxy)

**Build:**
- `vite.config.ts` - Vite configuration with React plugin and API proxy
- `tsconfig.json` - TypeScript compilation with strict mode enabled
- `tailwind.config.js` - Tailwind CSS theming with CSS custom properties
- `postcss.config.js` - PostCSS plugins (tailwindcss, autoprefixer)

**Styling:**
- Dark mode via Tailwind `selector` strategy
- CSS custom properties defined in `src/index.css`
- All colors mapped through theme configuration

## Platform Requirements

**Development:**
- Node.js 20+
- npm
- PostgreSQL 16+ (Docker recommended via docker-compose.yml)
- Port 5432 for PostgreSQL (default)
- Port 3001 for backend API server
- Port 5173 for Vite dev server (default Vite port)

**Production:**
- Node.js 20+ runtime for backend
- PostgreSQL database
- Separate deployment targets for frontend (static HTML/JS) and backend (Node.js server)
- Frontend proxies `/api` requests to backend at `http://localhost:3001`

**Scripts:**
```bash
npm run dev          # Start Vite frontend dev server
npm run dev:server   # Start backend Express server (watch mode)
npm run dev:db      # Start PostgreSQL via Docker Compose
npm run dev:all     # Run frontend and backend concurrently
npm run db:migrate  # Run Prisma migrations
npm run build       # Build frontend for production
npm run lint        # Run ESLint
npm run preview     # Preview production build locally
```

---

*Stack analysis: 2025-02-15*
