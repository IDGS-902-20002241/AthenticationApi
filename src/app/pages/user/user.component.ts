import { CommonModule } from '@angular/common';
import {
  ChangeDetectorRef,
  Component,
  OnInit,
  inject
} from '@angular/core';
import { Router } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { UserProfile } from '../../models/auth.models';

@Component({
  selector: 'app-user',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './user.component.html',
  styleUrl: './user.component.css'
})
export class UserComponent implements OnInit {

  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);
  private readonly cdr = inject(ChangeDetectorRef);

  user: UserProfile | null = null;
  token = '';

  isLoading = true;
  isCopying = false;

  errorMessage = '';
  infoMessage = '';

  ngOnInit(): void {

    this.token =
      this.authService.getToken() ?? '';

    if (!this.authService.isAuthenticated()) {
      this.router.navigate(['/']);
      return;
    }

    this.loadProfile();
  }

  loadProfile(): void {

    this.isLoading = true;

    this.authService.getProfile().subscribe({

      next: (profile) => {

        if (!profile) {

          this.errorMessage =
            'La respuesta del perfil está vacía.';

          this.isLoading = false;

          this.cdr.markForCheck();

          return;
        }

        this.user = profile;

        this.errorMessage = '';

        this.isLoading = false;

        this.cdr.markForCheck();
      },

      error: (err) => {

        this.isLoading = false;

        if (err?.status === 401) {

          this.authService.logout();

          this.router.navigate(['/']);

          return;
        }

        this.errorMessage =
          err?.error?.message ??
          err?.message ??
          'No se pudo cargar la información del perfil.';

        this.cdr.markForCheck();
      }
    });
  }

  logout(): void {

    this.authService.logout();

    this.router.navigate(['/']);
  }

  async copyToken(): Promise<void> {

    if (!this.token) {
      return;
    }

    try {

      await navigator.clipboard.writeText(
        this.token
      );

      this.infoMessage = 'Token copiado';
      this.isCopying = true;

      this.cdr.markForCheck();

      setTimeout(() => {

        this.infoMessage = '';

        this.isCopying = false;

        this.cdr.markForCheck();

      }, 1500);

    } catch {

      this.infoMessage =
        'No se pudo copiar el token';

      this.cdr.markForCheck();
    }
  }
}
