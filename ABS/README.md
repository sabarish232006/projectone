# Online Appointment Booking System

A responsive appointment-booking demonstration built with Flask, HTML, CSS, and vanilla JavaScript. User accounts, providers, schedules, and appointments are stored in the browser's LocalStorage; no database or real authentication service is required.

## Features

- Demo user and admin sign-in, registration, session persistence, and logout
- Dashboard metrics, recent activity, and Chart.js visualizations
- Searchable provider directory with categories, ratings, and availability
- Date-aware appointment booking with dynamically generated slots and duplicate-slot protection
- Appointment history, filtering, cancellation, and rescheduling
- Admin views for users, providers, schedules, and all bookings
- Add, edit, and remove providers; approve, reject, and reset bookings
- Resettable sample data (10 providers and sample appointments)
- Responsive layout, toast messages, confirmation dialogs, and empty states

## Run locally

Python 3.9+ is recommended.

```powershell
py -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
python app.py
```

Open [http://127.0.0.1:5000](http://127.0.0.1:5000).

Demo sign-in:

- User: `alex@demo.com` / `demo123`
- Admin: `admin@demo.com` / `admin123`

The demo credentials are initialized in the browser. Data is isolated to the browser profile and can be restored using **Reset demo data** in the profile menu.

## Deploy

The included `Procfile` runs the Flask application with Gunicorn on hosts such as Render, Railway, or Heroku-compatible platforms. Set `PORT` as supplied by the platform and set a unique `SECRET_KEY`. Example:

```text
gunicorn app:app
```

This project intentionally uses LocalStorage for showcase purposes. It is not suitable for real patient or sensitive personal data: client-side records can be edited by users, are not shared across devices, and are not backed up.
