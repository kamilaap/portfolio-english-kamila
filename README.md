# PORTFOLIO KAMILA — Full-stack Portfolio + Admin CMS

Stack: React + Vite + Tailwind CSS, Express (ES Modules), PostgreSQL, JWT, Multer.

## Requirements
- Node.js 20+
- PostgreSQL 18+
- pgAdmin 4

## 1. Database

Buat database bernama `my_learning_journey` di PostgreSQL melalui pgAdmin.

Kemudian jalankan file SQL schema PostgreSQL untuk membuat tabel yang dibutuhkan.

Database menggunakan PostgreSQL dengan konfigurasi koneksi melalui file `.env`.

## 2. Backend

Masuk ke folder backend:

```bash
cd backend
npm install
npm run seed:admin
npm run dev
```

Pastikan konfigurasi database pada file `.env` sudah sesuai dengan PostgreSQL lokal.

Contoh konfigurasi:

```env
PORT=5000

DB_HOST=localhost
DB_PORT=5432
DB_USER=postgres
DB_PASSWORD=YOUR_POSTGRES_PASSWORD
DB_NAME=my_learning_journey

JWT_SECRET=YOUR_SECRET_KEY

ADMIN_NAME=Portfolio Admin
ADMIN_EMAIL=kp.herlambang@gmail.com
ADMIN_PASSWORD=Admin123!

FRONTEND_URL=http://localhost:5173
```

**Default admin account:**
- Email: `kp.herlambang@gmail.com`
- Password: `Admin123!`

Ubah password dan JWT secret menjadi nilai yang lebih aman sebelum deployment.

Backend: http://localhost:5000

Health Check: http://localhost:5000/api/health

## 3. Frontend

Buka terminal baru:

```bash
cd frontend
npm install
npm run dev
```

Buka browser:

http://localhost:5173

## URLs

- Public portfolio: `/`
- Admin login: `/admin/login`
- Admin dashboard: `/admin`

## Features

- Public portfolio menampilkan konten dari API.
- Admin login menggunakan JWT authentication.
- Admin dapat menambah, mengedit, dan menghapus:
  - Materials
  - Assignments
  - Group Work
  - Post Tests
  - Reflections
  - Gallery
- Admin dapat mengedit profil.
- Admin dapat mengunggah foto profil.
- File upload disimpan di `backend/uploads`.
- Admin API endpoints dilindungi JWT middleware.
- Database menggunakan PostgreSQL.

## Multiple File Attachments

Materials, Assignments, Group Work, dan Post Tests mendukung maksimal **10 file attachment per konten**.

Ketentuan file:
- Maksimal 10 file per konten.
- Maksimal 10 MB per file.
- Format yang didukung: PDF, DOC, DOCX, JPG, JPEG, PNG, WEBP, dan GIF.

Fitur attachment:
- Admin dapat mengunggah beberapa file saat membuat atau mengedit konten.
- Admin dapat menghapus attachment yang sudah diunggah secara individual.
- Pengunjung dapat melihat preview PDF dan gambar melalui tab browser baru.
- Pengunjung dapat mengunduh attachment yang tersedia.

File disimpan di:

```text
backend/uploads
```

Metadata file disimpan pada tabel:

```text
content_files
```

## Database Tables

Database `my_learning_journey` menggunakan tabel:

- admins
- profiles
- materials
- assignments
- group_work
- post_tests
- reflections
- gallery
- content_files

## Development

Menjalankan backend:

```bash
cd backend
npm run dev
```

Menjalankan frontend:

```bash
cd frontend
npm run dev
```

## Deployment

Proyek ini masih digunakan dalam local development.

Untuk deployment:
- Gunakan HTTPS.
- Gunakan JWT secret yang kuat dan unik.
- Batasi konfigurasi CORS.
- Gunakan database PostgreSQL production.
- Pastikan file upload menggunakan persistent storage.
- Jangan mengunggah file `.env` ke repository publik.
