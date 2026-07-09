import api from '../services/api';

export async function createConversation() {
  const { data } = await api.post('assistant/conversations');
  return data.data;
}

export async function listConversations() {
  const { data } = await api.get('assistant/conversations');
  return data.data;
}

export async function getConversationMessages(conversationId) {
  const { data } = await api.get(`assistant/conversations/${conversationId}/messages`);
  return data.data;
}

export async function deleteConversation(conversationId) {
  const { data } = await api.delete(`assistant/conversations/${conversationId}`);
  return data.data;
}

export async function sendMessage(conversationId, content) {
  const { data } = await api.post(
    `assistant/conversations/${conversationId}/messages`,
    { content }
  );
  return data.data;
}