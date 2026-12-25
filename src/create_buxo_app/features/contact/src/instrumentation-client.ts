import { initBotId } from 'botid/client/core';
import { CONTACT_PATH } from '@/lib/contact';

// Vercel BotID: the browser attaches signed headers to the requests listed here, and the server
// action verifies them with checkBotId(). A server action posts to the page it was called from, so
// every page that shows the form must be listed: elsewhere, checkBotId() flags everyone as a bot.
initBotId({
  protect: [{ path: CONTACT_PATH, method: 'POST' }],
});
