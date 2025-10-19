// services/router-history.service.ts
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';


@Injectable({ providedIn: 'root' })
export class RouterService {
  private history: string[] = ['/']; // khởi tạo với trang chủ

  constructor(private router: Router) {
    this.push(window.location.pathname);
    this.histories();

  }
  // Lấy url hiện tại
  current(): string | undefined {
    return this.history[this.history.length - 1];
  }

  // Lấy url trước đó
  previous(): string | undefined {
    return this.history[this.history.length - 2];
  }

  //navigate như bình thường, ko lưu history
  navigate(url: string, params?: any): void {
    if (params) {
      this.router.navigate([url], { queryParams: params });
    } else {
      this.router.navigateByUrl(url);
    }
  }

  // Điều hướng tới url và tự lưu vào history
  go(url: string, params?: any): void {
    if (params) {
      this.router.navigate([url], { queryParams: params });
    } else {
      this.router.navigateByUrl(url);
    }
    this.history.push(this.buildUrl(url, params));
    this.histories();
  }
  pop(): void {
    this.history.pop();
  }
  push(url: string): void {
    this.history.push(url);
  }
  histories(): void {
    console.log('history:', this.history);
  }
  // Quay lại url trước đó
  back(): void {
    if (this.previous()) {
      this.router.navigateByUrl(this.previous()!);
      this.history.pop();
    } else {
      this.router.navigateByUrl('/'); // fallback về trang chủ
    }
    this.histories();
  }

  // Helper để build url có query param
  private buildUrl(url: string, params?: any): string {
    if (!params) return url;
    const query = new URLSearchParams(params).toString();
    return `${url}?${query}`;
  }
}
