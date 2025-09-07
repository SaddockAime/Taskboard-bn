<p align="center">
  <a href="http://nestjs.com/" target="blank"><img src="https://nestjs.com/img/logo-small.svg" width="120" alt="Nest Logo" /></a>
</p>

[circleci-image]: https://img.shields.io/circleci/build/github/nestjs/nest/master?token=abc123def456
[circleci-url]: https://circleci.com/gh/nestjs/nest

  <p align="center">A progressive <a href="http://nodejs.org" target="_blank">Node.js</a> framework for building efficient and scalable server-side applications.</p>
    <p align="center">
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/v/@nestjs/core.svg" alt="NPM Version" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/l/@nestjs/core.svg" alt="Package License" /></a>
<a href="https://www.npmjs.com/~nestjscore" target="_blank"><img src="https://img.shields.io/npm/dm/@nestjs/common.svg" alt="NPM Downloads" /></a>
<a href="https://circleci.com/gh/nestjs/nest" target="_blank"><img src="https://img.shields.io/circleci/build/github/nestjs/nest/master" alt="CircleCI" /></a>
<a href="https://discord.gg/G7Qnnhy" target="_blank"><img src="https://img.shields.io/badge/discord-online-brightgreen.svg" alt="Discord"/></a>
<a href="https://opencollective.com/nest#backer" target="_blank"><img src="https://opencollective.com/nest/backers/badge.svg" alt="Backers on Open Collective" /></a>
<a href="https://opencollective.com/nest#sponsor" target="_blank"><img src="https://opencollective.com/nest/sponsors/badge.svg" alt="Sponsors on Open Collective" /></a>
  <a href="https://paypal.me/kamilmysliwiec" target="_blank"><img src="https://img.shields.io/badge/Donate-PayPal-ff3f59.svg" alt="Donate us"/></a>
    <a href="https://opencollective.com/nest#sponsor"  target="_blank"><img src="https://img.shields.io/badge/Support%20us-Open%20Collective-41B883.svg" alt="Support us"></a>
  <a href="https://twitter.com/nestframework" target="_blank"><img src="https://img.shields.io/twitter/follow/nestframework.svg?style=social&label=Follow" alt="Follow us on Twitter"></a>
</p>
  <!--[![Backers on Open Collective](https://opencollective.com/nest/backers/badge.svg)](https://opencollective.com/nest#backer)
  [![Sponsors on Open Collective](https://opencollective.com/nest/sponsors/badge.svg)](https://opencollective.com/nest#sponsor)-->

## Description

[Nest](https://github.com/nestjs/nest) framework TypeScript starter repository.

# Task Board API

A modern, professional task management API built with NestJS, TypeScript, and PostgreSQL. This application provides a comprehensive RESTful API for managing users and tasks with authentication, authorization, and full CRUD operations.

## Features

- **User Management**: Complete user registration, authentication, and profile management
- **Task Management**: Full CRUD operations for tasks with user ownership
- **Real-time Notifications**: WebSocket-based live notifications for task events
- **Task Assignment**: Assign tasks to users with notifications
- **Email Notifications**: Automated email alerts for task assignments and submissions
- **Google Calendar Integration**: Sync tasks with Google Calendar events
- **Role-based Access**: Admin and user roles with different permissions
- **JWT Authentication**: Secure token-based authentication
- **UUID Primary Keys**: Professional UUID-based entity identification
- **Database Integration**: PostgreSQL with TypeORM
- **API Documentation**: Auto-generated Swagger/OpenAPI documentation
- **Input Validation**: Comprehensive request validation with class-validator
- **Error Handling**: Global exception filters and proper error responses
- **Testing**: Unit and E2E tests with Jest
- **Docker Support**: Containerized application with Docker Compose

## Tech Stack

- **Framework**: NestJS (Node.js)
- **Language**: TypeScript
- **Database**: PostgreSQL
- **ORM**: TypeORM
- **Real-time**: Socket.IO WebSockets
- **Authentication**: JWT (JSON Web Tokens)
- **Email Service**: Nodemailer
- **Integrations**: Google Calendar API
- **Validation**: class-validator, class-transformer
- **Documentation**: Swagger/OpenAPI
- **Testing**: Jest, Supertest
- **Containerization**: Docker, Docker Compose

## Installation

1. **Clone the repository**
```bash
git clone <repository-url>
cd nest-taskboard
```

2. **Install dependencies**
```bash
npm install
```

3. **Environment Setup**
```bash
# Copy the example environment file
cp env.example .env
# Edit .env with your database credentials and JWT secret
```

4. **Database Setup**
```bash
# Using Docker Compose (recommended)
docker-compose up -d

# Or set up PostgreSQL manually and update .env accordingly
```

## Running the Application

```bash
# Development mode with hot reload
npm run start:dev

# Production mode
npm run start:prod

# Using Docker
docker-compose up
```

The API will be available at `http://localhost:3000`

## API Documentation

Once the application is running, you can access the interactive API documentation at:
- **Swagger UI**: `http://localhost:3000/api`

## API Endpoints

### Authentication (Public)
- `POST /auth/signup` - Register a new user (returns user data, no token)
- `POST /auth/login` - Login and get JWT token

### User Profile (Protected - requires authentication)
- `GET /users/me` - Get current user profile
- `PATCH /users/me` - Update profile (name and email only)
- `DELETE /users/me` - Delete current user account
- `GET /users/all` - Get all users (admin only)
- `PATCH /users/:id/role` - Change user role (admin only)

### Tasks (Protected - requires authentication)
- `GET /tasks` - Get all tasks (paginated)
- `GET /tasks/my-tasks` - Get my assigned/created tasks
- `GET /tasks/:id` - Get task by ID
- `POST /tasks` - Create a new task
- `PATCH /tasks/:id` - Update task status
- `PATCH /tasks/:id/submit` - Submit task for review
- `PATCH /tasks/:id/assign/:assigneeId` - Assign task to user
- `DELETE /tasks/:id` - Delete task

### Notifications (Protected - requires authentication)
- `GET /notifications` - Get user notifications (paginated)
- `GET /notifications/unread-count` - Get unread notifications count
- `PATCH /notifications/:id/read` - Mark notification as read
- `PATCH /notifications/mark-all-read` - Mark all notifications as read

### Real-time WebSocket Events
- **Connection**: `ws://localhost:3000`
- `join` - Join user room with `{ userId: string }`
- `getNotifications` - Get notifications via WebSocket
- `markAsRead` - Mark notification as read
- `markAllAsRead` - Mark all notifications as read
- **Events Received**:
  - `newNotification` - New notification received
  - `unreadCount` - Updated unread count
  - `notifications` - Notifications list

### Integrations (Protected - requires authentication)
- `GET /integrations/health` - Check integrations health
- `GET /integrations/google-calendar/auth-url` - Get Google auth URL
- `GET /integrations/google-calendar/callback` - Google OAuth callback
- `POST /integrations/google-calendar/auth` - Connect Google Calendar
- `GET /integrations/google-calendar/events` - Get calendar events
- `GET /integrations/google-calendar/status` - Check connection status
- `DELETE /integrations/google-calendar/disconnect` - Disconnect calendar
- `DELETE /integrations/google-calendar/events/:eventId` - Delete calendar event

## Testing

```bash
# Unit tests
npm run test

# E2E tests
npm run test:e2e

# Test coverage
npm run test:cov

# Watch mode
npm run test:watch
```

## Database Schema

### User Entity
- `id` (UUID) - Primary key
- `name` (string) - User's full name
- `email` (string) - Unique email address
- `password` (string) - Hashed password
- `role` (enum) - USER, ADMIN
- `tasks` - One-to-many relationship with tasks
- `assignedTasks` - One-to-many relationship with assigned tasks

### Task Entity
- `id` (UUID) - Primary key
- `title` (string) - Task title
- `description` (string) - Task description
- `status` (enum) - PENDING, IN_PROGRESS, COMPLETED
- `dueDate` (datetime) - Optional due date
- `userId` (UUID) - Foreign key to task creator
- `assigneeId` (UUID) - Foreign key to assigned user
- `user` - Many-to-one relationship with creator
- `assignee` - Many-to-one relationship with assignee

### Notification Entity
- `id` (UUID) - Primary key
- `message` (string) - Notification message
- `type` (enum) - TASK_CREATED, TASK_ASSIGNED, TASK_SUBMITTED, TASK_COMPLETED
- `isRead` (boolean) - Read status
- `userId` (UUID) - Foreign key to user
- `user` - Many-to-one relationship with user
- `createdAt` (datetime) - Creation timestamp

### Google Token Entity
- `id` (UUID) - Primary key
- `userId` (UUID) - Foreign key to user
- `accessToken` (string) - Google access token
- `refreshToken` (string) - Google refresh token
- `expiryDate` (datetime) - Token expiry date

## Environment Variables

Required environment variables (see `.env.example`):

```bash
# Database
DB_HOST=localhost
DB_PORT=5432
DB_USERNAME=taskboard_user
DB_PASSWORD=taskboard_password
DB_DATABASE=taskboard_db

# JWT
JWT_SECRET=your-secret-key

# Google Calendar Integration (optional)
GOOGLE_CLIENT_ID=your-google-client-id
GOOGLE_CLIENT_SECRET=your-google-client-secret
GOOGLE_REDIRECT_URI=http://localhost:3000/integrations/google-calendar/callback

# Email Service (optional)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your-email@gmail.com
SMTP_PASS=your-app-password

# Application
NODE_ENV=development
PORT=3000
```

## Docker Support

The project includes Docker support for easy deployment:

```bash
# 1. Copy environment file and configure it
cp .env.example .env
# Edit .env file with your database credentials and JWT secret
# Important: Set DB_HOST=postgres for Docker

# 2. Start with Docker (choose one)
npm run docker:up              # Start

# 3. View logs
npm run docker:logs

# 5. Stop containers
npm run docker:down
```

### Available Docker Scripts:
- `npm run docker:build` - Build Docker images
- `npm run docker:up` - Start containers (with logs)
- `npm run docker:up:detached` - Start containers in background
- `npm run docker:down` - Stop containers
- `npm run docker:logs` - View app logs
- `npm run docker:restart` - Restart the app container
- `npm run docker:clean` - Clean up everything

## Project Structure

```
src/
├── auth/                    # Authentication module
│   ├── dto/                 # Auth-specific DTOs
│   ├── auth.controller.ts   # Auth endpoints
│   ├── auth.service.ts      # Auth business logic
│   ├── auth.module.ts       # Auth module configuration
│   ├── jwt-auth.guard.ts    # JWT authentication guard
│   └── jwt.strategy.ts      # JWT strategy
├── common/                  # Shared utilities
│   ├── decorators/          # Custom decorators (get-user, roles)
│   ├── filters/             # Exception filters
│   ├── guards/              # Authorization guards (roles)
│   └── pipes/               # Custom validation pipes
├── integrations/            # Third-party integrations
│   ├── entities/            # Integration entities (google-token)
│   ├── google-calendar.service.ts  # Google Calendar integration
│   ├── notion.service.ts    # Notion integration
│   ├── test.service.ts      # Test service
│   ├── integrations.controller.ts  # Integration endpoints
│   └── integrations.module.ts      # Integration module
├── notifications/           # Real-time notifications
│   ├── dto/                 # Notification DTOs
│   ├── entities/            # Notification entity
│   ├── notifications.controller.ts # Notification endpoints
│   ├── notifications.service.ts    # Notification business logic
│   ├── notifications.gateway.ts    # WebSocket gateway
│   ├── notifications.module.ts     # Notification module
│   └── email.service.ts     # Email notification service
├── tasks/                   # Task management
│   ├── dto/                 # Task-specific DTOs (create, update, assign)
│   ├── entities/            # Task entity
│   ├── tasks.controller.ts  # Task endpoints
│   ├── tasks.service.ts     # Task business logic
│   └── tasks.module.ts      # Task module configuration
├── users/                   # User management
│   ├── dto/                 # User-specific DTOs (create, update, role-change)
│   ├── entities/            # User entity
│   ├── users.controller.ts  # User endpoints
│   ├── users.service.ts     # User business logic
│   └── users.module.ts      # User module configuration
├── app.controller.ts        # Root controller
├── app.service.ts           # Root service
├── app.module.ts            # Root module
└── main.ts                  # Application entry point
```

### Architecture Benefits

✅ **Feature-Based Organization**: Each module contains its own DTOs, entities, and business logic  
✅ **Real-time Communication**: WebSocket gateway for live notifications  
✅ **Third-party Integrations**: Dedicated module for external API integrations  
✅ **Comprehensive Notifications**: Multi-channel notifications (in-app, email)  
✅ **Role-based Security**: Guards and decorators for authorization  
✅ **Separation of Concerns**: Clear boundaries between modules  
✅ **Shared Utilities**: Common decorators, filters, and pipes in `/common` folder  
✅ **Scalability**: Easy to add new modules without affecting existing code  
✅ **Maintainability**: Co-located files make features easier to understand and modify

## Contributing

1. Fork the repository
2. Create a feature branch
3. Make your changes
4. Add tests
5. Submit a pull request

## License

This project is licensed under the MIT License.