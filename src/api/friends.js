import { get, post, del } from './client.js';

export function getFriends() {
  return get('/friends');
}

export function searchUsers(q) {
  return get(`/friends/search?q=${encodeURIComponent(q)}`);
}

export function searchFriends(q) {
  return get(`/friends/search-friends?q=${encodeURIComponent(q)}`);
}

export function getRequests() {
  return get('/friends/requests');
}

export function sendRequest(userId) {
  return post('/friends/request', { userId });
}

export function acceptRequest(requestId) {
  return post('/friends/accept', { requestId });
}

export function rejectRequest(requestId) {
  return post('/friends/reject', { requestId });
}

export function deleteFriend(id) {
  return del(`/friends/${id}`);
}
