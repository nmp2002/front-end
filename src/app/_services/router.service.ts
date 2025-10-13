// services/router-history.service.ts
import { Injectable } from '@angular/core';
import { Router } from '@angular/router';

@Injectable({ providedIn: 'root' })
export class RouterService {
  private history: string[] = ['/'];

  constructor(private router: Router) {}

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
    console.log('history:', this.history);
  }

  // Helper để build url có query param
  private buildUrl(url: string, params?: any): string {
    if (!params) return url;
    const query = new URLSearchParams(params).toString();
    return `${url}?${query}`;
  }
}
