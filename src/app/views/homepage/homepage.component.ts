
import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ModuleService } from 'src/app/_services/module.service';
import { RouterService } from 'src/app/_services/router.service';
import { TokenStorageService } from 'src/app/_services/token-storage.service';

interface Module {
  name: string;
  icon: string;
  url: string;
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

  constructor(private router: RouterService, private moduleService: ModuleService, private tokenStorage: TokenStorageService) {}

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
        this.modules = data.map((menu: any) => {

          return {
            name: menu.name,
            icon: menu.icon || '',
            url: menu.url || '',
            code: menu.code,
            disabled: this.tokenStorage.isDisabledModule(menu.code)
          } as Module;
        });
        console.log('[modules]', this.modules);
      },
      error: (err) => {
        console.error('Error loading modules from API', err);
        this.modules = [];
      }
    });
  }

  navigate(url: string) {
    // const targetModule = this.modules.find(m => m.url === url);
    // if (targetModule && !targetModule.disabled) {
      // Điều hướng theo yêu cầu: origin + url
      const full = (url.startsWith('/') ? url : '/' + url);
      this.router.go(full);
      // window.location.href = full;
    // } else {
    //   console.warn('Bạn không có quyền truy cập module này.');
    // }
  }
}
