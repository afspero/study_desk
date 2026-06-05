import { post, get } from './client.js';

export async function login(username, password) {
  return post('/auth/login', { username, password });
}

export async function register(username, password, name) {
  return post('/auth/register', { username, password, name });
}

export async function getMe() {
  return get('/auth/me');
}
