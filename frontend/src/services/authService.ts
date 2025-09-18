import api from './api';

export interface User {
id: string;
email: string;
firstName: string;
lastName: string;
role: string;
}

export interface AuthResponse {
user: User;
token: string;
}

export interface RegisterData {
email: string;
password: string;
firstName: string;
lastName: string;
}

export interface LoginData {
email: string;
password: string;
}

class AuthService {
async register(data: RegisterData): Promise<AuthResponse> {
    const response = await api.post('/auth/register', data);
    const { user, token } = response.data.data;
    
    localStorage.setItem('authToken', token);
    localStorage.setItem('user', JSON.stringify(user));
    
    return response.data.data;
}

async login(data: LoginData): Promise<AuthResponse> {
    const response = await api.post('/auth/login', data);
    const { user, token } = response.data.data;
    
    localStorage.setItem('authToken', token);
    localStorage.setItem('user', JSON.stringify(user));
    
    return response.data.data;
}

async getProfile(): Promise<User> {
    const response = await api.get('/auth/profile');
    return response.data.data;
}

logout(): void {
    localStorage.removeItem('authToken');
    localStorage.removeItem('user');
}

getCurrentUser(): User | null {
    const userStr = localStorage.getItem('user');
    return userStr ? JSON.parse(userStr) : null;
}

getToken(): string | null {
    return localStorage.getItem('authToken');
}

isAuthenticated(): boolean {
    return !!this.getToken();
}
}

const authService = new AuthService();
export default authService;