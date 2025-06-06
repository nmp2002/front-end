import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';

interface Module {
  name: string;
  icon: string;
  route: string;
  disabled: boolean;
}

@Component({
  selector: 'app-homepage',
  templateUrl: './homepage.component.html',
  styleUrls: ['./homepage.component.scss']
})
export class HomepageComponent implements OnInit {

  modules: Module[] = [];

  constructor(private router: Router) {}

  ngOnInit(): void {
    this.loadModulesFromSession();
    console.log('Modules loaded from session:', this.modules);
  }

  loadModulesFromSession() {
    try {
      const authUserStr = sessionStorage.getItem('auth-user');
      if (!authUserStr) {
        this.modules = [];
        return;
      }

      const authUser = JSON.parse(authUserStr);
      const lstMenuTree = authUser.lstMenuTree || [];

      // Map lstMenuTree thành modules dạng mình cần
      this.modules = lstMenuTree.map((menu: any) => ({
        name: menu.name,
        icon: menu.iconComponent?.name || '',  // icon lấy từ iconComponent.name
        route: menu.url.startsWith('/') ? menu.url : '/' + menu.url,  // chuẩn hóa url route
        disabled: !!menu.disabled // ép kiểu boolean cho chắc chắn
      }));

    } catch (error) {
      console.error('Error parsing auth-user from sessionStorage', error);
      this.modules = [];
    }
  }

  navigate(route: string) {
    const targetModule = this.modules.find(m => m.route === route);
    if (targetModule && !targetModule.disabled) {
      this.router.navigate([route]);
    } else {
      console.warn('Bạn không có quyền truy cập module này.');
    }
  }
}
