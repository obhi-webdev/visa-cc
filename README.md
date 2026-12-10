# Internal Visa Request Tracker — React, Express and MongoDB

Internal manual records only. Not an official visa portal or evidence of approval.

## Local setup
Node.js 20.19+ or 22+; local MongoDB running on 127.0.0.1:27017.

```sh
npm install
npm run dev
```
Frontend http://127.0.0.1:5173, API http://127.0.0.1:4000/api/health. Dedicated database `visa_tracker_react_local`, collection `tracker`. No existing database is reset or imported. Server binds to loopback only. Optional `MONGODB_URI` overrides the connection address; database name remains fixed. Use only a dedicated local Mongo instance. For isolated file-mode development: `TRACKER_DATA_FILE="$PWD/server/data/tracker.json" npm run dev`.

`npm test` runs the Express API integration test with temporary JSON storage plus storage and validation unit tests. `npm run build` builds the React client; `npm start` serves the build after stopping dev. No MongoDB integration test is bundled. Logo is a placeholder; replace both `/logo.svg` references in `client/src/main.jsx` with `/logo.png` and place your own logo in `client/public/logo.png`. Other navigation tabs are visual placeholders. Browser localStorage data is not migrated automatically. No authentication or encryption at rest; don't expose publicly or enter sensitive applicant data before implementing access controls. Max 2000 candidate records per local workspace. Concurrent save conflicts require a reload. The original HTML project is not modified.
