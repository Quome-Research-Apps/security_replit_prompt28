# LearnHub - Online Course Platform

## Overview

LearnHub is a full-stack online learning platform where students can browse and purchase courses, watch video lessons, complete quizzes, track their progress, and earn completion certificates. Instructors can create and manage courses with video, text, and quiz content. The platform supports both individual course purchases and subscription-based access.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
- **Framework**: React 18 with TypeScript
- **Routing**: Wouter (lightweight React router)
- **State Management**: TanStack React Query for server state caching and synchronization
- **UI Components**: shadcn/ui component library built on Radix UI primitives
- **Styling**: Tailwind CSS with custom CSS variables for theming (light/dark mode support)
- **Form Handling**: React Hook Form with Zod validation
- **Build Tool**: Vite with React plugin

### Backend Architecture
- **Runtime**: Node.js with Express
- **Language**: TypeScript (ESM modules)
- **API Pattern**: RESTful JSON APIs under `/api` prefix
- **Session Management**: Express sessions with PostgreSQL store (connect-pg-simple)
- **Authentication**: Replit Auth via OpenID Connect (OIDC) with Passport.js

### Data Storage
- **Database**: PostgreSQL
- **ORM**: Drizzle ORM with drizzle-zod for schema validation
- **Schema Location**: `shared/schema.ts` contains all table definitions
- **Migrations**: Drizzle Kit with `db:push` for schema synchronization

### Key Data Models
- **Users/Sessions**: Managed by Replit Auth integration (mandatory tables)
- **UserProfiles**: Extended user data with role (student/instructor), subscription status
- **Courses**: Course metadata with instructor relationship
- **Lessons**: Video, text, or quiz content with ordering
- **QuizQuestions**: Multiple choice questions tied to lessons
- **Resources**: Downloadable materials for lessons
- **Purchases**: Course or subscription purchases
- **LessonProgress**: Tracks completion and quiz scores
- **Reviews**: Course ratings and comments
- **Certificates**: Completion certificates

### Authentication Flow
- Replit Auth handles login/logout via `/api/login` and `/api/logout`
- Session stored in PostgreSQL `sessions` table
- User data synced to `users` table on authentication
- Protected routes use `isAuthenticated` middleware

### Project Structure
```
client/           # React frontend
  src/
    components/   # Reusable UI components
    pages/        # Route components
    hooks/        # Custom React hooks
    lib/          # Utilities and query client
server/           # Express backend
  replit_integrations/auth/  # Replit Auth setup
  routes.ts       # API route definitions
  storage.ts      # Database access layer
  db.ts           # Database connection
shared/           # Shared code between client/server
  schema.ts       # Drizzle schema definitions
  models/auth.ts  # Auth-related models
```

## External Dependencies

### Database
- PostgreSQL database via `DATABASE_URL` environment variable
- Required for session storage, user data, and all application data

### Authentication
- Replit Auth (OpenID Connect)
- Requires `ISSUER_URL`, `REPL_ID`, and `SESSION_SECRET` environment variables

### UI Libraries
- Full shadcn/ui component set (Radix UI primitives)
- Lucide React for icons
- Embla Carousel for carousels
- date-fns for date formatting

### Build & Development
- Vite for frontend development and bundling
- esbuild for server bundling in production
- TSX for TypeScript execution in development