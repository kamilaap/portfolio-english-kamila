# PORTFOLIO KAMILA — Full-stack Portfolio + Admin CMS

Stack: React + Vite + Tailwind CSS, Express (ES Modules), MySQL, JWT, Multer.

## Requirements
- Node.js 20+
- MySQL (Laragon/phpMyAdmin works)

## 1. Database
Create a database named `my_learning_journey` in phpMyAdmin, then import `database/schema.sql`.

## 2. Backend
```bash
cd backend
cp .env.example .env
npm install
npm run seed:admin
npm run dev
```
Edit `.env` with your MySQL credentials before starting. Default admin:
- Email: `kp.herlambang@gmail.com`
- Password: `Admin123!`
Change these immediately after first login (or change ADMIN_EMAIL / ADMIN_PASSWORD before running seed).

Backend: http://localhost:5000
Health: http://localhost:5000/api/health

## 3. Frontend
Open a second terminal:
```bash
cd frontend
npm install
npm run dev
```
Open http://localhost:5173

## URLs
- Public portfolio: `/`
- Admin login: `/admin/login`
- Admin dashboard: `/admin`

## Features
- Public pages read content from the API/MySQL.
- Admin login uses JWT authentication.
- Admin can create, edit, and delete materials, assignments, group work, post tests, reflections, and gallery entries.
- Admin can edit profile and upload profile photo.
- Uploaded images are stored in `backend/uploads`.
- Admin API endpoints are protected by JWT middleware.

This is a local development starter. For deployment, use HTTPS, a strong unique JWT_SECRET, restrict CORS, and configure persistent file storage.

## Multiple file attachments
Materials, Assignments, Group Work, and Post Tests support up to **10 files per entry**, with a maximum of **10 MB per file**. Supported formats: PDF, DOC, DOCX, JPG, JPEG, PNG, WEBP, and GIF.

- Admin can upload multiple attachments when creating or editing an entry, and remove existing attachments individually.
- Public visitors can preview PDF and image files in a new browser tab and download every supported file.
- Files are stored in `backend/uploads`; metadata is stored in the `content_files` MySQL table.

### Existing database upgrade
If you already imported the previous `schema.sql`, open phpMyAdmin, select the `my_learning_journey` database, and import `database/migrations/001_create_content_files.sql` once. If you are creating the database from scratch, the updated `database/schema.sql` already creates this table; do not need to run the migration separately.

Restart the backend after updating the project:
```bash
cd backend
npm run dev
```
