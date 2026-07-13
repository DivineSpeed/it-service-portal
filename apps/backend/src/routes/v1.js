import { Router } from 'express';
import authRouter  from '../modules/auth/auth.routes.js';
import usersRouter from '../modules/users/users.routes.js';
import statsRouter from '../modules/stats/stats.routes.js';
import requestTypesRouter from '../modules/request-types/request-types.routes.js';
import requestCategoriesRouter from '../modules/request-categories/request-categories.routes.js';
import requestsRouter from '../modules/requests/requests.routes.js';
import assignmentRulesRouter from '../modules/assignment-rules/assignment-rules.routes.js';
import templateAssetsRouter from '../modules/template-assets/template-assets.routes.js';
import signaturesRouter from '../modules/signatures/signatures.routes.js';
import rootTemplateRouter from '../modules/root-template/root-template.routes.js';

import assistantRouter from '../../chatbot/assistant.routes.js';

// ─── v1 API Router ────────────────────────────────────────────────────────────
// All modules register here. app.js never changes.
// Adding a new module = 2 lines below.

const v1Router = Router();

v1Router.use('/auth',  authRouter);
v1Router.use('/users', usersRouter);
v1Router.use('/stats', statsRouter);
v1Router.use('/request-types', requestTypesRouter);
v1Router.use('/request-categories', requestCategoriesRouter);
v1Router.use('/requests', requestsRouter);
v1Router.use('/assignment-rules', assignmentRulesRouter);
v1Router.use('/template-assets', templateAssetsRouter);
v1Router.use('/signatures', signaturesRouter);
v1Router.use('/root-template', rootTemplateRouter);
// v1Router.use('/knowledge', kbRouter);       ← Sprint 3
v1Router.use('/assistant', assistantRouter);

export default v1Router;
