# LUMORA
Fashion and lifestyle store. Frontend: Next.js, React, TypeScript, Tailwind, Zustand. Backend: Express, MongoDB (Mongoose).

## You need
- Node.js 22 (or 20.19+)
- MongoDB: install MongoDB Community Server, or make a free MongoDB Atlas cluster and copy its connection string

## Run it (two terminals)
Terminal 1, backend:

    cd backend
    npm install
    cp .env.example .env      # Windows: copy .env.example .env
    # edit .env: MONGODB_URI (if using Atlas), JWT_SECRET, ADMIN_EMAIL, ADMIN_PASSWORD
    npm run seed              # add "-- --reset" to wipe and reseed
    npm run dev               # http://localhost:5000

Terminal 2, frontend:

    cd frontend
    npm install
    cp .env.example .env.local   # Windows: copy .env.example .env.local
    npm run dev                  # open http://localhost:3000

Coupons: `WELCOME10` (10% off), `LUMORA1500` (PKR 1,500 off over PKR 15,000).

## Environment variables
See `backend/.env.example` and `frontend/.env.example`. Never commit `.env` files.
Changing the currency needs `CURRENCY` (backend) and `NEXT_PUBLIC_CURRENCY` (frontend); prices and shipping fees are not converted.

## Test and build
- `cd backend && npm test` (needs a local MongoDB; uses a throwaway `lumora_test` database)
- `npm run build` then `npm start`, in either folder

## Deployment (outline)
MongoDB Atlas for data; backend on any Node host (set `NODE_ENV=production`, `CLIENT_URL`, `MONGODB_URI`, `JWT_SECRET`, use HTTPS);
frontend on Vercel or any Node host with `API_URL` set to the backend address before building.

## Status
Working: storefront, filters, product page, bag, wishlist, checkout (Cash on Delivery), sign up/in, order history, admin API.
Not built yet: admin screens, profile and address editing, order status management screens, product quick view.
Not tested with real services: Stripe card payment, Cloudinary upload.
Not set up: email sending (in development the password reset link prints in the backend terminal).
The design spec's shadcn/ui, Radix and Framer Motion are not used yet. Testimonials are sample text.
