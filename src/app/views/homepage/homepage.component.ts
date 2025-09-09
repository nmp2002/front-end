
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ModuleService } from 'src/app/_services/module.service';

interface Module {
  name: string;
  icon: string;
  route: string;
  disabled: boolean;
  code?: string;
}

@Component({
  selector: 'app-homepage',
  templateUrl: './homepage.component.html',
  styleUrls: ['./homepage.component.scss']
})
export class HomepageComponent implements OnInit {
  modules: Module[] = [];
  allowedModuleCodes: string[] = [];

  constructor(private router: Router, private moduleService: ModuleService) {}

  ngOnInit(): void {
    this.loadAllowedModules();
    this.loadModulesFromApi();
  }

  loadAllowedModules() {
    // Lấy danh sách code module được phép từ sessionStorage (auth-user)
    const authUser = sessionStorage.getItem('auth-user');
    if (authUser) {
      try {
        const userObj = JSON.parse(authUser);
        if (userObj.modules && Array.isArray(userObj.modules)) {
          this.allowedModuleCodes = userObj.modules.map((m: any) => m.code);
        }
      } catch (e) {
        this.allowedModuleCodes = [];
      }
    }
  }

  loadModulesFromApi() {
    this.moduleService.getAllModules().subscribe({
      next: (data: any[]) => {
        this.modules = data.map((menu: any) => ({
          name: menu.name,
          icon: menu.icon || '',
          route: menu.url?.startsWith('/') ? menu.url : '/' + (menu.url || ''),
          code: menu.code,
          disabled: !this.allowedModuleCodes.includes(menu.code)
        }));
      },
      error: (err) => {
        console.error('Error loading modules from API', err);
        this.modules = [];
      }
    });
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
