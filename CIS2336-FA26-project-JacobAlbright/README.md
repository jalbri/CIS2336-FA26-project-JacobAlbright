# UH Sugar Land Student Center — Web Project (Phases 2 & 3)

**Course:** CIS 2336, Fall 2026  
**Developer:** Jacob Albright  
**Contact:** jlalbright@CougarNet.UH.EDU

**Project status:** Front end and Express backend demonstration implemented.

This is an **individual class project**, based on the September 21, 2026 Planning & Design document. It imagines a future UH Sugar Land Student Center. **It is not an official UH website or reservation service.**

## Project structure

```text
CIS2336-FA26-project-JacobAlbright/
├── frontend/
│   ├── index.html             Home, navigation and developer contact
│   ├── FAQ.html               Five expandable questions
│   ├── roombooking.html       Five-room booking form
│   ├── reference.html         Sources and development notes
│   ├── styles.css             Shared responsive CSS
│   ├── script.js              Navigation, FAQs, validation and fetch calls
│   └── assets/favicon.svg
├── backend/
│   ├── app.js                 Express entry point, middleware, static files
│   ├── routes/bookingRoutes.js
│   ├── controllers/bookingController.js
│   ├── middleware/validation.js
│   ├── services/bookingStore.js
│   └── views/resultPage.js
├── tests/
│   ├── validation.test.js     Validation, conflict and controller unit tests
│   └── api.test.js            Full HTTP integration test (after npm install)
├── package.json
├── .gitignore
└── README.md
```

## First-time setup (Windows / VS Code)

1. Install Node.js 20 or newer from https://nodejs.org/ if needed.
2. Extract this ZIP. Open **CIS2336-FA26-project-JacobAlbright** as a folder in VS Code.
3. Open **Terminal > New Terminal**. Make sure the terminal is in the folder containing `package.json`.
4. Enter:

```powershell
npm.cmd install
npm.cmd start
```

5. Wait until the terminal displays `UH Sugar Land Student Center demo is running at http://localhost:8080`.
6. Open **http://localhost:8080** in Chrome. Use the normal website navigation.
7. Stop the server with **Ctrl+C** in the terminal. To run it again later, use `npm.cmd start`.

**Important:** In Windows PowerShell, use `npm.cmd` as shown; this avoids PowerShell execution-policy errors when invoking the `npm.ps1` shim. Do not open `frontend/index.html` by double-clicking, and do not use Live Server for booking testing. The JavaScript must contact the Express server at `localhost:8080`. Internet access is needed once for `npm.cmd install` and for the externally hosted sample images/fonts.

If port 8080 is busy, set the `PORT` environment variable and restart (PowerShell: `$env:PORT=3000; npm.cmd start`). Then use the matching URL.

## What the backend does

- **Express server:** Serves all existing HTML, CSS, JavaScript and SVG files from `frontend/`.
- **GET `/api/rooms`:** Returns five room names/descriptions.
- **GET `/api/availability`:** Receives `room`, `date`, `startTime`, `endTime` as query parameters. Returns `available: true` or `false`, and a message. Invalid queries receive HTTP 400.
- **POST `/api/bookings`:** Accepts JSON (from JavaScript `fetch`) or URL-encoded form data. Checks all form data again on the server. Valid bookings return HTTP **201** with a reference number and confirmation URL. Invalid data returns HTTP **422**. Overlaps return HTTP **409**, and the booking is declined.
- **GET `/booking/confirmation/:id`:** Server-generated confirmation page for a saved demo booking. Unknown references return HTTP 404.
- **GET `/booking/declined?reason=conflict`:** Server-generated decline page. Browser-form submissions are redirected to confirmation or decline with HTTP 303.

### Rules

1. Room must be one of **Room 1 through Room 5**.
2. Full name (2–80 characters), UH email, date, start time and end time are required.
3. Accepted student emails end in `@cougarnet.uh.edu` or `@uh.edu` (case-insensitive).
4. Date must be real and not earlier than the current date in the `America/Chicago` time zone. A same-day start must be later than the current Houston time.
5. End time must be later than start time. This demo does not invent official opening hours or a maximum booking duration.
6. Group size is optional (whole number 1–99); purpose is optional (120 characters maximum). These demo inputs do not constitute official room capacity rules.
7. A request is declined when its time overlaps an existing booking for **the same room and date**. For example, 10:00–11:00 conflicts with 10:30–11:30, but not with 11:00–12:00.

Bookings live in a JavaScript array **in memory**. They disappear when the server is stopped or restarted. Nothing is saved to a database, and no real reservations are placed. Availability is always checked again at POST time because another request could arrive after an earlier GET availability check.

## Test the website manually

1. Run `npm.cmd start`; open `http://localhost:8080/` and visit all four pages.
2. Check the mobile Menu button at a narrow screen width and expand all five FAQs.
3. Open **Book a Room**. Select **Room 1** and a **future date**, e.g. a date next week.
4. Enter 10:00 AM to 11:00 AM (using the 24-hour field if shown), your UH email, and your name.
5. Click **Check availability**. The room should be available before anyone reserves it.
6. Click **Check & Submit**. The server should return a **Demo booking confirmed** message. Click **View confirmation page** to verify the GET confirmation route.
7. Return to the form and request **Room 1**, same date, **10:30–11:30**. The server should decline it because the times overlap.
8. Try **Room 2** for that same date/time. It should be accepted because it is a different room.
9. Try **Room 1** from **11:00–12:00**. It should be accepted because it begins exactly when the original booking ends.
10. Try blank fields, a Gmail address, a past date, and end time earlier than start time. Specific validation messages should appear. Valid fields should remain filled in.
11. Restart the Node server. The previously reserved demo slots should show as available again.

### Automated tests

After `npm.cmd install`:

```powershell
npm.cmd test
```

The tests cover field validation, date/time restrictions, in-memory conflicts, correct HTTP status codes, GET availability, POST booking, page routing, JSON errors, and native HTML form redirects.

## How to submit Phase 3 (GitHub URL — not the ZIP)

Your instructor requires the **same local Git repository** used in Phase 2. If you already have that repository, copy the updated files from this ZIP into that repository folder, preserving the `frontend/`, `backend/`, and `tests/` directories. Do not replace its `.git` folder, and do not initialize a second repo inside it.

In the VS Code terminal of that Git repository, run:

```powershell
git status
git add frontend backend tests README.md package.json package-lock.json .gitignore
git commit -m "Implement Express room booking backend and validation"
git push
```

If you have not yet linked your repository to GitHub, set up GitHub's repository remote first. If you use a branch other than your current default branch, push that branch as instructed by your teacher.

**Submit only your GitHub repository URL on Canvas.** The project ZIP is provided for transferring the completed files, not as the direct Canvas submission. Real Git commit history is created when you make commits locally; a downloaded ZIP does not contain earlier commit history. Commit work in sensible increments as you review and finish it.

## Technologies and source notes

- HTML, CSS, and client-side JavaScript: pages, mobile navigation, FAQ accordion, input validation, `fetch` requests.
- Node.js and Express 5: static file server, routes, JSON and URL-encoded body parsing, error handling.
- Node.js built-in `node:test`: automated unit and integration tests; no testing framework dependency.
- Visual direction comes from the Planning & Design PDF: red `#C8102E`, charcoal `#202124`, white and soft gray; Montserrat and Open Sans.
- Photos are illustrative, externally hosted Unsplash images and **do not depict an actual new student center**. Credits and information/technical links are on `frontend/reference.html`.
- Express documentation: https://expressjs.com/en/5x/guide/routing/ and https://expressjs.com/en/5x/guide/using-middleware/

This project intentionally does not claim official UH operating hours, room policies, actual booking capacity, or live campus availability.
