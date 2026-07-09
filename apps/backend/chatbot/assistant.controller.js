import * as service from './assistant.service.js';
import { sendMessageSchema } from './assistant.schema.js';

export async function createConversation(req, res, next) {
  try {
    const conversation = await service.createConversation(req.user.id);
    res.status(201).json({ success: true, data: conversation });
  } catch (err) {
    next(err);
  }
}

export async function listConversations(req, res, next) {
  try {
    const conversations = await service.listConversations(req.user.id);
    res.json({ success: true, data: conversations });
  } catch (err) {
    next(err);
  }
}

export async function getMessages(req, res, next) {
  try {
    const messages = await service.getMessages(req.params.id, req.user.id);
    if (messages === null) {
      return res.status(404).json({ success: false, error: { message: 'Conversation introuvable' } });
    }
    res.json({ success: true, data: messages });
  } catch (err) {
    next(err);
  }
}

export async function deleteConversation(req, res, next) {
  try {
    const deleted = await service.deleteConversation(req.params.id, req.user.id);
    if (deleted === null) {
      return res.status(404).json({ success: false, error: { message: 'Conversation introuvable' } });
    }

    res.json({ success: true, data: deleted });
  } catch (err) {
    next(err);
  }
}

export async function sendMessage(req, res, next) {
  try {
    const parsed = sendMessageSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        error: { message: parsed.error.issues[0].message },
      });
    }

    const result = await service.processQuestion(
      req.params.id,
      req.user.id,
      parsed.data.content
    );
    if (result === null) {
      return res.status(404).json({ success: false, error: { message: 'Conversation introuvable' } });
    }
    res.json({ success: true, data: result });
  } catch (err) {
    next(err);
  }
}