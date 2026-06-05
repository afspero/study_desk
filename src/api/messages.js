import { get, post } from './client.js';

export function getMessages(friendId) {
  return get(`/messages/${friendId}`);
}

export function sendMessage(friendId, content) {
  return post(`/messages/${friendId}`, { content });
}
