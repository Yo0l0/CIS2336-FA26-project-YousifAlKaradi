# UH Sugar Land Student Center

CIS 2336 web application by Yousif Al Karadi. Students can explore the proposed center and reserve one of five rooms in the project demo.

## Run locally

Requires Node.js 18 or later and npm. From the repository root:

```sh
npm --prefix backend ci
npm --prefix backend start
```

Open http://localhost:3000 and choose **Book a room**. Express serves both the frontend and the booking API on the same port. Set the optional `PORT` environment variable to use a different port. An internet connection is needed for the remote photos.

## Booking API

| Method and path | Inputs | Results |
| --- | --- | --- |
| GET `/api/availability` | Query parameters `room`, `date`, `startTime`, `endTime` | 200 with `available` and `message`, or 400 for invalid input |
| POST `/api/bookings` | JSON with the same four fields plus `studentName`, `email`, and `purpose` | 201 for confirmation, 400 for invalid input, or 409 for a conflict. The JSON response includes `message`. |

Use a room name from the form, a calendar date in `YYYY-MM-DD` format, and 24-hour times in `HH:mm` format. Dates and times are interpreted in Central Time. The name and purpose are required, with limits of 100 and 500 characters. Email must end in `@uh.edu` or `@cougarnet.uh.edu`.

The server stores bookings in a JavaScript object keyed by room. It checks for overlaps on the same date and allows adjacent bookings. The POST route checks availability again before saving, since another request may have booked the room after a GET check. Restarting the server clears all bookings. The availability response contains no student contact details.

## Verify the booking flow

1. Choose a future date and check a room for 10:00–11:00. Expect an available message.
2. Enter a name, UH email, and purpose, then submit. Expect confirmation.
3. Try the same room and date for 10:30–11:30. Expect a conflict.
4. Try 11:00–12:00 for the same room or the original time in a different room. Expect confirmation.
5. Try an end time earlier than the start time or a non-UH email address. Expect validation feedback.
6. With two tabs, choose the same open slot and submit both requests. One should confirm and the other should report a conflict.

## Project structure

- `backend/app.js` serves the website and handles validation, availability checks, and reservations.
- `backend/package.json` and `backend/package-lock.json` define the Node dependencies.
- `frontend/` contains the site pages, stylesheet, and browser JavaScript. The Reference page records sources and AI prompts.

## Contact

Yousif Al Karadi · yalkarad@cougarnet.uh.edu
