# ServeOS - Restaurant Management System (Konoha Cafe)

This workspace contains the complete ServeOS restaurant management platform, tailored for Konoha Cafe. The system is split into three core applications: a front-end POS/Admin dashboard, a customer-facing table ordering system, and a centralized Express/MongoDB backend.

## Project Structure

### 1. 🖥️ Client (`/client`) - POS & Admin Dashboard
A React + Vite application that serves as the main Point of Sale (POS) and administrative dashboard for restaurant staff and management.

**Tech Stack & Key Libraries:**
- **Framework:** React 18, Vite
- **Routing:** React Router DOM
- **UI & Styling:** Tailwind CSS, Radix UI Primitives, Lucide React
- **Real-time:** Socket.io-client (syncing orders instantly)
- **Data Visualization:** Recharts
- **Payments:** Razorpay integration

**Running the app:**
```bash
cd client
npm install
npm run dev     # Starts the Vite development server
```

### 2. 📱 Table Ordering App (`/serveOS_table`) - Customer Menu
A modern Next.js application designed to run on tablets at customer tables, allowing them to browse the menu and place orders directly.

**Tech Stack & Key Libraries:**
- **Framework:** Next.js 16, React 19
- **Styling:** Tailwind CSS 4
- **Animations:** Framer Motion
- **Real-time:** Socket.io-client

**Running the app:**
```bash
cd serveOS_table
npm install
npm run dev     # Starts the Next.js development server
```

### 3. ⚙️ Server (`/server`) - Backend API & Sockets
A Node.js and Express backend that acts as the central hub for the entire system, managing data persistence, real-time communications, and business logic.

**Tech Stack & Key Libraries:**
- **Framework:** Node.js, Express
- **Database:** MongoDB (via Mongoose)
- **Real-time:** Socket.io (for live order updates between tables and POS)
- **Authentication:** JWT (JSON Web Tokens), bcryptjs
- **File Uploads:** Multer (for inventory and menu image handling)
- **Payments:** Razorpay SDK

**Running the app:**
```bash
cd server
npm install
npm run dev     # Starts the server using nodemon
npm run seed    # Seeds the database with initial required data
```

---

## Getting Started

To run the full stack locally, you will need three separate terminal instances (or configure a workspace task runner like `concurrently`):

1. **Start the Database & Server:** Ensure MongoDB is running (locally or via Atlas), configure the `.env` variables in `/server`, and run `npm run dev` in the `server` folder.
2. **Start the POS Client:** Navigate to the `client` folder and run `npm run dev`.
3. **Start the Table App:** Navigate to the `serveOS_table` folder and run `npm run dev`.