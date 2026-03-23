# 🍱 CampusBites — Campus Food & Mess Aggregator

> A dual-sided marketplace for campus food — built with **HTML, CSS, Vanilla JS, and Supabase**.

---

## 📂 Project Structure

```
start-up1/
├── index.html          ← Landing + Login/Register page
├── dashboard.html      ← Student dashboard
├── admin.html          ← Admin panel
├── vendor.html         ← Vendor/Mess dashboard
├── css/
│   └── style.css       ← Global design system (glassmorphism dark theme)
├── js/
│   ├── supabase-config.js  ← Supabase client + auth helpers
│   ├── auth.js             ← Login & register logic
│   ├── app.js              ← Student dashboard logic
│   ├── admin.js            ← Admin panel logic
│   └── vendor.js           ← Vendor dashboard logic
└── supabase_schema.sql ← Supabase database schema
```

---

## 🚀 Setup Guide

### 1. Create a Supabase Project
1. Go to [supabase.com](https://supabase.com) and create a free account
2. Create a new project — note your **Project URL** and **Anon Key**

### 2. Configure Supabase Credentials
Open `js/supabase-config.js` and replace:
```js
const SUPABASE_URL = 'https://YOUR_PROJECT_ID.supabase.co';
const SUPABASE_ANON_KEY = 'YOUR_ANON_KEY_HERE';
```

### 3. Run the SQL Schema
1. In your Supabase dashboard, go to **SQL Editor**
2. Paste the entire contents of `supabase_schema.sql`
3. Click **Run** — this creates all tables, triggers, and RLS policies

### 4. Enable Email Auth
In Supabase → **Authentication → Providers**, ensure **Email** is enabled.
For development, turn off **Email Confirmation** so you can log in immediately.

### 5. Open the App
Just open `index.html` in your browser — no build step needed!

---

## 👥 Role-Based Access

| Role      | After Login Redirect | Access |
|-----------|---------------------|--------|
| `student` | `dashboard.html`    | Browse, cart, orders, mess plan, group cart |
| `vendor`  | `vendor.html`       | Live orders, menu, forecast, zones, earnings |
| `admin`   | `admin.html`        | All users, vendors, orders, revenue, broadcasts |

To create an **admin** account — register with role "Admin" selected, or manually update the `profiles` table in Supabase.

---

## ✨ Key Features

### For Students
- 🔍 **Smart Filters** — Veg/Non-Veg/High-Protein/Gluten-Free/Vegan/Jain
- 👥 **Group Cart** — Split delivery fees with dorm mates
- 📋 **Mess Plan Tracker** — Digital punch card with daily menu
- 📍 **Drop Zones** — Pick selected campus pickup points
- 📚 **Exam Kits** — Late-night snack bundles (available until 3 AM)
- 💳 **Wallet & Pro Pass** — Pre-paid meal credits, zero-fee subscription
- ♻️ **Eco Points** — Rewards for sustainable choices

### For Vendors
- 📦 **Live Order Board** — Accept / mark ready in real-time
- 🍽️ **Menu CRUD** — Add/edit/toggle items with dietary tags
- 📈 **24h Forecast** — Pre-order demand to reduce food waste
- 📍 **Zone Management** — Toggle availability per campus drop zone
- 💰 **Earnings Dashboard** — Revenue, commission, top items

### For Admins
- 📊 **Platform Analytics** — Orders, users, revenue, vendor stats
- 👤 **User Management** — Search, filter, suspend users
- 🍽️ **Vendor Approval** — Approve pending vendors, set commission rates
- 📦 **Order Control** — Update order status across platform
- 💰 **Revenue Models** — Track Mess Commission, Pro Pass, Featured Placement
- 📢 **Broadcast Notifications** — Alert all students or specific groups

---

## 💰 Revenue Models

| Model | Description |
|-------|-------------|
| Mess Commission | % cut from every meal sold |
| Pro Pass | ₹199/month for zero delivery fees |
| Featured Placement | Vendors pay to appear at top |
| Pre-Paid Credits | Buy ₹500 for ₹450 (locked-in loyalty) |

---

## 🛠 Tech Stack

- **Frontend**: HTML5, CSS3 (Custom design system), Vanilla JavaScript
- **Backend**: [Supabase](https://supabase.com) (PostgreSQL + Auth + RLS)
- **Fonts**: Google Fonts — Outfit
- **CDN**: Supabase JS v2 via jsDelivr
