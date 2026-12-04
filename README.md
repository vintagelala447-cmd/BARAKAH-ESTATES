# BARAKAH ESTATES — Website + Lead Backend

A responsive English/Hindi real-estate enquiry website with a private admin dashboard and Excel export.

## What it includes
- Customer enquiry form for Buy / Sell / Rent.
- Property types: plot, flats, house, villa, shop, office, warehouse and more.
- Budget, preferred location, mobile number and other requirements.
- English/Hindi language toggle.
- Server-side validation and basic rate limiting.
- SQLite database stored on the server in `data/barakah-leads.sqlite`.
- Private admin dashboard at `/admin`.
- Download all leads as a formatted `.xlsx` Excel workbook.

## Run on your laptop (Windows / macOS / Linux)
1. Install Node.js 18 or newer from https://nodejs.org/
2. Extract this ZIP folder.
3. Open a terminal / Command Prompt inside the extracted folder.
4. Run `npm install`
5. Copy `.env.example` to `.env`.
   - Windows Command Prompt: `copy .env.example .env`
   - macOS/Linux: `cp .env.example .env`
6. Edit `.env` and set a strong `ADMIN_PASSWORD` and a long random `SESSION_SECRET`.
7. Run `npm start`
8. Open `http://localhost:3000` for the public website.
9. Open `http://localhost:3000/admin` for the private admin dashboard.

## How Excel saving works
Every valid submission is saved to the SQLite database on the server. In the admin dashboard, click **Download Excel** to download `barakah-estates-enquiries.xlsx`. Excel export includes all leads, not just the latest 1,000 shown on the dashboard.

## Important: local vs live website
- If you run this on your laptop, it is available only while the server is running and is not automatically public on the internet.
- To accept enquiries from customers anywhere, deploy this project to a hosting provider with persistent storage / a managed database and HTTPS. Keep `.env` secrets private.
- For a live deployment, use a persistent disk or managed database; do not deploy SQLite to an ephemeral filesystem.
- If you want to save to an Excel file directly on your own laptop while the website is public, a local always-on sync service or a cloud spreadsheet integration is needed. This project instead saves safely on the website server and lets you download the latest Excel file from the admin panel.
- Replace the sample visual identity details with your official logo, business phone number, address and verified contact details before launch.

## Security notes
- Set strong unique secrets in `.env`.
- Use HTTPS in production and set `NODE_ENV=production`.
- Back up the `data` directory regularly.
- Restrict admin credentials to trusted staff only.
