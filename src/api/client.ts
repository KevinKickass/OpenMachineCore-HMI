const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8080/api/v1';

export interface ApiError {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export class ApiClient {
  private baseUrl: string;
  private token: string | null = null;

  constructor(baseUrl: string = API_BASE_URL) {
    this.baseUrl = baseUrl;
  }

  setToken(token: string | null) {
    this.token = token;
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<T> {
    const url = `${this.baseUrl}${endpoint}`;

    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
    };

    if (this.token) {
      headers['Authorization'] = `Bearer ${this.token}`;
    }

    const response = await fetch(url, {
      ...options,
      headers: {
        ...headers,
        ...(options.headers as Record<string, string>),
      },
    });

    if (!response.ok) {
      const error = await response.json() as ApiError;
      throw error;
    }

    return response.json() as Promise<T>;
  }

  // Auth
  async login(username: string, password: string) {
    return this.request<{
      access_token: string;
      refresh_token: string;
      token_type: string;
      expires_in: number;
    }>('/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  }

  async refreshToken(refreshToken: string) {
    return this.request<{
      access_token: string;
      refresh_token: string;
      token_type: string;
      expires_in: number;
    }>('/auth/refresh', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  }

  async logout(refreshToken: string) {
    return this.request('/auth/logout', {
      method: 'POST',
      body: JSON.stringify({ refresh_token: refreshToken }),
    });
  }

  async getCurrentUser() {
    return this.request<{
      user: { id: string; username: string; role: string };
      permissions: string[];
    }>('/auth/me');
  }

  // System
  async getSystemStatus() {
    return this.request<{
      status: string;
      uptime: number;
    }>('/system/status');
  }

  // Devices
  async listDevices() {
    return this.request<{
      devices: Array<{
        id: string;
        name: string;
        profile: string;
        connected: boolean;
      }>;
      count: number;
    }>('/devices');
  }

  async getDevice(id: string) {
    return this.request<{
      id: string;
      name: string;
      profile: unknown;
      registers: unknown;
      io_mapping: Record<string, string>;
    }>(`/devices/${id}`);
  }

  async readRegister(deviceId: string, register: string) {
    return this.request<{
      register: string;
      value: unknown;
      timestamp: number;
    }>(`/devices/${deviceId}/read`, {
      method: 'POST',
      body: JSON.stringify({ register }),
    });
  }

  async writeRegister(deviceId: string, register: string, value: unknown) {
    return this.request<{
      message: string;
      register: string;
      value: unknown;
    }>(`/devices/${deviceId}/write`, {
      method: 'POST',
      body: JSON.stringify({ register, value }),
    });
  }

  // Workflows
  async listWorkflows() {
    return this.request<{
      workflows: Array<{
        id: string;
        workflow_name: string;
        active: boolean;
        created_at: string;
        updated_at: string;
      }>;
      count: number;
    }>('/workflows');
  }

  async getWorkflow(id: string) {
    return this.request<{
      workflow: {
        id: string;
        workflow_name: string;
        definition: unknown;
        active: boolean;
      };
      compositions: unknown[];
    }>(`/workflows/${id}`);
  }

  async deleteWorkflow(id: string) {
    return this.request<{
      message: string;
    }>(`/workflows/${id}`, {
      method: 'DELETE',
    });
  }

  async executeWorkflow(id: string, input?: Record<string, unknown>) {
    return this.request<{
      execution_id: string;
      message: string;
    }>(`/workflows/${id}/execute`, {
      method: 'POST',
      body: JSON.stringify(input || {}),
    });
  }

  async validateWorkflow(id: string) {
    return this.request<{
      valid: boolean;
      errors: Array<{
        code: string;
        severity: string;
        message: string;
        workflow_id?: string;
        step_name?: string;
        field?: string;
        path?: string;
        hint?: string;
      }>;
      warnings: Array<{
        code: string;
        severity: string;
        message: string;
        workflow_id?: string;
        step_name?: string;
        field?: string;
        path?: string;
        hint?: string;
      }>;
    }>(`/workflows/${id}/validate`, {
      method: 'POST',
    });
  }

  // Machine
  async getMachineStatus() {
    return this.request<{
      state: string;
      execution_id?: string;
      error_message?: string;
      production_cycles: number;
      last_state_change: string;
      config?: {
        stop_workflow_id?: string;
        home_workflow_id?: string;
        production_workflow_id?: string;
      };
    }>('/machine/status');
  }

  async executeMachineCommand(command: string) {
    return this.request<{
      message: string;
      command: string;
    }>('/machine/command', {
      method: 'POST',
      body: JSON.stringify({ command }),
    });
  }

  async configureMachine(config: {
    stop_workflow_id: string;
    home_workflow_id: string;
    production_workflow_id: string;
  }) {
    return this.request<{
      message: string;
    }>('/machine/configure', {
      method: 'POST',
      body: JSON.stringify(config),
    });
  }

  // Executions
  async getExecutionStatus(id: string) {
    return this.request<{
      execution: {
        id: string;
        workflow_id: string;
        status: string;
        started_at: string;
        completed_at?: string;
      };
      steps: Array<{
        name: string;
        status: string;
        started_at: string;
        completed_at?: string;
      }>;
    }>(`/executions/${id}`);
  }

  async cancelExecution(id: string) {
    return this.request<{
      message: string;
    }>(`/executions/${id}/cancel`, {
      method: 'POST',
    });
  }
}

export const apiClient = new ApiClient();
