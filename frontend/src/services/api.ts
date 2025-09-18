import axios, { AxiosInstance, InternalAxiosRequestConfig } from 'axios';

const API_BASE_URL = 'http://localhost:3001/api';

class ApiService {
  private api: AxiosInstance;
  private csrfToken: string | null = null;

  constructor() {
    this.api = axios.create({
      baseURL: API_BASE_URL,
      headers: {
        'Content-Type': 'application/json',
      },
      withCredentials: true, // Important for cookies/sessions to work
    });

    this.setupInterceptors();
    this.initializeCsrfToken();
  }

  // Fetch CSRF token from backend
  private async fetchCsrfToken(): Promise<void> {
    try {
      const response = await axios.get(`${API_BASE_URL}/csrf-token`, {
        withCredentials: true,
      });
      this.csrfToken = response.data.csrfToken;
      console.log('CSRF token fetched successfully');
    } catch (error) {
      console.error('Failed to fetch CSRF token:', error);
    }
  }

  // Initialize CSRF token on service creation
  private async initializeCsrfToken(): Promise<void> {
    await this.fetchCsrfToken();
  }

  private setupInterceptors(): void {
    // Request interceptor to add auth token and CSRF token
    this.api.interceptors.request.use(
      async (config: InternalAxiosRequestConfig) => {
        // Add auth token
        const token = localStorage.getItem('authToken');
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }

        // Add CSRF token for state-changing requests
        if (config.method && ['post', 'put', 'patch', 'delete'].includes(config.method.toLowerCase())) {
          // Ensure CSRF token is available
          if (!this.csrfToken) {
            await this.fetchCsrfToken();
          }
          
          if (this.csrfToken) {
            config.headers['X-CSRF-Token'] = this.csrfToken;
          }
        }

        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // Response interceptor to handle auth errors and CSRF errors
    this.api.interceptors.response.use(
      (response) => response,
      async (error) => {
        const originalRequest = error.config;

        // Handle CSRF token errors
        if (error.response?.status === 403 && error.response?.data?.error?.includes('CSRF')) {
          console.log('CSRF token error detected, refreshing token...');
          
          // Prevent infinite loop
          if (!originalRequest._retry) {
            originalRequest._retry = true;
            
            // Refresh CSRF token
            await this.fetchCsrfToken();
            
            // Retry the original request with new CSRF token
            if (this.csrfToken) {
              originalRequest.headers['X-CSRF-Token'] = this.csrfToken;
            }
            
            return this.api(originalRequest);
          }
        }

        // Handle authentication errors
        if (error.response?.status === 401) {
          localStorage.removeItem('authToken');
          localStorage.removeItem('user');
          window.location.href = '/login';
        }

        return Promise.reject(error);
      }
    );
  }

  // Public method to manually refresh CSRF token if needed
  async refreshCsrfToken(): Promise<void> {
    await this.fetchCsrfToken();
  }

  // Expose the axios instance for direct use
  getInstance(): AxiosInstance {
    return this.api;
  }
}

// Create singleton instance
const apiService = new ApiService();

// Export the axios instance as default for backward compatibility
const api = apiService.getInstance();

// Also export the service instance for advanced usage
export { apiService };
export default api;