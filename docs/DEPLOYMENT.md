# Deployment notes

The included Compose stack is configured for local development. For production, use HTTPS, generated secrets, a production database, real SMTP, and an always-running reminder worker.

## Render or Railway

Create two Node services from the same GitHub repository.

| Service | Root | Build | Start |
| --- | --- | --- | --- |
| API web service | server | npm install --omit=dev | npm start |
| Background worker | server | npm install --omit=dev | npm run worker |

After generating and committing lockfiles, use npm ci --omit=dev.

Set NODE_ENV=production, MONGODB_URI, the three secret values, FRONTEND_ORIGIN, and SMTP values in the provider dashboard. The API uses PORT supplied by the platform. Set the health check to /api/v1/health.

The worker must remain running to process reminders. Check the provider's current plan support and SMTP network policies. If the hosting plan blocks Gmail SMTP, use a compatible SMTP provider/plan. Do not rely on free-plan assumptions for continuous worker operation.

Use the exact trusted proxy hop count for the chosen topology. Validate rate limiting from real external requests after deployment.

## MongoDB Atlas

Create a database user with access limited to this application's database. Add the backend's permitted network egress addresses to the Atlas IP access list. Put the driver connection string in MONGODB_URI. Both API and worker use the same database.

## Vercel frontend

Import the GitHub repository with root directory client. Use build command npm run build and output directory dist. Keep VITE_API_BASE_URL=/api/v1 and VITE_MOCK_API=false.

For same-origin browser cookies, add client/vercel.json with the following configuration, replacing the API hostname:

```json
{
  "rewrites": [
    { "source": "/api/:path*", "destination": "https://YOUR-API-HOST/api/:path*" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

Set FRONTEND_ORIGIN on the API to the exact public frontend origin, including https://. The external rewrite keeps browser API requests on the frontend origin. Test login and Set-Cookie behavior after deployment. Avoid caching authenticated API responses.

## Netlify frontend

Use base directory client, build command npm run build, and publish directory dist. Create client/public/_redirects before building:

```text
/api/* https://YOUR-API-HOST/api/:splat 200
/* /index.html 200
```

Set the API FRONTEND_ORIGIN to the exact Netlify frontend origin and verify cookie forwarding.

An alternative is same-site custom domains, such as attendance.college.edu and api.college.edu, with VITE_API_BASE_URL set to the full HTTPS API URL. Keep CORS and Origin checks configured for the exact frontend. Unrelated frontend and backend domains without a proxy are incompatible with the supplied SameSite Strict cookie setup.

## Release checklist

Run tests and build, configure real lab coordinates, test a real phone over HTTPS, verify a reminder in a controlled inbox, confirm worker logs, and check that unauthenticated/admin-only routes behave correctly. Keep production fixtures disabled.

References:
- https://render.com/docs/background-workers
- https://vercel.com/docs/routing/rewrites
- https://www.mongodb.com/docs/atlas/troubleshoot-connection/
