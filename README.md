# CINEFLIX — Netflix-inspired movie website

A starter streaming website with a responsive movie catalogue, search/filter, video player, and password-protected admin dashboard for uploading and deleting movies.

## Requirements
- Node.js 18 or newer
- Storage space for uploaded video files

## Run locally
1. Extract the ZIP.
2. Open a terminal in this folder.
3. Run `npm install`.
4. Copy `.env.example` to `.env`.
5. Change `ADMIN_PASSWORD` and `SESSION_SECRET` in `.env`.
6. Run `npm start`.
7. Open `http://localhost:3000`.

## Admin
Click **Admin** in the top navigation and sign in with the password from `.env`. Upload a title, video (MP4/WebM/OGG), and optional poster image. The dashboard can also delete uploaded titles.

## Important before publishing online
- This is a starter project, not a managed production streaming service.
- Use a proper hosting provider with persistent disk or object storage. Many free hosts erase local uploaded files or impose upload limits.
- Set strong secrets, use HTTPS, configure secure session storage, add rate limiting/CSRF protection, and back up the database and uploads before public launch.
- Large video streaming is bandwidth- and storage-intensive; use a video CDN/object storage for real public traffic.
- Upload only films you own or have permission to distribute. “Free to watch” does not mean copyrighted films can be uploaded without permission.
- The initial admin login is controlled by the `ADMIN_PASSWORD` environment variable. Do not publish the `.env` file or commit it to a public repository.
