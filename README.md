# MailMind AI - AI-Powered Email Management System

MailMind AI is a full-stack, AI-powered email management application designed to help you stay in the loop without the overwhelm of a traditional inbox. By integrating directly with the Gmail API, MailMind AI fetches your emails, generates concise AI summaries, and provides a sleek, modern dashboard to manage your digital communications.

## Features

- **Google OAuth Integration**: Securely log into the application and authorize specific Gmail accounts for monitoring.
- **Multi-Account Management**: Connect and monitor multiple Gmail accounts from a single unified dashboard.
- **Live Email Fetching**: Syncs directly with the Gmail API to pull your latest emails.
- **AI Summarization**: Generates quick insights and key takeaways from important emails.
- **Interactive Dashboard**: View real-time statistics including unread counts, important emails, and recent activity.
- **Notification System**: Get alerted about new summaries and account events.
- **Customizable Settings**: Control dark mode, summary lengths, and notification preferences.

## Technology Stack

### Frontend
- **React 18** (Vite)
- **React Router** for client-side navigation
- **Tailwind CSS** for modern, responsive styling
- **TypeScript**

### Backend
- **Node.js & Express.js**
- **Prisma ORM** with SQLite (dev.db) for easy local setup
- **Googleapis & Google-Auth-Library** for OAuth and Gmail data fetching
- **TypeScript**

## Setup & Installation

### Prerequisites
- Node.js (v18+)
- A Google Cloud Console Project with OAuth credentials (Client ID and Client Secret). 

### 1. Configure the Backend
Navigate to the backend directory and install dependencies:
```bash
cd backend
npm install
```

Ensure your `.env` file is set up in the `backend` folder:
```env
PORT=5000
DATABASE_URL="file:./dev.db"
JWT_SECRET="your-super-secret-key"
FRONTEND_URL="http://localhost:5173"
PUBLIC_APP_URL="http://localhost:5173"
GOOGLE_CLIENT_ID="your_google_client_id.apps.googleusercontent.com"
GOOGLE_CLIENT_SECRET="your_google_client_secret"
```

Initialize the database:
```bash
npx prisma generate
npx prisma db push
```

Start the backend server:
```bash
npm run dev
```
*(The backend runs on `http://localhost:5000`)*

### 2. Configure the Frontend
Open a new terminal, navigate to the frontend directory, and install dependencies:
```bash
cd frontend
npm install
```

Start the frontend development server:
```bash
npm run dev
```
*(The frontend runs on `http://localhost:5173`)*

## Important Google Cloud Console Configuration
For the OAuth flow to work properly, you must configure **Authorized Redirect URIs** in your Google Cloud Console for your Client ID:

1. `http://localhost:5000/api/auth/google/callback` (For logging into the app)
2. `http://localhost:5000/api/accounts/google/callback` (For connecting Gmail accounts)

If you see an "Access blocked: redirect_uri_mismatch" error, ensure both of these exact URLs are added to your Google Cloud Console.

## Usage
1. Open `http://localhost:5173` in your browser.
2. Click **"Continue with Google"** to log in to the app.
3. Navigate to **Accounts** in the sidebar and connect a Gmail account.
4. Navigate to **Inbox** and click **"Sync Now"** to fetch recent emails.
5. Hover over any email and click **"Summarize"**.
6. View the generated AI summaries in the **Summaries** tab!
