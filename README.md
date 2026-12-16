<<<<<<< HEAD
# Sumina Chai / Glamour Touch Beauty Studio

A Node.js + MySQL beauty-shop and studio booking website with an admin dashboard.

## Requirements
- Node.js 18 or newer
- MySQL/MariaDB (e.g. the one bundled with XAMPP)
- Internet access for Google Fonts and Unsplash placeholder photography

## Run locally
1. Start **MySQL** (Apache/PHP are no longer needed).
2. Import `database.sql` once (phpMyAdmin, or `mysql -uroot < database.sql`). The SQL does not drop existing tables, but re-importing the sample data can add duplicate sample services/products.
3. In this folder run `npm install` once, then `npm start` (or `npm run dev` for auto-reload).
4. Open `http://localhost:3000/`.
5. Admin panel: `http://localhost:3000/admin` (redirects to the login page, or straight to the dashboard if already signed in). The admin link is intentionally not shown on the public site.

Database credentials, port and the session secret live in `config.js` and can be overridden with environment variables (`DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASS`, `DB_NAME`, `PORT`, `SESSION_SECRET`). The frontend calls `/api.php?action=...`; `server.js` answers that path (and `/api`) directly, so no PHP is involved.

## First admin login
- Username: `admin`
- Password: `ChangeMe123!`

The first successful login request creates this default account only if the `admins` table is empty. **Log in and change this password immediately** from Dashboard → Site Settings → Change Password before putting the site online.

## Features
- Responsive storefront and mobile navigation
- Product category filters, search, sorting, stock/discount badges, and WhatsApp ordering
- Services listing and appointment booking
- Contact messages and customer reviews (admin approval)
- Gallery image uploads and lightbox
- Admin dashboard with booking stats, product/service/gallery management, booking status updates, message inbox, reviews, site settings and CSV export
- Scroll reveal, count-up statistics, animated hero, hover transitions and reduced-motion support
- Category-specific placeholder photography when a product has no uploaded image

## Notes
- Update shop name, phone, WhatsApp number, email, address and hours in Site Settings.
- Uploaded photos are stored in `uploads/`; the Node process must have permission to create/write that directory.
- The photo URLs are remote Unsplash placeholders; replace them with your own licensed photos for production.
- Existing admin passwords created by the old PHP version (`$2y$` bcrypt hashes) keep working.
- Sessions are kept in memory, so a server restart logs admins out. Use a session store (e.g. `express-mysql-session`) if that matters.
=======
# Beauty-parlour-cosmetics-website
>>>>>>> 329476357ce6f607f6de9d3f6f93d2649d5f9900
