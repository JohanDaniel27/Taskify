# Taskify deployment

The hosted [frontend](https://taskify-theta-bay.vercel.app) deploys from main.
The [API](https://taskify-api-3ii2.onrender.com/api/health) deploys from independent-setup.
When changing both services, deploy the compatible API first and verify its health
before publishing the client. Keep both branches synchronized after each release.

For a separate deployment, use your own empty database. The local MongoDB directory
and server/.env stay on the development machine.

## Connect your own infrastructure

1. In your Atlas account create a fresh cluster and a dedicated database user with read/write access to the taskify database. Restrict network access to the backend's outbound IPs. Use the Atlas connection string with /taskify before the query parameters.
2. In Vercel import JohanDaniel27/Taskify with root directory client. Use npm ci, npm run build and output dist. Reserve the production domain. Set VITE_API_URL to the final Render origin followed by /api and rebuild once the backend address is known. client/vercel.json handles direct links such as /invite and /notifications.
3. In Render create a Blueprint from render.yaml. Select the branch containing your tested server changes. Set DATABASE_URL to the new Atlas URI and CLIENT_ORIGINS to the Vercel HTTPS origin, with no path. List the production origin first because it is used for invitation links. Render generates the signing secret. Use one API instance for Socket.IO.
4. In the Render environment optionally set RESEND_API_KEY and INVITE_FROM using a verified sending address. Keep them out of Vercel and Git. Without both values the Members page provides a link for manual delivery. A queued email still requires delivery by the provider.
5. Check the backend /api/health endpoint. HTTP 200 means MongoDB is connected. HTTP 503 means the API is not ready. Register your account, create a project and test with a second account you control. Check that accepting an invitation grants access once, a comment appears in Notifications and the read state survives refresh.

## Invitations and activity

Project admins can issue seven-day, email-bound links, revoke pending links or add existing accounts directly. Reissuing an invitation invalidates the earlier link. Only the hashed token is stored. A localhost link is usable on the same computer until a reachable frontend is configured.

Notifications cover comments and task edits recorded after this update, excluding your own actions. They persist while the task and your project membership exist. Removing a member ends access to their previous notifications for that project.

## Verification

From the repository root with Chrome and the dependencies installed:

    npm test --prefix server
    npm run test:board --prefix server

These commands use disposable MongoDB instances. Email delivery is simulated during tests. Do not run the demo seed against a hosted database.
