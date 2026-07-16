import { useEffect, useMemo, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Alert, Avatar, Button, Card, Empty, Input, Popconfirm, Spin, Tooltip, Typography } from 'antd';
import {
  DeleteOutlined,
  HistoryOutlined,
  InfoCircleOutlined,
  LogoutOutlined,
  MessageOutlined,
  PlusOutlined,
  RobotOutlined,
  SendOutlined,
} from '@ant-design/icons';
import UserAvatar from '../components/UserAvatar/UserAvatar';
import useAuthStore from '../store/authStore';
import { logout as apiLogout } from '../services/authService';
import {
  createConversation,
  deleteConversation,
  getConversationMessages,
  listConversations,
  sendMessage,
} from './chatbot.api';
import './ChatPage.css';

const { Text, Title, Paragraph } = Typography;
const { TextArea } = Input;

const SUGGESTIONS = [
  'Comment demander un accès VPN ?',
  'Quelle fiche remplir pour avoir une adresse mail ?',
  'Qui doit valider ma demande d’accès Internet ?',
  'Où dois-je enregistrer mes fichiers ?',
];

function formatConversationDate(value) {
  if (!value) return '';

  return new Intl.DateTimeFormat('fr-FR', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));
}

/**
 * Transforme une erreur technique (axios) en message clair pour l'employé.
 * `action` permet d'adapter la phrase au contexte (envoi, chargement, suppression...).
 */
function getErrorMessage(error, action = 'communiquer avec l’assistant') {
  // Pas de réponse du serveur → backend arrêté ou réseau coupé
  if (!error?.response) {
    if (error?.code === 'ECONNABORTED' || /timeout/i.test(error?.message ?? '')) {
      return "L’assistant met trop de temps à répondre. Le serveur est peut-être surchargé — réessayez dans un instant.";
    }
    return "Connexion impossible au serveur. Vérifiez votre connexion réseau ou que l’application backend est démarrée.";
  }

  const status = error.response.status;
  const serverMessage = error.response.data?.error?.message;

  switch (status) {
    case 400:
      return serverMessage || "Votre message n’a pas pu être traité. Vérifiez son contenu et réessayez.";
    case 401:
      return "Votre session a expiré. Veuillez vous reconnecter.";
    case 403:
      return "Vous n’avez pas l’autorisation d’effectuer cette action.";
    case 404:
      return "Cette conversation n’existe plus. Elle a peut-être été supprimée.";
    case 429:
      return "Trop de demandes en peu de temps. Patientez quelques secondes puis réessayez.";
    case 500:
    case 502:
    case 503:
      return `Le service de l’assistant est momentanément indisponible (impossible de ${action}). Si le problème persiste, contactez le service informatique.`;
    default:
      return serverMessage || `Une erreur inattendue est survenue en essayant de ${action}. Réessayez, puis contactez le service informatique si le problème persiste.`;
  }
}

export default function ChatPage() {
  const navigate = useNavigate();
  const user = useAuthStore((state) => state.user);
  const logout = useAuthStore((state) => state.logout);
  const [conversations, setConversations] = useState([]);
  const [conversationId, setConversationId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [sidebarLoading, setSidebarLoading] = useState(true);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [loading, setLoading] = useState(false);
  const [deletingConversationId, setDeletingConversationId] = useState(null);
  const [error, setError] = useState(null);
  const bottomRef = useRef(null);

  const activeConversation = useMemo(
    () => conversations.find((conversation) => conversation.id === conversationId) ?? null,
    [conversations, conversationId]
  );

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, loading]);

  useEffect(() => {
    void loadConversations();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps — mount-only; loadConversations is redefined every render, so including it would refetch on every render

  /** Redirige vers le login si la session a expiré (401). */
  function handleSessionExpired(err) {
    if (err?.response?.status === 401) {
      logout();
      navigate('/login', { replace: true });
      return true;
    }
    return false;
  }

  async function loadConversations(preferredConversationId = null) {
    setSidebarLoading(true);

    try {
      const items = await listConversations();
      setConversations(items);

      // À l'ouverture de la page : aucune conversation sélectionnée
      // → écran "Nouvelle conversation". On ne rouvre une conversation
      // que si elle est explicitement demandée (après un envoi) ou déjà active.
      const nextConversationId =
        preferredConversationId
        ?? conversationId
        ?? null;

      if (nextConversationId) {
        await openConversation(nextConversationId, items);
      } else {
        setConversationId(null);
        setMessages([]);
      }
    } catch (e) {
      if (handleSessionExpired(e)) return;
      setError(getErrorMessage(e, 'charger vos conversations'));
    } finally {
      setSidebarLoading(false);
    }
  }

  async function openConversation(id, sourceConversations = conversations) {
    if (!id) {
      setConversationId(null);
      setMessages([]);
      return;
    }

    const exists = sourceConversations.some((conversation) => conversation.id === id);
    if (!exists) return;

    setConversationId(id);
    setHistoryLoading(true);
    setError(null);

    try {
      const history = await getConversationMessages(id);
      setMessages(history);
    } catch (e) {
      if (handleSessionExpired(e)) return;
      setError(getErrorMessage(e, 'ouvrir cette conversation'));
    } finally {
      setHistoryLoading(false);
    }
  }

  function startNewConversation() {
    setConversationId(null);
    setMessages([]);
    setInput('');
    setError(null);
  }

  async function handleDeleteConversation(targetConversationId) {
    if (!targetConversationId || deletingConversationId) return;

    setDeletingConversationId(targetConversationId);
    setError(null);

    try {
      await deleteConversation(targetConversationId);

      const remainingConversations = conversations.filter(
        (conversation) => conversation.id !== targetConversationId
      );

      setConversations(remainingConversations);

      // Si on supprime la conversation ouverte → retour à l'écran "Nouvelle conversation".
      if (conversationId === targetConversationId) {
        startNewConversation();
      }
    } catch (e) {
      if (handleSessionExpired(e)) return;
      setError(getErrorMessage(e, 'supprimer cette conversation'));
    } finally {
      setDeletingConversationId(null);
    }
  }

  async function handleLogout() {
    try { await apiLogout(); } catch {}
    logout();
    navigate('/login', { replace: true });
  }

  async function ask(question) {
    const content = question.trim();
    if (!content || loading) return;

    setError(null);
    setInput('');

    const optimisticUserMessage = {
      id: `temp-user-${Date.now()}`,
      role: 'USER',
      content,
      timestamp: new Date().toISOString(),
    };

    setMessages((prev) => [...prev, optimisticUserMessage]);
    setLoading(true);

    try {
      let convId = conversationId;
      if (!convId) {
        const conv = await createConversation();
        convId = conv.id;
        setConversationId(convId);

        setConversations((prev) => [
          {
            ...conv,
            title: content.slice(0, 80),
            lastMessageAt: new Date().toISOString(),
          },
          ...prev,
        ]);
      }

      const result = await sendMessage(convId, content);
      setMessages((prev) => [
        ...prev.filter((message) => message.id !== optimisticUserMessage.id),
        {
          role: 'USER',
          content,
          timestamp: optimisticUserMessage.timestamp,
        },
        {
          role: 'ASSISTANT',
          content: result.message.content,
          timestamp: result.message.timestamp,
        },
      ]);

      await loadConversations(convId);
    } catch (e) {
      if (handleSessionExpired(e)) return;

      // On retire le message optimiste et on remet la question dans le champ
      // pour que l'employé puisse réessayer sans tout retaper.
      setMessages((prev) => prev.filter((message) => message.id !== optimisticUserMessage.id));
      setInput(content);
      setError(getErrorMessage(e, 'envoyer votre message'));
    } finally {
      setLoading(false);
    }
  }

  function handleKeyDown(event) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      ask(input);
    }
  }

  return (
    <div className="chat-page">
      <div className="chat-page__shell">
        <Card className="chat-page__sidebar" bordered={false}>
          <div className="chat-page__sidebar-top">
            <div>
              <Text className="chat-page__sidebar-label">Assistant IT</Text>
              <Title level={4} className="chat-page__sidebar-title">
                Conversations
              </Title>
            </div>

            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={startNewConversation}
              className="chat-page__new-button"
            >
              Nouvelle conversation
            </Button>
          </div>

          <div className="chat-page__sidebar-note">
            <InfoCircleOutlined />
            <span>Ouvrez une conversation existante ou démarrez-en une nouvelle.</span>
          </div>

          <div className="chat-page__conversation-list">
            {sidebarLoading ? (
              <div className="chat-page__sidebar-loading">
                <Spin size="small" />
                <Text>Chargement des conversations…</Text>
              </div>
            ) : conversations.length === 0 ? (
              <Empty
                image={Empty.PRESENTED_IMAGE_SIMPLE}
                description="Aucune conversation enregistrée"
              />
            ) : (
              conversations.map((conversation) => {
                const isActive = conversation.id === conversationId;
                const isDeleting = deletingConversationId === conversation.id;

                return (
                  <div
                    key={conversation.id}
                    className={`chat-page__conversation-item ${isActive ? 'chat-page__conversation-item--active' : ''}`}
                  >
                    <button
                      type="button"
                      className="chat-page__conversation-open"
                      onClick={() => openConversation(conversation.id)}
                    >
                      <div className="chat-page__conversation-item-icon">
                        <MessageOutlined />
                      </div>
                      <div className="chat-page__conversation-item-content">
                        <Text className="chat-page__conversation-item-title">
                          {conversation.title || 'Nouvelle conversation'}
                        </Text>
                        <Text className="chat-page__conversation-item-date">
                          {formatConversationDate(conversation.lastMessageAt || conversation.startedAt)}
                        </Text>
                      </div>
                    </button>

                    <Popconfirm
                      title="Supprimer cette conversation ?"
                      description="Cette action est définitive."
                      onConfirm={() => handleDeleteConversation(conversation.id)}
                      okText="Supprimer"
                      cancelText="Annuler"
                      okType="danger"
                      placement="leftTop"
                    >
                      <Tooltip title="Supprimer la conversation" placement="top">
                        <button
                          type="button"
                          className="chat-page__conversation-delete"
                          aria-label="Supprimer la conversation"
                          disabled={isDeleting}
                        >
                          {isDeleting ? <Spin size="small" /> : <DeleteOutlined />}
                        </button>
                      </Tooltip>
                    </Popconfirm>
                  </div>
                );
              })
            )}
          </div>

          <div className="chat-page__userbar chat-page__userbar--sidebar">
            <div className="chat-page__userbar-profile">
              <UserAvatar
                name={user?.fullName}
                role={user?.role}
                size="lg"
              />

              <div className="chat-page__userbar-text">
                <Text className="chat-page__userbar-name">{user?.fullName ?? 'Utilisateur'}</Text>
                <Text className="chat-page__userbar-role">Session connectée</Text>
              </div>
            </div>

            <Popconfirm
              title="Voulez-vous vous déconnecter ?"
              onConfirm={handleLogout}
              okText="Déconnexion"
              cancelText="Annuler"
              placement="topRight"
              okType="danger"
            >
              <Tooltip title="Se déconnecter" placement="top">
                <button
                  type="button"
                  className="chat-page__logout-button"
                  aria-label="Se déconnecter"
                >
                  <LogoutOutlined />
                </button>
              </Tooltip>
            </Popconfirm>
          </div>
        </Card>

        <Card className="chat-page__main" bordered={false}>
          <div className="chat-page__main-header">
            <div>
              <div className="chat-page__hero-badge">
                <HistoryOutlined /> Conversation active
              </div>
              <Title level={3} className="chat-page__title">
                {activeConversation?.title || 'Nouvelle conversation'}
              </Title>
              <Paragraph className="chat-page__subtitle">
                Réponses professionnelles, claires et directes, basées sur votre base de connaissance IT.
              </Paragraph>
            </div>
          </div>

          <div className="chat-page__messages">
            {historyLoading ? (
              <div className="chat-page__empty-state">
                <Spin size="large" />
                <Paragraph className="chat-page__empty-text">
                  Chargement de la conversation…
                </Paragraph>
              </div>
            ) : messages.length === 0 ? (
              <div className="chat-page__empty-state">
                <Avatar size={56} className="chat-page__empty-avatar" icon={<RobotOutlined />} />
                <Title level={4} className="chat-page__empty-title">
                  Commencez une conversation
                </Title>
                <Paragraph className="chat-page__empty-text">
                  Posez une question claire, par exemple sur un accès VPN, une fiche à remplir ou un circuit d’approbation.
                </Paragraph>

                <div className="chat-page__suggestions">
                  {SUGGESTIONS.map((suggestion) => (
                    <button
                      key={suggestion}
                      type="button"
                      className="chat-page__suggestion"
                      onClick={() => ask(suggestion)}
                      disabled={loading}
                    >
                      {suggestion}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              messages.map((message, index) => {
                const isUser = message.role === 'USER';

                return (
                  <div
                    key={message.id ?? `${message.role}-${index}`}
                    className={`chat-message ${isUser ? 'chat-message--user' : 'chat-message--assistant'}`}
                  >
                    {isUser ? (
                      <UserAvatar
                        name={user?.fullName}
                        role={user?.role}
                        size="lg"
                        className="chat-message__user-avatar"
                      />
                    ) : (
                      <Avatar
                        className="chat-message__avatar chat-message__avatar--assistant"
                        icon={<RobotOutlined />}
                      />
                    )}

                    <div className="chat-message__content">
                      <div className="chat-message__meta">
                        <Text className="chat-message__author">
                          {isUser ? 'Vous' : 'Assistant IT'}
                        </Text>
                        {message.timestamp ? (
                          <Text className="chat-message__timestamp">
                            {formatConversationDate(message.timestamp)}
                          </Text>
                        ) : null}
                      </div>

                      <div className={`chat-message__bubble ${isUser ? 'chat-message__bubble--user' : 'chat-message__bubble--assistant'}`}>
                        <div className="chat-message__text">{message.content}</div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}

            {loading && (
              <div className="chat-message chat-message--assistant">
                <Avatar className="chat-message__avatar chat-message__avatar--assistant" icon={<RobotOutlined />} />
                <div className="chat-message__content">
                  <Text className="chat-message__author">Assistant IT</Text>
                  <div className="chat-message__bubble chat-message__bubble--assistant chat-message__bubble--typing">
                    <span className="chat-typing-dot" />
                    <span className="chat-typing-dot" />
                    <span className="chat-typing-dot" />
                    <Text className="chat-message__typing-text">L’assistant prépare une réponse claire…</Text>
                  </div>
                </div>
              </div>
            )}

            {error && (
              <Alert
                className="chat-page__error"
                type="error"
                showIcon
                closable
                onClose={() => setError(null)}
                message="Un problème est survenu"
                description={error}
              />
            )}

            <div ref={bottomRef} />
          </div>

          <div className="chat-page__composer">
            <div className="chat-page__composer-inputWrap">
              <TextArea
                value={input}
                onChange={(event) => setInput(event.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Posez votre question…"
                disabled={loading || historyLoading}
                autoSize={{ minRows: 1, maxRows: 4 }}
                className="chat-page__composer-input"
              />
              <Text className="chat-page__composer-hint">
                Entrée pour envoyer • Maj + Entrée pour aller à la ligne
              </Text>
            </div>

            <Button
              type="primary"
              size="large"
              icon={<SendOutlined />}
              onClick={() => ask(input)}
              loading={loading}
              disabled={historyLoading}
              className="chat-page__composer-button"
            >
              Envoyer
            </Button>
          </div>
        </Card>
      </div>
    </div>
  );
}