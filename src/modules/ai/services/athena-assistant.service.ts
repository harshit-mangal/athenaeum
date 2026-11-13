import { callGeminiApi } from './gemini.service';
import { AthenaChatMessage } from '../types';
import { Result, ok } from '@/modules/common/result';

const ATHENA_SYSTEM_PROMPT = `You are Athena, the AI marketplace assistant for Athenaeum — a community secondhand book marketplace.
Knowledge Base:
- Book Conditions: 'New' (unread, pristine), 'Like New' (read once, intact), 'Good' (minor shelf wear/creases), 'Fair' (readable, visible wear, complete pages).
- Buying: Buyers can search with filters, message sellers via in-app real-time chat, and save books to their wishlist.
- Selling: Sellers use a 3-step listing wizard to provide details, upload up to 4 photos, and publish. Once sold, mark as 'Sold' from the dashboard.
- Safety: Transactions are local or direct; inspect books upon meeting; report spam or abusive behavior via reporting buttons.
- Rules: Never invent fake books or fabricated prices. If asked about a specific book, advise checking the /browse catalog.`;

/**
 * Athena AI Marketplace Assistant
 * Provides guidance on marketplace features, selling steps, and book conditions.
 */
export async function chatWithAthena(
  messages: AthenaChatMessage[]
): Promise<Result<AthenaChatMessage>> {
  const latestMessage = messages[messages.length - 1];
  if (!latestMessage || !latestMessage.content) {
    return ok({
      role: 'assistant',
      content: 'Hello! I am Athena, your Athenaeum guide. How can I help you find or list books today?',
    });
  }

  // Format conversation history for context
  const conversationContext = messages
    .slice(-6)
    .map((m) => `${m.role === 'user' ? 'User' : 'Athena'}: ${m.content}`)
    .join('\n');

  const geminiResult = await callGeminiApi(conversationContext, ATHENA_SYSTEM_PROMPT);

  if (geminiResult.success) {
    return ok({
      role: 'assistant',
      content: geminiResult.data,
      timestamp: new Date().toISOString(),
    });
  }

  // Knowledge base fallback when Gemini API is offline or unconfigured
  const query = latestMessage.content.toLowerCase();
  let fallbackReply = 'I am Athena, your marketplace assistant. You can browse books by category and condition, chat directly with sellers, and list your own books in three simple steps.';

  if (query.includes('condition') || query.includes('quality')) {
    fallbackReply = "Athenaeum rates book conditions in four levels: 'New' (unopened/pristine), 'Like New' (read once, excellent spine), 'Good' (light shelf wear), and 'Fair' (noticeable wear but complete text).";
  } else if (query.includes('sell') || query.includes('list')) {
    fallbackReply = "To sell a book, click 'Sell a book' in the navigation bar. Fill in the title, author, condition, and price, upload up to 4 photos, and your listing will be immediately available to local readers.";
  } else if (query.includes('message') || query.includes('chat') || query.includes('buy')) {
    fallbackReply = "When you find a book you like on the browse page, open its detail page and click 'Message seller' to start a direct in-app chat thread to arrange purchase or pickup.";
  }

  return ok({
    role: 'assistant',
    content: fallbackReply,
    timestamp: new Date().toISOString(),
  });
}
