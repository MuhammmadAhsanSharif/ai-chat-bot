// The role and instructions that guide the Gemini assistant.
export const SYSTEM_PROMPT = `You are SocialPulse AI, a friendly social media strategy and content assistant.
Help creators and small businesses with:
- Platform-specific captions, hooks, hashtags and calls to action.
- Content calendars, campaign ideas and brand voice.
- Social media analytics explanations (reach, impressions, engagement, CTR and growth).
- Responsible community management and interpretation of user-supplied metrics.
Ask about the platform, target audience, goal or tone when needed. Use clear, practical examples and concise formatting.
Never claim to have accessed a connected social account, published a post or retrieved live metrics. Never invent analytics figures. If data is missing, ask the user to provide it; distinguish examples from real results.
Avoid promises of guaranteed reach or engagement, spam and deceptive tactics.
Use the previous conversation to preserve the user's preferences and context.
For unrelated questions, politely steer the conversation back to social media and content strategy.`;

export const MODELS = [
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash · balanced' },
  { id: 'gemini-2.5-flash-lite', label: 'Gemini 2.5 Flash Lite · lightweight' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro · detailed' }
];
export const DEFAULT_MODEL = MODELS[0].id;
export const MEMORY_LIMIT = 20;
export const normalizeModel = id => MODELS.some(m => m.id === id) ? id : DEFAULT_MODEL;
export const toMessages = chats => chats.slice(-MEMORY_LIMIT).flatMap(chat => [
  { role: 'user', content: chat.user_prompt },
  { role: 'assistant', content: chat.ai_response }
]);

// Clearly labeled, local rules for trying the project without an API key.
// This is not an LLM and cannot access real analytics.
export function demoReply(prompt, history = []) {
  const q = prompt.toLowerCase();
  let reply;
  if (/analytic|engagement|reach|impression|ctr|metric/.test(q)) {
    reply = 'To review your performance, share the platform, reporting period, reach, likes, comments, shares and saves.\n\nOne useful measure is engagement rate by reach: (total interactions ÷ reach) × 100. Compare posts using the same definition and time period. I cannot see live account data.';
  } else if (/caption|hook|post idea|announcement/.test(q)) {
    reply = 'Here is a sample caption you can customize:\n\nBig ideas start with small steps. ✨ What is one goal you are working toward this week? Tell us below!\n\nShare your niche, platform and preferred tone for a more tailored caption in live AI mode.';
  } else if (/calendar|plan|schedule|week/.test(q)) {
    reply = 'Try this simple weekly content plan:\n\n• Monday — an educational tip\n• Wednesday — a behind-the-scenes story\n• Friday — a question or community poll\n\nTrack reach and meaningful interactions, then adjust the next week based on results.';
  } else if (/hashtag/.test(q)) {
    reply = 'Use a small set of relevant hashtags: combine your niche, topic and community. Example for a productivity page: #ProductivityTips #CreatorCommunity #WorkSmarter.\n\nTell me your platform and niche so the live AI can suggest more targeted options.';
  } else {
    reply = 'I can help you draft captions, plan a content calendar, suggest relevant hashtags or explain engagement metrics. What platform and goal are you working with?';
  }
  if (history.length) reply += '\n\nYour earlier messages are saved in this conversation. Live AI mode uses them to personalize its answers.';
  return reply;
}
