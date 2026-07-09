import { Router } from 'express';
import authRouter  from '../modules/auth/auth.routes.js';
import usersRouter from '../modules/users/users.routes.js';
import statsRouter from '../modules/stats/stats.routes.js';

import assistantRouter from '../../chatbot/assistant.routes.js';

// ─── v1 API Router ────────────────────────────────────────────────────────────
// All modules register here. app.js never changes.
// Adding a new module = 2 lines below.

const v1Router = Router();

v1Router.use('/auth',  authRouter);
v1Router.use('/users', usersRouter);
v1Router.use('/stats', statsRouter);
// v1Router.use('/requests',  requestsRouter); ← Sprint 2
// v1Router.use('/knowledge', kbRouter);       ← Sprint 3
v1Router.use('/assistant', assistantRouter);

export default v1Router;
