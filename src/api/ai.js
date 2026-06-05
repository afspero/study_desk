import { post } from './client.js';

export function chatWithAI(message, context) {
  return post('/ai/chat', { message, context });
}
