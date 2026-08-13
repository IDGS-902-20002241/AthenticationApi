import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../services/auth.service';
import { LoginRequest, RegisterRequest } from '../../models/auth.models';

@Component({
  selector: 'app-landing',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './landing.component.html',
  styleUrl: './landing.component.css'
})
export class LandingComponent {
  private readonly fb = inject(FormBuilder);
  private readonly authService = inject(AuthService);
  private readonly router = inject(Router);

  showRegisterModal = false;
  showLoginModal = false;
  registerSubmitting = false;
  loginSubmitting = false;
  registerMessage = '';
  loginMessage = '';
  registerSuccessMessage = '';
  loginErrorMessage = '';
  registerNombreServerError = '';
  registerEmailServerError = '';
  registerPasswordServerError = '';

  registerForm: FormGroup = this.fb.group({
    nombreCompleto: ['', [Validators.required, Validators.minLength(3)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8), this.passwordStrengthValidator]]
  });

  loginForm: FormGroup = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required]]
  });

  get registerNombre() {
    return this.registerForm.get('nombreCompleto');
  }

  get registerEmail() {
    return this.registerForm.get('email');
  }

  get registerPassword() {
    return this.registerForm.get('password');
  }

  get loginEmail() {
    return this.loginForm.get('email');
  }

  get loginPassword() {
    return this.loginForm.get('password');
  }

  openRegisterModal(): void {
    this.resetRegisterState();
    this.showRegisterModal = true;
  }

  closeRegisterModal(): void {
    this.showRegisterModal = false;
    this.registerForm.reset();
    this.registerMessage = '';
    this.registerSuccessMessage = '';
  }

  openLoginModal(): void {
    this.resetLoginState();
    this.showLoginModal = true;
  }

  closeLoginModal(): void {
    this.showLoginModal = false;
    this.loginForm.reset();
    this.loginMessage = '';
    this.loginErrorMessage = '';
  }

  register(): void {
    this.registerForm.markAllAsTouched();
    this.registerNombreServerError = '';
    this.registerEmailServerError = '';
    this.registerPasswordServerError = '';

    if (this.registerForm.invalid) {
      this.registerMessage = 'Completa correctamente todos los campos.';
      return;
    }

    const payload: RegisterRequest = this.registerForm.value;
    this.registerSubmitting = true;
    this.registerMessage = '';
    this.registerSuccessMessage = '';

    this.authService.register(payload).subscribe({
      next: () => {
        this.registerSuccessMessage = 'Cuenta creada correctamente';
        this.registerSubmitting = false;
        this.registerForm.reset();
        setTimeout(() => {
          this.closeRegisterModal();
        }, 1200);
      },
      error: (err) => {
        this.registerSubmitting = false;

        const backendMessage = this.formatApiError(err);

        if (err?.status === 409 || err?.status === 400) {
          const isPasswordError = backendMessage.toLowerCase().includes('contraseña');

          this.registerEmailServerError = isPasswordError ? '' : (backendMessage || 'El usuario ya existe o los datos no son válidos.');
          this.registerPasswordServerError = isPasswordError ? (backendMessage || 'La contraseña no cumple con los requisitos.') : '';

          if (isPasswordError) {
            this.registerForm.get('password')?.markAsTouched();
            this.registerForm.get('password')?.setErrors({ server: true });
            this.registerForm.updateValueAndValidity();
          }

          return;
        }

        if (err?.status === 0) {
          this.registerPasswordServerError = 'No fue posible conectar con el servidor.';
          this.registerForm.get('password')?.markAsTouched();
          this.registerForm.updateValueAndValidity();
          return;
        }

        this.registerPasswordServerError = backendMessage || 'No se pudo crear la cuenta. Intenta nuevamente.';
        this.registerForm.get('password')?.markAsTouched();
        this.registerForm.get('password')?.setErrors({ server: true });
        this.registerForm.updateValueAndValidity();
      }
    });
  }

  login(): void {
    this.loginForm.markAllAsTouched();

    if (this.loginForm.invalid) {
      this.loginMessage = 'Ingresa un correo y contraseña válidos.';
      return;
    }

    const payload: LoginRequest = this.loginForm.value;
    this.loginSubmitting = true;
    this.loginMessage = '';
    this.loginErrorMessage = '';

    this.authService.login(payload).subscribe({
      next: () => {
        this.loginSubmitting = false;
        this.router.navigate(['/usuario']);
      },
      error: (err) => {
        this.loginSubmitting = false;

        if (err?.status === 401) {
          this.loginErrorMessage = 'Correo electrónico o contraseña incorrectos';
          return;
        }

        if (err?.status === 0) {
          this.loginErrorMessage = 'No fue posible conectar con el servidor';
          return;
        }

        this.loginErrorMessage = 'No se pudo iniciar sesión. Intenta nuevamente.';
      }
    });
  }

  private passwordStrengthValidator(control: AbstractControl): ValidationErrors | null {
    const value = (control.value ?? '').toString();

    if (!value) {
      return null;
    }

    if (value.length < 8) {
      return { minlength: true };
    }

    if (!/[A-Z]/.test(value)) {
      return { uppercase: true };
    }

    if (!/\d/.test(value)) {
      return { number: true };
    }

    if (!/[^A-Za-z0-9]/.test(value)) {
      return { special: true };
    }

    return null;
  }

  private resetRegisterState(): void {
    this.registerMessage = '';
    this.registerSuccessMessage = '';
    this.registerNombreServerError = '';
    this.registerEmailServerError = '';
    this.registerPasswordServerError = '';
    this.registerSubmitting = false;
  }

  private resetLoginState(): void {
    this.loginMessage = '';
    this.loginErrorMessage = '';
    this.loginSubmitting = false;
  }

  private formatApiError(err: any): string {
    const errorPayload = err?.error;

    if (!errorPayload) {
      return '';
    }

    let messages: string[] = [];

    if (Array.isArray(errorPayload)) {
      messages = errorPayload;
    } else if (typeof errorPayload === 'string') {
      messages = [errorPayload];
    } else if (Array.isArray(errorPayload?.errors)) {
      messages = errorPayload.errors;
    } else if (Array.isArray(errorPayload?.password)) {
      messages = errorPayload.password;
    } else if (typeof errorPayload?.message === 'string') {
      messages = [errorPayload.message];
    } else if (typeof errorPayload?.title === 'string') {
      messages = [errorPayload.title];
    }

    if (!messages.length) {
      return '';
    }

    const translated = messages.map((message) => this.translatePasswordError(message)).filter(Boolean);
    return translated.join(' ');
  }

  private translatePasswordError(message: string): string {
    const text = message.toLowerCase();

    if (text.includes('at least one non alphanumeric')) {
      return 'La contraseña debe incluir al menos un carácter especial.';
    }

    if (text.includes('at least one lowercase')) {
      return 'La contraseña debe incluir al menos una minúscula.';
    }

    if (text.includes('at least one uppercase')) {
      return 'La contraseña debe incluir al menos una mayúscula.';
    }

    if (text.includes('at least one digit')) {
      return 'La contraseña debe incluir al menos un número.';
    }

    if (text.includes('length')) {
      return 'La contraseña debe tener al menos 8 caracteres.';
    }

    return message;
  }
}
