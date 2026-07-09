import { Router } from 'express';
import { authenticate } from '../src/middleware/auth.js';
import * as controller from './assistant.controller.js';

const router = Router();

// Toutes les routes de l'assistant exigent d'être connecté
router.use(authenticate);

router.post('/conversations', controller.createConversation);
router.get('/conversations', controller.listConversations);
router.delete('/conversations/:id', controller.deleteConversation);
router.get('/conversations/:id/messages', controller.getMessages);
router.post('/conversations/:id/messages', controller.sendMessage);

export default router;