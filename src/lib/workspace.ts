import { CalendarEvent, GoogleTask, GoogleTaskList } from '../types';

/**
 * Fetch Google Calendar events for the current day.
 */
export async function fetchTodayEvents(accessToken: string): Promise<CalendarEvent[]> {
  const now = new Date();
  
  // Calculate start and end of today in local time, then convert to ISO strings
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 0, 0, 0, 0);
  const endOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 23, 59, 59, 999);
  
  const timeMin = startOfToday.toISOString();
  const timeMax = endOfToday.toISOString();

  const url = `https://www.googleapis.com/calendar/v3/calendars/primary/events?timeMin=${encodeURIComponent(timeMin)}&timeMax=${encodeURIComponent(timeMax)}&singleEvents=true&orderBy=startTime`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error('Failed to fetch calendar events:', errText);
    throw new Error(`Google Calendar API error: ${res.statusText}`);
  }

  const data = await res.json();
  return data.items || [];
}

/**
 * Fetch user's Google Task Lists.
 */
export async function fetchTaskLists(accessToken: string): Promise<GoogleTaskList[]> {
  const url = 'https://tasks.googleapis.com/tasks/v1/users/@me/lists';
  
  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error('Failed to fetch task lists:', errText);
    throw new Error(`Google Tasks API error: ${res.statusText}`);
  }

  const data = await res.json();
  return data.items || [];
}

/**
 * Fetch tasks from a specific Google Task List.
 */
export async function fetchTasks(accessToken: string, tasklistId: string): Promise<GoogleTask[]> {
  const url = `https://tasks.googleapis.com/tasks/v1/lists/${tasklistId}/tasks?showCompleted=true&showHidden=true`;

  const res = await fetch(url, {
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`Failed to fetch tasks for list ${tasklistId}:`, errText);
    throw new Error(`Google Tasks API error: ${res.statusText}`);
  }

  const data = await res.json();
  return data.items || [];
}

/**
 * Create a new task in a specific task list.
 */
export async function createTask(
  accessToken: string,
  tasklistId: string,
  task: { title: string; notes?: string; due?: string }
): Promise<GoogleTask> {
  const url = `https://tasks.googleapis.com/tasks/v1/lists/${tasklistId}/tasks`;

  const res = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(task),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error('Failed to create task:', errText);
    throw new Error(`Google Tasks API error: ${res.statusText}`);
  }

  return await res.json();
}

/**
 * Update a task's fields (e.g. status, title, notes).
 */
export async function updateTask(
  accessToken: string,
  tasklistId: string,
  taskId: string,
  updates: Partial<GoogleTask>
): Promise<GoogleTask> {
  const url = `https://tasks.googleapis.com/tasks/v1/lists/${tasklistId}/tasks/${taskId}`;

  const res = await fetch(url, {
    method: 'PATCH',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(updates),
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`Failed to update task ${taskId}:`, errText);
    throw new Error(`Google Tasks API error: ${res.statusText}`);
  }

  return await res.json();
}

/**
 * Delete a task.
 */
export async function deleteTask(
  accessToken: string,
  tasklistId: string,
  taskId: string
): Promise<void> {
  const url = `https://tasks.googleapis.com/tasks/v1/lists/${tasklistId}/tasks/${taskId}`;

  const res = await fetch(url, {
    method: 'DELETE',
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (!res.ok) {
    const errText = await res.text();
    console.error(`Failed to delete task ${taskId}:`, errText);
    throw new Error(`Google Tasks API error: ${res.statusText}`);
  }
}
