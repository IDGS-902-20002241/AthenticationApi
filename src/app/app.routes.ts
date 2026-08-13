import { Routes } from '@angular/router';

import { LandingComponent } from './pages/landing/landing.component';
import { UserComponent } from './pages/user/user.component';
import { authGuard } from './guards/auth.guard';

export const routes: Routes = [
  {
    path: '',
    component: LandingComponent
  },
  {
    path: 'usuario',
    component: UserComponent,
    canActivate: [authGuard]
  },
  {
    path: '**',
    redirectTo: ''
  }
];
