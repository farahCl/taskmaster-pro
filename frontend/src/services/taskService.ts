import api from './api';

export interface Task {
id: string;
title: string;
description?: string;
status: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' | 'CANCELLED';
priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
dueDate?: string;
completedAt?: string;
createdAt: string;
updatedAt: string;
assignee?: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
};
creator: {
    id: string;
    firstName: string;
    lastName: string;
    email: string;
};
team?: {
    id: string;
    name: string;
};
}

export interface CreateTaskData {
title: string;
description?: string;
priority: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
dueDate?: string;
assigneeId?: string;
teamId?: string;
}

export interface UpdateTaskData {
title?: string;
description?: string;
status?: 'TODO' | 'IN_PROGRESS' | 'IN_REVIEW' | 'DONE' | 'CANCELLED';
priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
dueDate?: string;
assigneeId?: string;
}

export interface TaskStats {
totalTasks: number;
completedTasks: number;
pendingTasks: number;
overdueTasks: number;
}

class TaskService {
async createTask(data: CreateTaskData): Promise<Task> {
    const response = await api.post('/tasks', data);
    return response.data.data;
}

async getTasks(status?: string): Promise<Task[]> {
    const params = status ? { status } : {};
    const response = await api.get('/tasks', { params });
    return response.data.data;
}

async getTaskById(id: string): Promise<Task> {
    const response = await api.get(`/tasks/${id}`);
    return response.data.data;
}

async updateTask(id: string, data: UpdateTaskData): Promise<Task> {
    const response = await api.put(`/tasks/${id}`, data);
    return response.data.data;
}

async deleteTask(id: string): Promise<void> {
    await api.delete(`/tasks/${id}`);
}

async getTaskStats(): Promise<TaskStats> {
    const response = await api.get('/tasks/stats');
    return response.data.data;
}
}

const taskService = new TaskService();
export default taskService;