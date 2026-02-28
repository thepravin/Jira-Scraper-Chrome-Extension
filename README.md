# Jira Scraper Chrome Extension

This is a Manifest V3 Chrome Extension built with React, TypeScript, Vite, and Tailwind CSS. It extracts Jira ticket details from an active tab, allows you to review and edit them in a modern popup, and sends the payload to a Google Apps Script Webhook.

## Features

- **Scrapes Jira Ticket Data**: Extracts title, ID, status, and mapped priority.
- **Manifest V3 + CRXJS**: Hot-reloading enabled for React development as an extension.
- **React UI**: A compact, Tailwind-styled popup form.
- **Webhook Integration**: Sends data using `mode: 'no-cors'` to avoid CORS issues with Apps Script.

## Setup Instructions

1. **Configure your Webhook URL**:
   Open `src/App.tsx` and replace the constant:

   ```typescript
   const WEBHOOK_URL = 'YOUR_WEBHOOK_URL_HERE';
   ```

2. **Adjust DOM Selectors**:
   Jira DOM instances differ. The content script currently has generic selectors.
   Open `src/content/index.ts` and verify or update the selectors:

   ```typescript
   const titleEl = document.querySelector('h1[data-testid="issue.views.issue-base.foundation.summary.heading"]');
   const ticketIdEl = document.querySelector('a[data-testid="issue.views.issue-base.foundation.breadcrumbs.current-issue.item"]');
   const statusEl = document.querySelector('span[data-testid="issue.field.status.common.ui.readonly.status-lozenge"]');
   const priorityEl = document.querySelector('img[src*="priority"]');
   ```

## Development

Run the following commands to install dependencies and start the development server with Hot Module Replacement (HMR):

```bash
npm install
npm run dev
```

## Adding to Chrome

1. Make sure `npm run dev` is running.
2. Open Chrome and navigate to `chrome://extensions/`.
3. Enable **Developer mode** in the top right corner.
4. Click **Load unpacked**.
5. Select the `dist` folder located in the project directory (`d:\My\Jira Chrome extension\dist`).
6. The extension is now loaded. Any changes you make to the React components or Content Scripts will hot-reload automatically (thanks to `@crxjs/vite-plugin`).

## Building for Production

When you are ready to ship or package your extension:

```bash
npm run build
```

Then load the `dist` folder via **Load unpacked** as mentioned above.
