# Glow Salon Studio — Beauty Salon Management System

Colorful, fast salon management system with separate **Admin** and **Super Admin** logins.

## Live preview (static demo)
Open `index.html` — data is stored in **localStorage** (this browser only). Demo logins:
- Admin: `admin / admin123`
- Super Admin: `superadmin / super123`

## Modules
Overview (KPIs + chart), Appointments, Customers, Staff, Services, Billing, Inventory, Reports, and User Management (super admin only). Full add / edit / delete + search on every module.

## Run the Flask backend locally (optional, real database)
1. `pip install -r requirements.txt`
2. Set `DATABASE_URL` (PostgreSQL) — e.g. `export DATABASE_URL=postgresql://user:pass@localhost/salon`
3. `flask --app app run --debug`
4. API: `POST /api/login`, `GET/POST /api/<table>`, `PUT/DELETE /api/<table>/<id>` for `customers, staff, services, appointments, bills, inventory, users`.

`schema.sql` contains the PostgreSQL schema; passwords are hashed with werkzeug.