# LakshyaCo EdTech Modules — Integration Guide

This document covers the new modules added on top of the existing LakshyaCo
platform: Courses, Recorded Lessons, Live Classes, Razorpay course payments,
Purchases, and the matching Admin Console.

The existing theme, gradients, animations and dashboard layout have NOT been
touched — every new page reuses `AnimatedBackground`, `GlassCard`,
`GradientButton`, `AnimatedCounter`, and the same Tailwind tokens (`text-gradient`,
`bg-gradient-blue-purple`, `shadow-neon-blue`, `ink-*`, `neon-*`).

---

## 1. Folder Structure (new files only)

```
backend/
  src/
    models/
      Course.js              ← Course schema
      Lesson.js              ← Recorded lesson schema
      LiveClass.js           ← Live class schema
      Purchase.js            ← User-course enrollment
      Payment.js             ← Razorpay transaction
    middlewares/
      purchase.middleware.js ← verifyPurchase + optionalAuth
    controllers/
      course.controller.js
      lesson.controller.js
      liveClass.controller.js
      coursePayment.controller.js
    routes/
      course.routes.js
      lesson.routes.js
      liveClass.routes.js
  server.js                  ← +3 new app.use() lines

frontend/
  src/
    store/
      index.js               ← +4 reducers
      slices/
        courseSlice.js
        lessonSlice.js
        liveClassSlice.js
        purchaseSlice.js
    pages/
      Courses.jsx                 (public listing)
      CourseDetail.jsx            (public, curriculum + buy)
      CoursePurchase.jsx          (Razorpay checkout)
      CoursePaymentResult.jsx     (success / failure)
      CoursePlayer.jsx            (recorded video player + progress)
      MyCourses.jsx               (student dashboard)
      LiveClasses.jsx             (public live classes + join)
      AdminCourses.jsx
      AdminLessons.jsx
      AdminLiveClasses.jsx
      AdminPayments.jsx
      AdminPurchases.jsx
      Home.jsx                    (extended with 5 new sections)
    routes/
      AppRoutes.jsx               (new routes added)
    layouts/
      DashboardLayout.jsx         (sidebar updated)
```

---

## 2. Environment variables

No new variables are required — course payments reuse the existing Razorpay
config from your `.env.development` / `.env.production`:

```
RAZORPAY_KEY_ID=rzp_test_xxx
RAZORPAY_KEY_SECRET=xxx
USE_RAZORPAY_MOCK=true     # set false in production
```

If `USE_RAZORPAY_MOCK=true` (or the key contains "mock"), course checkout
falls back to a sandbox modal — the same pattern your subscription flow uses,
so the dev experience is identical.

---

## 3. API surface

### Courses
```
GET    /api/courses                       List / filter / search
GET    /api/courses/categories            Distinct categories
GET    /api/courses/featured              Featured (homepage)
GET    /api/courses/stats                 Aggregate stats
GET    /api/courses/my-courses            (auth) Purchased courses
GET    /api/courses/:slug                 Public detail + lessons (videoUrl masked if not bought)
POST   /api/courses                       (admin) Create
PUT    /api/courses/:id                   (admin) Update
DELETE /api/courses/:id                   (admin) Delete + cascade lessons
PATCH  /api/courses/:id/toggle            (admin) Publish ↔ Draft
GET    /api/courses/admin/list            (admin) Full list
GET    /api/courses/admin/:id             (admin) For editor
```

### Lessons
```
GET    /api/lessons/course/:courseId      Public list (preview-only for guests)
GET    /api/lessons/:lessonId             (auth) Full lesson (purchase enforced)
POST   /api/lessons/:lessonId/complete    (auth+purchase) Mark complete
POST   /api/lessons/course/:courseId      (admin) Create
PUT    /api/lessons/:lessonId             (admin) Update
DELETE /api/lessons/:lessonId             (admin) Delete
POST   /api/lessons/course/:courseId/reorder  (admin) Bulk reorder
```

### Live Classes
```
GET    /api/live-classes                  Public list (?filter=upcoming|live|past)
GET    /api/live-classes/upcoming         Public, next 6 for homepage
GET    /api/live-classes/:id              Public detail (meetingLink masked if not authorised)
POST   /api/live-classes/:id/join         (auth+purchase) Returns meetingLink
GET    /api/live-classes/admin/list       (admin) Full list
POST   /api/live-classes                  (admin) Create
PUT    /api/live-classes/:id              (admin) Update
DELETE /api/live-classes/:id              (admin) Delete
```

### Payments & Purchases
```
POST   /api/courses/:courseId/checkout    (auth) Create Razorpay order
POST   /api/courses/payment/verify        (auth) Verify signature → Activate purchase
GET    /api/courses/admin/payments        (admin) All Razorpay payments
GET    /api/courses/admin/purchases       (admin) All purchases
POST   /api/courses/admin/grant           (admin) Grant a purchase manually
PUT    /api/courses/admin/purchases/:id   (admin) Change purchase status
```

---

## 4. Access control rules

Implemented across `auth.middleware.js`, `role.middleware.js`, and the new
`purchase.middleware.js`.

| Role               | Can                                                                                |
|--------------------|------------------------------------------------------------------------------------|
| **Guest**          | Read blogs, browse courses, view course detail, watch lessons marked `isPreview`   |
| **Logged user**    | Everything above + purchase courses + enroll free courses                          |
| **Purchased user** | Full recorded lessons + join paid live classes linked to the course                |
| **Admin**          | Bypasses all purchase checks + full CRUD on every entity                           |

- `verifyPurchase` checks: course exists → free? → admin? → active purchase? → expired?
- `optionalAuth` allows public endpoints to upgrade their response (e.g. unmask
  `videoUrl` for lessons when the requester is a buyer) without erroring for guests.

---

## 5. Frontend routes

| Path                          | Layout      | Access            |
|-------------------------------|-------------|-------------------|
| `/courses`                    | Public      | Anyone            |
| `/courses/:slug`              | Public      | Anyone            |
| `/courses/:slug/purchase`     | Standalone  | Logged in         |
| `/courses/:slug/success`      | Standalone  | Logged in         |
| `/courses/:slug/failure`      | Standalone  | Logged in         |
| `/learn/:slug`                | Standalone  | Logged in (purchase enforced) |
| `/live-classes`               | Public      | Anyone            |
| `/my-courses`                 | Dashboard   | Logged in         |
| `/admin/courses`              | Dashboard   | Admin             |
| `/admin/courses/:id/lessons`  | Dashboard   | Admin             |
| `/admin/live-classes`         | Dashboard   | Admin             |
| `/admin/payments`             | Dashboard   | Admin             |
| `/admin/purchases`            | Dashboard   | Admin             |

---

## 6. Homepage additions

`Home.jsx` keeps the original hero, brain orb, stats band, features grid,
testimonials, and CTA. Five new sections were added between/around them
(none of the existing markup was replaced):

1. **Featured Courses** — pulls from `/courses/featured`, 3-up card grid.
2. **Upcoming Live Classes** — pulls from `/live-classes/upcoming`, 3-up card grid with "Upcoming" badge.
3. **Latest Blogs** — reuses the existing `blogSlice.fetchBlogs`, 3-up grid.
4. **Student Testimonials** — kept from the original (already on the page).
5. **Course Statistics** — pulls from `/courses/stats` and animates four `StatTile` counters.

All sections share `GlassCard`, `text-gradient`, `bg-gradient-blue-purple`,
`shadow-neon-blue`, and the `fadeUp` framer-motion variant used throughout.

---

## 7. Razorpay checkout flow

```
Student clicks "Buy"
   ↓
POST /api/courses/:courseId/checkout
   ├─ Free course?     → Auto-create Purchase, return { free: true }
   └─ Paid?            → Create Payment row + Razorpay order
                        return { orderId, amount, currency, keyId }
   ↓
Frontend (CoursePurchase.jsx)
   ├─ orderId contains 'mock'  → Show sandbox modal
   └─ Live keys                → Open Razorpay popup (checkout.razorpay.com/v1/checkout.js)
   ↓
On payment success
   ↓
POST /api/courses/payment/verify  { razorpay_order_id, payment_id, signature, courseId }
   ↓
HMAC-SHA256 signature check (or auto-pass in mock mode)
   ↓
Payment.status = 'captured'
Purchase upserted with status='active'
Course.enrolledCount++
   ↓
Redirect → /courses/:slug/success → /learn/:slug
```

---

## 8. Step-by-step rollout

1. **Pull / merge** these files into your branch. No existing file was deleted; only
   `server.js`, `frontend/src/store/index.js`, `frontend/src/routes/AppRoutes.jsx`,
   `frontend/src/layouts/DashboardLayout.jsx`, and `frontend/src/pages/Home.jsx`
   were modified — diffs are additive.
2. **Install** — no new dependencies are required. `razorpay`, `mongoose`,
   `bcryptjs`, `jsonwebtoken`, `framer-motion`, `lucide-react`, `@reduxjs/toolkit`
   are all already in `package.json`.
3. **Backend:**
   ```bash
   cd backend
   npm run dev
   ```
   Health check → `GET http://localhost:5000/health`
4. **Frontend:**
   ```bash
   cd frontend
   npm run dev
   ```
5. **Create your first course** — log in as admin → `/admin/courses` → "New course".
   - Set `status = published` and tick `isFeatured` to surface it on the homepage.
6. **Add lessons** — on the courses table click the list icon (`/admin/courses/:id/lessons`).
   Mark the first 1-2 lessons as `isPreview` so guests can watch them.
7. **Schedule a live class** — `/admin/live-classes` → "Schedule class".
   Link it to the course you just made; `meetingLink` is what students get on Join.
8. **Test student flow:**
   - Open `/courses/<your-slug>` in an incognito window → guest preview works.
   - Log in as a different user → click Buy → sandbox modal → "Complete" → lands in `/learn/<slug>` with full access.
   - Inside the player: lessons auto-mark complete on `ended`, sidebar progress bar updates.
9. **Verify admin tables:**
   - `/admin/payments` → new captured row appears with revenue summary.
   - `/admin/purchases` → progress bar tracks lesson completion.

---

## 9. Security checklist

- JWT middleware (`protect`) reused for every authenticated endpoint.
- Admin endpoints wrapped in `authorize('admin')`.
- `verifyPurchase` enforces course access at API level — `videoUrl` is never
  emitted to non-owners for non-preview lessons.
- Razorpay signature is HMAC-SHA256 verified server-side (`crypto.createHmac`).
- `Purchase` has a unique compound index `{ user, course }` to prevent double-billing
  via concurrent checkout attempts.
- `optionalAuth` swallows token errors so public endpoints never leak auth failures.

---

## 10. Production notes

- Set `USE_RAZORPAY_MOCK=false` and provide live `RAZORPAY_KEY_ID` /
  `RAZORPAY_KEY_SECRET` in `.env.production`.
- The existing `cors` allow-list in `server.js` covers the new routes automatically.
- `rateLimiter` (`apiLimiter`) is applied at `/api/*`, so course endpoints are
  protected against brute-force.
- The `Course.publishedAt` field is set the first time a course is moved to
  `status: 'published'` — useful for "Newest" sorting and SEO sitemaps.
