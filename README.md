# Librario – Library Management System (Frontend)

Browser-based frontend for the Librario Library Management System.

## Project structure

- `HTML/` – application pages
- `CSS/` – page stylesheets
- `JS/` – browser-side JavaScript, API helpers and page behaviour

## Prerequisites

- A modern web browser
- The companion Spring Boot backend and MySQL database for live application features

## Run locally

1. Clone or download this repository.
2. Open the repository in Visual Studio Code.
3. Start a local static web server (for example, the Live Server extension).
4. Open the landing page at `HTML/landing.html`.
5. Start the backend separately using its setup instructions:
   https://github.com/vadlavaishnavii/Librario-Backend

The current frontend API helper and authentication scripts use `http://localhost:8080`. The backend must therefore be running locally on that address for API-backed features.

## Main pages and scripts

The repository keeps page markup, styles and browser scripts in separate `HTML`, `CSS` and `JS` directories. Refer to those directories for the current implementation.

## Security and deployment

- Do not place database passwords, email app passwords, JWT secrets or other backend credentials in frontend JavaScript.
- Browser code is public to every visitor; never embed private API keys in it.
- Before deployment, configure the frontend API base URL and backend CORS allowlist for the actual deployment domains.
- Use HTTPS for deployed applications.

## Backend

https://github.com/vadlavaishnavii/Librario-Backend

## Verification status

The README describes the current repository layout and local run approach. End-to-end browser/API behaviour and deployment have not yet been verified.
