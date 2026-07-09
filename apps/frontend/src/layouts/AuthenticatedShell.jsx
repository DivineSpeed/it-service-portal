import { Outlet, useLocation } from 'react-router-dom';

import ChatbotButton from '../chatbot/ChatbotButton';

/**
 * AuthenticatedShell — shared wrapper for every page that requires a logged-in user.
 *
 * It keeps the chatbot floating action button available across the entire
 * authenticated app without duplicating the button in every individual layout.
 */
export default function AuthenticatedShell() {
  const location = useLocation();

  const showChatbotButton = !location.pathname.startsWith('/chatbot');

  return (
    <>
      <Outlet />
      {showChatbotButton && <ChatbotButton />}
    </>
  );
}