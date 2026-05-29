# Sanity CMS Integration for Viewly

I have integrated Sanity CMS into your Viewly project. Here's how to finish the setup:

## 1. Get your Sanity Project ID
Go to [sanity.io/manage](https://sanity.io/manage), create a new project (or use an existing one), and get your **Project ID**.

## 2. Update Environment Variables
Add the following to your `.env.local` file:
```env
VITE_SANITY_PROJECT_ID="your_project_id_here"
VITE_SANITY_DATASET="production"
```

## 3. Configure CLI
Update `sanity.cli.js` and `sanity.config.js` with your Project ID if you don't want to use environment variables for those files.

## 4. Access the Studio
The Sanity Studio is now embedded directly in your app!
- **Path**: `/studio`
- **Link**: [http://localhost:5173/studio](http://localhost:5173/studio)

## 5. Schema
The schema is located in `src/sanity/schema/`. I've added a sample `movie` schema to get you started.

## 6. Fetching Content
You can fetch content using the client in `src/lib/sanity.js`. I've already added a "Featured Specials" row to the Home page that fetches movies from Sanity.

```javascript
import { client } from './lib/sanity'
const data = await client.fetch('*[_type == "movie"]')
```

## 7. Commands
- `npm install`: (Already run) Installs all dependencies.
- `npx sanity login`: Log in to your Sanity account.
- `npx sanity deploy`: Deploy your studio to Sanity's hosting.
