import { Injectable } from '@angular/core';
import { CanActivate, Router } from '@angular/router';
import { AuthService } from './auth.service';

@Injectable({ providedIn: 'root' })
export class AuthGuardService implements CanActivate {
  constructor(public auth: AuthService, public router: Router) {}

  canActivate(): boolean {
    if (!this.auth.isAuthenticated()) {
      this.router.navigate(['login']);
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
