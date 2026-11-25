# Security notes — current build

## Implemented
- Provider keys are not hardcoded into source.
- Provider keys are not persisted in a database or file.
- Frontend holds the entered key in React component memory; page refresh clears it.
- Browser sends the key to the backend in `X-Provider-Api-Key`.
- Backend sends the key to the selected provider over HTTPS.
- CORS is restricted to configured frontend origins.
- Prompt and model lengths are bounded.
- Provider requests have a timeout.

## Not implemented — required before public launch
- Authentication and authorization.
- Per-user/workspace data isolation.
- Rate limits, quotas, bot protection, and abuse monitoring.
- Audit logs with secrets redacted.
- Encrypted storage for any future saved provider credentials.
- Request-size controls at the reverse proxy and additional operational hardening.
- Formal security review and dependency update process.

Do not expose the backend as an unrestricted public proxy. Add authentication and rate limiting before inviting public users. Never commit `.env` files, API keys, access tokens, or credentials.
