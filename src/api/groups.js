import { get, post, del } from './client.js';

export function getGroups() {
  return get('/groups');
}

export function createGroup(name, description) {
  return post('/groups', { name, description });
}

export function getGroupDetail(id) {
  return get(`/groups/${id}`);
}

export function deleteGroup(id) {
  return del(`/groups/${id}`);
}

export function inviteMember(groupId, userId) {
  return post(`/groups/${groupId}/invite`, { userId });
}

export function acceptInvitation(invitationId) {
  return post(`/groups/join/${invitationId}`);
}

export function rejectInvitation(invitationId) {
  return post(`/groups/reject/${invitationId}`);
}

export function leaveGroup(groupId) {
  return post(`/groups/${groupId}/leave`);
}

export function getGroupPosts(groupId) {
  return get(`/groups/${groupId}/posts`);
}

export function createGroupPost(groupId, title, content) {
  return post(`/groups/${groupId}/posts`, { title, content });
}

export function getInvitations() {
  return get('/groups/invitations/list');
}
