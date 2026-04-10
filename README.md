# 🚗 Vehicle Service Management System (VSMS)

A full-stack backend system for managing vehicle service operations — including customers, vehicles, job cards, services, invoices, and analytics.

Built with **Node.js + Express + SQLite (no setup needed)** for quick deployment and testing.

---

## 🌍 Live Demo

🔗 [View Live Application](https://vsms-vehicle-mgmt-system.onrender.com)

## ✨ Features

* 🔧 Full CRUD APIs for all major entities
* 🚘 Vehicle & customer management with relationships
* 📋 Job card workflow (Pending → In Progress → Completed → Delivered)
* 💰 Automated invoice generation (GST + discount calculation)
* 📦 Spare parts tracking & stock handling
* 📊 Reports API (dashboard, revenue, service popularity, low stock)
* ⚡ Lightweight SQLite database (no MySQL setup required)

---

## 📂 Project Structure

```
vsms/
├── vsms_schema_sqlite.sql   ← Auto-loaded DB schema (SQLite)
├── TESTING_GUIDE.txt        ← API testing (curl commands)
│
└── server/
    ├── app.js               ← Express app entry point
    ├── db.js                ← SQLite connection + query wrapper
    ├── .env.example         ← Environment config template
    ├── package.json
    └── routes/
        ├── customers.js
        ├── vehicles.js
        ├── mechanics.js
        ├── appointments.js
        ├── jobcards.js
        ├── services.js
        ├── spareparts.js
        ├── invoices.js
        ├── payments.js
        └── reports.js
```

---

## 🚀 Quick Start (No Database Setup Needed)

```bash
# 1. Install dependencies
cd server
npm install

# 2. Start server
npm start
```

Server will run at:

```
http://localhost:3000
```

---

## 🔗 API Base URL

```
http://localhost:3000/api
```

Example:

```
GET /api/customers
GET /api/vehicles
POST /api/jobcards
```

---

## ⚙️ Environment Configuration

Create a `.env` file in `server/`:

```
PORT=3000
NODE_ENV=development
```

---

## 🧪 Testing APIs

Use:

* `TESTING_GUIDE.txt` (included)
* Postman / Thunder Client / curl

---

## 🧠 Tech Stack

* **Backend:** Node.js, Express
* **Database:** SQLite (via `sqlite3`)
* **Architecture:** REST API

---

## ⚠️ Notes

* Originally designed for MySQL, adapted to SQLite for portability
* Some advanced features (triggers, strict FK enforcement) are simplified
* Suitable for academic/demo use and rapid prototyping

---

## 👑 Credits - Anshika Jain | Taniska Routray

