import { Injectable } from '@angular/core';
import { CanActivate } from '@angular/router';
import { AuthService } from './auth.service';
import { RouterService } from './router.service';

@Injectable({ providedIn: 'root' })
export class AuthGuardService implements CanActivate {
  constructor(public auth: AuthService, public router: RouterService) {}

  canActivate(): boolean {
    if (!this.auth.isAuthenticated()) {
      this.router.navigate('login');
      console.log('Chưa đăng nhập hoặc token hết hạn, chuyển đến trang đăng nhập');
      return false;
    }
    console.log('Đã đăng nhập, cho phép truy cập route');
    return true;
  }

  canActivateChild(): boolean {
    return this.canActivate();
  }
}
