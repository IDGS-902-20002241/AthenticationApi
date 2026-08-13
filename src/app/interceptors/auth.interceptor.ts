import { HttpInterceptorFn } from '@angular/common/http';

import { API_CONFIG } from '../config/api.config';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const isAuthRequest = req.url.includes(`${API_CONFIG.baseUrl}/auth/login`) || req.url.includes(`${API_CONFIG.baseUrl}/auth/register`);

  if (isAuthRequest) {
    return next(req);
  }

  const token = sessionStorage.getItem('auth_token');

  if (!token) {
    return next(req);
  }

  const authReq = req.clone({
    setHeaders: {
      Authorization: `Bearer ${token}`
    }
  });

  return next(authReq);
};
