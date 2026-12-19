# BDO Recipe Tracker

A web application for organizing crafting recipes, tracking owned materials, and planning multi-step crafting projects in **Black Desert Online (BDO)**.

**[Live Demo](https://abbyisabby.github.io/BDO-Recipe-Tracker/)** · **[Source Code](https://github.com/AbbyisAbby/BDO-Recipe-Tracker)**

## Key Features

- **Searchable item catalog:** Search and filter items, view item descriptions, and inspect available recipes and ingredients.
- **Personal inventory:** Sign in to record and update owned item quantities.
- **Visual crafting planner:** Create tasks, select recipes, expand ingredient dependencies into a connected graph, adjust crafting quantities, and review a material summary.
- **Account-based persistence:** Save personal inventory and crafting tasks with Supabase. 

## Tech Stack

- **Frontend:** Vue 3, JavaScript, HTML, SCSS
- **UI Framework:** Bootstrap 5
- **Backend & Authentication:** Supabase
- **Build Tool:** Vite
- **Deployment:** GitHub Pages

## Local Development

### Prerequisites

- Node.js and npm
- A Supabase project

### Installation

1. Download source code zip from github repo or clone the repository in your terminal.

   ```bash
   git clone https://github.com/AbbyisAbby/BDO-Recipe-Tracker.git
   cd BDO-Recipe-Tracker
   ```

2. Install dependencies.

   ```bash
   npm install
   ```

3. Create a `.env.local` file in the project root with your
   Supabase credentials.

   ```env
   VITE_SUPABASE_URL=your_supabase_project_url
   VITE_SUPABASE_PUBLISHABLE_KEY=your_supabase_publishable_key
   ```

4. Start the development server.

   ```bash
   npm run dev
   ```

### Custom Catalog & Permissions (Optional)
The application can be adapted to other games or crafting systems by populating your own database with custom items and recipes. The current implementation uses Supabase, but other database providers can be supported by adapting the data access and authentication layers.

Catalog management permissions are controlled through Supabase Auth using custom flags stored in the user's `app_metadata`.

By default, newly registered users have read-only access to the shared item catalog and can manage their personal inventory and crafting tasks.

| Permission Flag | Access Level |
| --- | --- |
| `catalog_admin` | Create and manage all catalog items and tags. |
| `catalog_editor` | Create catalog items and manage their own entries. |
| Neither | Read-only access to the shared catalog. |

Permission checks in the frontend are defined in `src/App.vue`.
Ensure that corresponding Supabase Row Level Security (RLS) policies and database functions enforce the same access rules.

## Data Sources and Acknowledgements

- [Arsha API](https://github.com/guy0090/api.arsha.io)
  — Item database and item metadata.

- [BDO Data Extractor](https://github.com/iDevelopThings/bdo-data-extractor)
  — Game data extraction and crafting recipe definitions.

- [BDOLytics](https://bdolytics.com/en/cooking)
  — Crafting yield data and material substitution groups verification.

- [BDO Codex](https://bdocodex.com/us/)
  — Additional recipe and ingredient verification.

Black Desert Online and its associated game content belong to Pearl Abyss. This project is an unofficial, independent fan-made tool.
