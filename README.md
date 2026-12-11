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
4. Open `HTML/landing.html` through Live Server (for example, `http://127.0.0.1:5500/HTML/landing.html`).
5. Start the backend separately using its setup instructions:
   https://github.com/vadlavaishnavii/Librario-Backend

The frontend defaults to the backend at `http://localhost:8080`. Set `window.LIBRARIO_API_BASE_URL` before loading the page scripts when using a different backend URL, or update the default in `JS/api.js`. Keep the value as the backend origin only (for example, `https://your-api.example.com`); the frontend appends API paths itself.

## Main pages and scripts

The repository keeps page markup, styles and browser scripts in separate `HTML`, `CSS` and `JS` directories. Refer to those directories for the current implementation.

## Continuous integration

GitHub Actions checks JavaScript syntax with Node.js 20 on pushes to the working branches and pull requests targeting the default branch.

## Security and deployment

- Do not place database passwords, email app passwords, JWT secrets or other backend credentials in frontend JavaScript.
- Browser code is public to every visitor; never embed private API keys in it.
- Before deployment, configure the frontend API base URL and backend CORS allowlist for the actual deployment domains.
- Use HTTPS for deployed applications.

## Backend

https://github.com/vadlavaishnavii/Librario-Backend

## Verification status

The README describes the current repository layout and local run approach. End-to-end browser/API behaviour and deployment have not yet been verified.
