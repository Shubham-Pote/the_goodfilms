# Security policy

Report suspected vulnerabilities privately using the repository [security advisory form](https://github.com/Shubham-Pote/the_goodfilms/security/advisories/new) if private vulnerability reporting is available. Otherwise, send a message to the public email address listed on the [maintainer's GitHub profile](https://github.com/Shubham-Pote) and request a secure reporting channel before sharing sensitive details. Use public issues for ordinary bugs.

Include the affected revision, component, scope of impact, and minimal steps to reproduce. Remove tokens, session details, account information, database connection details, and proprietary media URLs from evidence. Avoid testing against other users or live data without authorization.

## Secret handling

- Keep `TMDB_API_KEY`, `JWT_SECRET`, and `DATABASE_URL` in the server environment. The catalog API adds the upstream TMDB key on the server.
- Treat client variables prefixed with `BUN_PUBLIC_` as publicly visible. Never put private API keys, database URLs, or JWT signing secrets in client configuration.
- Use the checked-in environment examples as templates and keep populated `.env` files out of version control. Use a separate development database for local testing.
- If a secret is exposed, revoke or rotate it with its provider, update the applicable server configuration, and assess the impact. Removing a credential from the current branch alone does not remove it from Git history.
