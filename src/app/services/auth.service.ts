import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map, tap } from 'rxjs';

import { API_CONFIG } from '../config/api.config';
import { AuthResponse, LoginRequest, RegisterRequest, RegisterResponse, UserProfile } from '../models/auth.models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = `${API_CONFIG.baseUrl}`;
  private readonly tokenKey = 'auth_token';
  private readonly refreshTokenKey = 'refresh_token';
  private readonly expirationKey = 'token_expiration';

  constructor(private readonly http: HttpClient) {}

  register(data: RegisterRequest): Observable<RegisterResponse> {
    return this.http.post<RegisterResponse>(`${this.apiUrl}/auth/register`, data);
  }

  login(data: LoginRequest): Observable<AuthResponse> {
    return this.http.post<any>(`${this.apiUrl}/auth/login`, data).pipe(
      tap((response: any) => {
        const payload = this.unwrapData(response);
        const token = this.extractToken(payload);
        const isSuccessful = Boolean((response as any)?.['success'] ?? payload?.['success'] ?? true);

        if (isSuccessful && token) {
          this.storeSession(payload);
        }
      })
    );
  }

  getProfile(): Observable<UserProfile> {
    return this.http.get<any>(`${this.apiUrl}/auth/profile`).pipe(
      map((profile) => this.normalizeProfile(profile))
    );
  }

  getToken(): string | null {
    return sessionStorage.getItem(this.tokenKey);
  }

  isAuthenticated(): boolean {
    const token = this.getToken();

    if (!token) {
      return false;
    }

    const expirationValue = sessionStorage.getItem(this.expirationKey);

    if (!expirationValue) {
      return true;
    }

    const numericValue = Number(expirationValue);
    const expirationTime = Number.isFinite(numericValue)
      ? numericValue
      : new Date(expirationValue).getTime();

    if (!Number.isFinite(expirationTime)) {
      return true;
    }

    if (Date.now() >= expirationTime) {
      this.logout();
      return false;
    }

    return true;
  }

  logout(): void {
    sessionStorage.removeItem(this.tokenKey);
    sessionStorage.removeItem(this.refreshTokenKey);
    sessionStorage.removeItem(this.expirationKey);
  }

  private storeSession(response: any): void {
    const payload = this.unwrapData(response);
    const token = this.extractToken(payload);
    const refreshToken = payload['refreshToken'] ?? payload['RefreshToken'] ?? payload['refresh_token'] ?? '';
    const expiration = payload['expiration'] ?? payload['Expiration'] ?? payload['expiresAt'] ?? payload['ExpiresAt'] ?? payload['exp'] ?? '';

    sessionStorage.setItem(this.tokenKey, token);
    sessionStorage.setItem(this.refreshTokenKey, refreshToken);
    sessionStorage.setItem(this.expirationKey, String(expiration));
  }

  private extractToken(response: any): string {
    const payload = this.unwrapData(response);

    return payload['token'] ?? payload['accessToken'] ?? payload['Token'] ?? payload['AccessToken'] ?? '';
  }

  private unwrapData(response: any): Record<string, any> {
    if (!response || typeof response !== 'object') {
      return {};
    }

    const obj = response as Record<string, any>;

    if (Object.prototype.hasOwnProperty.call(obj, 'data') && obj['data'] !== undefined && obj['data'] !== null) {
      const data = obj['data'];
      return data && typeof data === 'object' ? (data as Record<string, any>) : {};
    }

    return obj;
  }

  private normalizeProfile(profile: any): UserProfile {
    const payload = this.unwrapData(profile);
    const roles = Array.isArray(payload['roles'])
      ? payload['roles']
      : Array.isArray(payload['Roles'])
        ? payload['Roles']
        : Array.isArray(payload['role'])
          ? payload['role']
          : Array.isArray(payload['Role'])
            ? payload['Role']
            : payload['role'] ?? payload['Role']
              ? [payload['role'] ?? payload['Role']]
              : [];

    return {
      id: payload['id'] ?? payload['Id'] ?? payload['userId'] ?? payload['user_id'] ?? '',
      email: payload['email'] ?? payload['Email'] ?? payload['userEmail'] ?? '',
      nombreCompleto: payload['nombreCompleto'] ?? payload['NombreCompleto'] ?? payload['fullName'] ?? payload['FullName'] ?? payload['name'] ?? payload['Name'] ?? '',
      roles: roles.map((role: any) => String(role))
    };
  }
}
