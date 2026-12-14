# TaskFlow

TaskFlow is a small task management web app. The React client lets you create, edit, complete, search, filter, and delete tasks, view tasks with due dates, and see in-app reminders for pending tasks that are overdue or due within three days. Task data is stored in MongoDB through an Express API.

## Features

- Dashboard counts for total, completed, and pending tasks
- Task creation and editing with title, description, priority, and due date
- Search by task title and filter by status
- Calendar view of tasks that have due dates
- In-app reminders for pending tasks due today, within the next three days, or overdue
- MongoDB persistence through a REST API

The profile, logout, and notification preference screens are demo UI. Authentication is not implemented, and the notification preference is kept only in page state.

## Stack and layout

- **Client:** React 19, Vite, Axios, and Lucide icons (`client/`)
- **Server:** Node.js, Express 5, Mongoose, and dotenv (`server/`)
- **Database:** MongoDB

```text
client/
  src/                 React application and API client
  package.json         Client scripts and dependencies
server/
  models/Task.js       Task schema
  routes/taskRoutes.js Task API routes
  server.js            Express app and MongoDB connection
  package.json         Server scripts and dependencies
```

## Requirements

- Node.js and npm
- A MongoDB instance and connection URI

## Run locally

1. In `server/`, create a `.env` file with your MongoDB connection string:

   ```dotenv
   MONGO_URI=mongodb://127.0.0.1:27017/taskflow
   PORT=5000
   ```

   `PORT` is optional; the server defaults to `5000`.

2. Install server dependencies and start the API:

   ```sh
   cd server
   npm install
   npm run dev
   ```

   The API starts after it connects to MongoDB. `npm start` runs it without nodemon.

3. In a second terminal, install client dependencies and start Vite:

   ```sh
   cd client
   npm install
   npm run dev
   ```

4. Open the local URL printed by Vite. The client currently sends API requests to `http://localhost:5000/api`; run the server on that address for the client to connect.

## API

All task routes are mounted under `/api/tasks`. Responses use JSON.

| Method | Path | Description | Success |
| --- | --- | --- | --- |
| `GET` | `/api/tasks` | List tasks, newest first | `200` with an array |
| `POST` | `/api/tasks` | Create a task | `201` with the created task |
| `PUT` | `/api/tasks/:id` | Update task fields | `200` with the updated task |
| `DELETE` | `/api/tasks/:id` | Delete a task | `200` with a confirmation message |

Example create request:

```json
{
  "title": "Prepare project notes",
  "description": "Collect the open questions",
  "priority": "Medium",
  "status": "Pending",
  "dueDate": "2026-12-20"
}
```

`title` is required. `description` defaults to an empty string, `priority` to `Medium`, `status` to `Pending`, and `dueDate` to `null`. Allowed priorities are `Low`, `Medium`, and `High`; allowed statuses are `Pending` and `Completed`. Mongoose adds `createdAt` and `updatedAt` timestamps. Invalid data and invalid IDs return `400`; updates and deletes for IDs not found return `404`.

## Available scripts

Run these from the relevant directory:

| Directory | Command | Purpose |
| --- | --- | --- |
| `client/` | `npm run dev` | Start the Vite development server |
| `client/` | `npm run build` | Build the client for production |
| `client/` | `npm run preview` | Preview a client build |
| `client/` | `npm run lint` | Run ESLint |
| `server/` | `npm run dev` | Start the API with nodemon |
| `server/` | `npm start` | Start the API with Node.js |

## Current scope

The app is a local development project. The client API URL is currently fixed to `http://localhost:5000/api`. The server enables CORS for development and does not configure authentication or authorization. The profile and logout pages are placeholders; task data is not associated with user accounts.
