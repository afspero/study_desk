import { get, post, del } from './client.js';

export function getPosts() {
  return get('/community/posts');
}

export function createPost(title, content) {
  return post('/community/posts', { title, content });
}

export function deletePost(id) {
  return del(`/community/posts/${id}`);
}

export function getComments(postId) {
  return get(`/community/posts/${postId}/comments`);
}

export function createComment(postId, content) {
  return post(`/community/posts/${postId}/comments`, { content });
}
