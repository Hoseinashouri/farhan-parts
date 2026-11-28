import { onShutdown } from '@netlify/server';
import { initDB, flushDB } from '../../models/db.js';
import app from '../../server.js';

// Load persisted store data from Netlify Blobs before the app accepts traffic.
await initDB();
app.ensureAdmin();

onShutdown(async ({ drained }) => {
  await drained;
  await flushDB();
});

app.listen(process.env.PORT || 3000);

export const config = {
  region: 'fra',
  includedFiles: ['netlify/server/public/**']
};
