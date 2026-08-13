export interface RegisterRequest {
  nombreCompleto: string;
  email: string;
  password: string;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface AuthResponse {
  success: boolean;
  token?: string;
  accessToken?: string;
  refreshToken?: string;
  expiration?: string | number;
}

export interface RegisterResponse {
  success?: boolean;
  message?: string;
}

export interface UserProfile {
  id: string;
  email: string;
  nombreCompleto: string;
  roles: string[];
}
