# UH Sugar Land Student Center — CIS 2336 Final Web Project

**Developer:** Jacob Albright  
**UH email:** jlalbright@CougarNet.UH.EDU  
**Course:** CIS 2336 · Fall 2026  
**Technologies:** HTML, CSS, client-side JavaScript, Node.js 20+, Express 5

## Project overview

A responsive, student-created website imagining a new UH Sugar Land Student Center. Students can browse five proposed rooms, check availability, and submit a **demonstration** room booking. The browser sends GET and POST requests to an Express server that validates the request and prevents time conflicts.

**This is a class project, not an official UH website.** The rooms and bookings are illustrative, and the application does not reserve real campus facilities. Demo bookings are kept **in memory** and disappear when the Node.js server restarts.

## Features

- **Home:** responsive, JavaScript-controlled mobile navigation; introduction; student-center highlights; developer contact.
- **FAQ:** five accessible collapsible questions.
- **Book a Room:** five room choices; required contact, date, and time fields; inline client-side validation; GET availability check; POST booking; immediate confirmation or decline.
- **References:** information sources, photo credits, technical documentation, and development notes.
- **Backend:** Express HTTP routing, static front-end hosting, request-body parsing, independent server validation, time-overlap checking, and server-generated confirmation/decline pages.

## Project folder structure

```text
CIS2336-FA26-project-JacobAlbright/
├── frontend/
│   ├── index.html                  Home
│   ├── FAQ.html                    Five collapsible FAQs
│   ├── roombooking.html            Five-room booking form
│   ├── reference.html              Sources and media credits
│   ├── styles.css                  Shared responsive design
│   ├── script.js                   Navigation, FAQ, validation, fetch
│   └── assets/favicon.svg
├── backend/
│   ├── app.js                      Express entry point and middleware
│   ├── routes/bookingRoutes.js     HTTP route definitions
│   ├── controllers/bookingController.js  HTTP request and result handling
│   ├── middleware/validation.js    Server-side form and date/time rules
│   ├── services/bookingStore.js    In-memory bookings and overlap checks
│   └── views/resultPage.js        Confirmation and decline HTML
├── tests/
│   ├── validation.test.js          Unit tests of rules and storage
│   ├── api.test.js                 HTTP API and static page checks
│   └── site.test.js                Front-end page and local link checks
├── package.json                   Scripts and Express dependency
├── package-lock.json              Created by npm install, if committed
├── .gitignore
└── README.md
```

## Requirements and setup

1. Install **Node.js 20 or newer**: https://nodejs.org/ .
2. Open the project folder containing `package.json` in **VS Code**.
3. Open **Terminal → New Terminal** and run:

```powershell
npm.cmd install
npm.cmd test
npm.cmd start
```

4. Look for: `UH Sugar Land Student Center demo is running at http://localhost:8080`
5. Open **http://localhost:8080** in your browser. Use the site links to explore the pages.
6. Leave the server terminal open while testing. Press **Ctrl+C** to stop it.

`npm.cmd` is used because Windows PowerShell sometimes blocks the `npm.ps1` script. On macOS/Linux or in a configured terminal, use `npm install`, `npm test`, and `npm start` instead. `npm run dev` runs Node.js in watch mode.

**Do not launch the booking form with `file://` or VS Code Live Server.** It needs the Express server to respond to `/api/...` requests. Images and fonts hosted remotely may require internet connectivity.

### Troubleshooting

- **`npm.ps1 cannot be loaded`**: use `npm.cmd` rather than `npm` in PowerShell.
- **`Cannot find module 'express'`**: run `npm.cmd install` in the folder that contains `package.json`.
- **`EADDRINUSE: address already in use :::8080`**: stop another instance with **Ctrl+C**, or run `$env:PORT=3000; npm.cmd start` and use http://localhost:3000.
- **`Cannot connect to the server` in the booking form**: verify the terminal shows the server startup message and browse to http://localhost:8080, not directly to an HTML file.
- **Old bookings disappeared**: this is expected; the app intentionally uses temporary memory instead of a database.

## How the frontend and backend work together

1. Express (`backend/app.js`) serves the files in `frontend/` from the root URL.
2. The form in `roombooking.html` collects room, name, UH email, date, start time, end time, and optional details.
3. `frontend/script.js` checks required fields and displays specific inline errors. It calls **GET `/api/availability`** when the student checks a time slot.
4. When the student submits, the browser calls **POST `/api/bookings`**. Express parses the JSON body and calls `validateBooking()` in the backend, regardless of browser validation.
5. `bookingStore.reserve()` checks for an existing overlapping reservation for the same room and date, then creates the new demo booking only if the slot is free.
6. The UI displays success or an error, with a link to the server-rendered confirmation page. The server also supports URL-encoded HTML form submissions, which redirect to the relevant result page.

### API routes

| Method | Route | Result |
|---|---|---|
| GET | `/api/rooms` | JSON list of five rooms |
| GET | `/api/availability?room=Room%201&date=YYYY-MM-DD&startTime=10%3A00&endTime=11%3A00` | JSON `available: true/false`, or HTTP 400 for invalid fields |
| POST | `/api/bookings` | HTTP 201 confirmed; 409 time conflict; 422 invalid fields |
| GET | `/booking/confirmation/:id` | Server-rendered confirmation page; 404 if missing |
| GET | `/booking/declined?reason=conflict` | Server-rendered decline page |

Example POST JSON:

```json
{
  "room": "Room 1",
  "date": "2027-01-12",
  "startTime": "10:00",
  "endTime": "11:00",
  "fullName": "Test Student",
  "email": "test@cougarnet.uh.edu",
  "groupSize": 2,
  "purpose": "Study group"
}
```

The sample date above is only an example; use a **future date** relative to when you run the server.

### Validation and availability rules

- Exactly **Room 1** through **Room 5** are supported.
- Name: 2–80 characters; email: `@cougarnet.uh.edu` or `@uh.edu`.
- Date must be a valid calendar date, not in the past in **America/Chicago**. Today's start time must be later than the current Houston time.
- Start/end times must be valid 24-hour `HH:MM`, and the end must follow the start.
- Group size and purpose are optional; if entered, group size is 1–99 and purpose is up to 120 characters.
- Reservations overlap if they use the same room and date and their periods intersect. Example: **10:00–11:00** conflicts with **10:30–11:30**, but not with **11:00–12:00**.
- Availability is rechecked on **POST**, because an earlier GET check is not a guarantee.
- This simple in-memory approach assumes **one running Node.js process**; it is a classroom demonstration, not a production multi-server database.

## Testing and debugging

Run automated unit, site-integrity, and HTTP tests:

```powershell
npm.cmd test
```

The test files verify form validation, Houston-local dates, all five rooms, XSS-safe result page content, availability conflicts, adjacent bookings, static page links, HTML form handling, confirmation/decline pages, status codes, error handling, and GET/POST requests. The HTTP integration test runs when `npm install` has installed Express.

### Manual end-to-end checklist

- [ ] Start the server, open Home, FAQ, Book a Room, and References, and check that CSS/images load.
- [ ] Shrink the browser; use the JavaScript mobile menu. Expand and collapse all five FAQs.
- [ ] Choose Room 1 on a future date, 10:00–11:00. **Check availability** should say available.
- [ ] Enter a valid UH email and full name; submit. The booking should confirm, and the confirmation page should load.
- [ ] Repeat Room 1, same date, 10:30–11:30. It should decline due to overlap.
- [ ] Try Room 2 at 10:30–11:30; it should confirm since it is a different room.
- [ ] Try Room 1 at 11:00–12:00; it should confirm since it is adjacent rather than overlapping.
- [ ] Try invalid email, missing fields, a past date, and end time before start time; inline errors should display without wiping other fields.
- [ ] Stop and restart the server; the original Room 1 slot should be available again (in-memory storage).

**Verification note:** Run `npm.cmd test` locally and check that the terminal reports **0 failures and 0 skipped tests** before final submission. A passing startup message alone does not prove that the entire booking workflow works.

## Version control and Canvas submission

This final phase **continues the existing Phase 2 / Phase 3 GitHub repository**. Do not create a separate repository or add a nested `.git` directory. Work in your original local Git checkout, preserve the earlier commit history, and make a commit for your final changes:

```powershell
git status
git add frontend backend tests README.md package.json .gitignore
git commit -m "Finish front-end/backend integration and final documentation"
git push
```

If `package-lock.json` has been generated or changed and is tracked by Git, stage it too (`git add package-lock.json`). **Do not commit `node_modules/`**. Confirm on GitHub that the latest commit contains the final README and tests, then **submit only the GitHub repository URL on Canvas**.

The README is in the **main project folder** (next to `package.json`), matching the instructor's required project structure. The GitHub repository root may contain this project as a single top-level directory; if so, open that directory to find the README.

## Sources and credits

- Visual direction and page structure: CIS 2336 Planning & Design document (September 21, 2026).
- HTML, CSS, and JavaScript technical references and remote-image attribution: `frontend/reference.html`.
- Express routing and middleware: https://expressjs.com/en/5x/guide/routing.html and https://expressjs.com/en/5x/guide/using-middleware.html
- README documentation approach: https://www.freecodecamp.org/news/how-to-write-a-good-readme-file/

The project does not claim official UH building hours, reservation policies, real rooms, or actual campus availability.
