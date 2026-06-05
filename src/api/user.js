import { get, post, put, del } from './client.js';

export function getPlans() { return get('/user/plans'); }
export function createPlan(title, detail, time, type) { return post('/user/plans', { title, detail, time, type }); }
export function updatePlan(id, data) { return put(`/user/plans/${id}`, data); }
export function deletePlan(id) { return del(`/user/plans/${id}`); }

export function getChecklist() { return get('/user/checklist'); }
export function addChecklistItem(title) { return post('/user/checklist', { title }); }
export function toggleChecklistItem(id, done) { return put(`/user/checklist/${id}`, { done }); }
export function deleteChecklistItem(id) { return del(`/user/checklist/${id}`); }
export function clearDoneChecklist() { return del('/user/checklist'); }

export function getGoals(date) { return get(`/user/goals?date=${date}`); }
export function addGoal(text, date) { return post('/user/goals', { text, goal_date: date }); }
export function updateGoal(id, data) { return put(`/user/goals/${id}`, data); }

export function getStats() { return get('/user/stats'); }
