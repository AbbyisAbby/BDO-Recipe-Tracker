# BDO Recipe Tracker

A web application for organizing crafting recipes, tracking owned materials, and planning multi-step crafting projects in **Black Desert Online (BDO)**.

**[Live Demo](https://abbyisabby.github.io/JS2-Final-2026/)** · **[Source Code](https://github.com/AbbyisAbby/JS2-Final-2026)**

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

1. Clone the repository.

   ```bash
   git clone https://github.com/AbbyisAbby/JS2-Final-2026.git
   cd JS2-Final-2026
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

## Data Sources and Acknowledgements

- [Arsha API](https://github.com/guy0090/api.arsha.io)
  — Item database and item metadata.

- [BDO Data Extractor](https://github.com/iDevelopThings/bdo-data-extractor)
  — Game data extraction and crafting recipe definitions.

- [BDOLytics](https://bdolytics.com/en/cooking)
  — Crafting yield data and material substitution groups.

- [BDO Codex](https://bdocodex.com/us/)
  — Additional recipe and ingredient verification.

Black Desert Online and its associated game content belong to Pearl Abyss. This project is an unofficial, independent fan-made tool.