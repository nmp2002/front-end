import { Component } from '@angular/core';
import { Router } from '@angular/router';

@Component({
  selector: 'app-homepage',
  templateUrl: './homepage.component.html',
  styleUrls: ['./homepage.component.scss']
})
export class HomepageComponent {
  constructor(private router: Router) {}
  modules = [
    { name: 'Quản lý tiền sảnh',   icon: 'event',route: '/dashboard' },
    { name: 'Quản lý kinh doanh', icon: 'home' },
    { name: 'Quản lý buồng phòng', icon: 'check' },
    { name: 'Quản lý thu ngân', icon: 'group' },
    { name: 'Quản lý nhà hàng', icon: 'restaurant' },
    { name: 'Quản lý quầy bar', icon: 'user' },
    { name: 'Quản lý báo cáo', icon: 'briefcase' },
    { name: 'Quản lý kho tổng', icon: 'money' },
    { name: 'Thiết đặt hệ thống', icon: 'box' },
    { name: 'Project', icon: 'tasks' },
    // ... thêm các module khác
  ];
  navigate(route: string) {
    this.router.navigate([route]);
  }
}
