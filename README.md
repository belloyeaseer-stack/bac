# Capitaiora Backend (v7 — Pure Persistent JSON, Zero Database, Full Admin Control)

- **Zero MongoDB:** Auto-saves every user, profile photo, dual card, balance, transaction, admin decision message, login log, and audit log atomically to `./data.json`.
- **6-Month Session:** Auto-logout after 180 days (`JWT_EXPIRES=180d`).
- **Deploy on Pxxl Space (`pxxlspace.cv`):** Upload `capitaiora-backend/` → `npm install` → `npm start`. Health check: `/health`.
