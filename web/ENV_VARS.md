## Web app environment variables

Set these in `.env.local`:

- `NEXT_PUBLIC_COOKIE_AUTH` (boolean string): `true` to use httpOnly cookies from backend; `false` for bearer token fallback during development.
- `NEXT_PUBLIC_CSRF_HEADER` (string): CSRF header name to send on mutating requests when using cookies. Default: `x-csrf-token`.
- `NEXT_PUBLIC_CSRF_TOKEN` (string): Dev token value for CSRF while server verification is stubbed.
- `NEXT_PUBLIC_IMAGE_DOMAINS` (comma-separated): Allowlisted image domains for Next Image.
- `NEXT_PUBLIC_ACCESS_COOKIE_NAME` (string): Name of the access cookie set by the API (default `access`).


