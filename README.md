# PulseForge Fitness Tracker

PulseForge is a full Angular 17 fitness tracker application with a modern UI and a mock REST backend (`json-server`).

## What it includes

- Dashboard with weekly metrics, streaks, recommendations, and charted training volume
- Workout Library with search, category/difficulty filters, and duration controls
- Workout Detail view with exercise breakdown and action links
- Session Tracker with log form, calories trend chart, category split chart, and delete support
- Profile management with health targets (BMI, target weight, weekly sessions, daily calories)

## Tech stack

- Angular 17
- Angular Material
- Chart.js + ng2-charts
- json-server (mock backend)

## Run locally

1. Install dependencies

```bash
npm install
```

2. Start mock API on port 3000

```bash
npx json-server --watch mock-api/db.json --port 3000
```

3. Start Angular app

```bash
npm start
```

4. Open

`http://localhost:4200`

## API resources

- `http://localhost:3000/users`
- `http://localhost:3000/workouts`
- `http://localhost:3000/progress`
