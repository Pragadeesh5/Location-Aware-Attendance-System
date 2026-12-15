# Project folder structure

```text
location-aware-attendance/
|-- .github/
|   |-- workflows/
|   |   `-- ci.yml
|   `-- pull_request_template.md
|-- client/
|   |-- src/
|   |   |-- api/
|   |   |   `-- index.js
|   |   |-- auth/
|   |   |   `-- AuthContext.jsx
|   |   |-- components/
|   |   |   `-- Common.jsx
|   |   |-- hooks/
|   |   |   |-- useLoad.js
|   |   |   `-- useLocation.js
|   |   |-- mocks/
|   |   |   `-- adapter.js
|   |   |-- pages/
|   |   |   |-- AuthPage.jsx
|   |   |   |-- Dashboard.jsx
|   |   |   |-- Sessions.jsx
|   |   |   |-- StudentPage.jsx
|   |   |   `-- Venues.jsx
|   |   |-- App.jsx
|   |   |-- main.jsx
|   |   `-- styles.css
|   |-- .dockerignore
|   |-- .env.example
|   |-- Dockerfile
|   |-- index.html
|   |-- nginx.conf
|   |-- package.json
|   `-- vite.config.js
|-- docs/
|   |-- API.md
|   |-- DEPLOYMENT.md
|   |-- FOLDER_STRUCTURE.md
|   |-- GITHUB_WORKFLOW.md
|   |-- SCHEMAS.md
|   |-- SECURITY.md
|   |-- TESTING.md
|   `-- VERIFICATION.md
|-- scripts/
|   `-- setup.mjs
|-- server/
|   |-- src/
|   |   |-- config/
|   |   |   |-- database.js
|   |   |   |-- env.js
|   |   |   `-- logger.js
|   |   |-- controllers/
|   |   |   `-- index.js
|   |   |-- jobs/
|   |   |   |-- reminderProcessor.js
|   |   |   `-- reminderWorker.js
|   |   |-- middleware/
|   |   |   |-- auth.js
|   |   |   |-- errors.js
|   |   |   `-- rateLimit.js
|   |   |-- models/
|   |   |   `-- index.js
|   |   |-- routes/
|   |   |   `-- index.js
|   |   |-- services/
|   |   |   |-- attendance.js
|   |   |   |-- auth.js
|   |   |   |-- reminders.js
|   |   |   |-- sessions.js
|   |   |   `-- venues.js
|   |   |-- utils/
|   |   |   |-- data.js
|   |   |   |-- errors.js
|   |   |   `-- geofence.js
|   |   |-- validators/
|   |   |   `-- index.js
|   |   |-- app.js
|   |   `-- index.js
|   |-- test/
|   |   |-- integration/
|   |   |   `-- api.test.js
|   |   |-- data.test.js
|   |   `-- geofence.test.js
|   |-- .dockerignore
|   |-- .env.example
|   |-- Dockerfile
|   `-- package.json
|-- .env.example
|-- .gitignore
|-- README.md
`-- compose.yaml
```
