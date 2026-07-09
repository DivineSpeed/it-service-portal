import { useNavigate } from 'react-router-dom';
import { useLocation } from 'react-router-dom';
import { Tooltip } from 'antd';
import { RobotOutlined } from '@ant-design/icons';
import './ChatbotButton.css';

/**
 * Bouton flottant visible sur toutes les pages (après connexion)
 * pour ouvrir l'assistant IT.
 */
export default function ChatbotButton() {
  const navigate = useNavigate();
  const location = useLocation();

  if (location.pathname.startsWith('/chatbot')) {
    return null;
  }

  return (
    <Tooltip title="Assistant IT — posez votre question" placement="left">
      <button
        type="button"
        className="chatbot-fab"
        onClick={() => navigate('/chatbot')}
        aria-label="Ouvrir l’assistant IT"
      >
        <RobotOutlined />
      </button>
    </Tooltip>
  );
}