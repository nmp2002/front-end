// services/router-history.service.ts
import { Injectable } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';


@Injectable({ providedIn: 'root' })
export class RouterService {
  private history: string[] = [];

  constructor(private router: Router) {
    this.router.events.subscribe((event) => {
      if (event instanceof NavigationEnd) {
        // Chỉ push nếu url khác với url hiện tại (tránh duplicate)
        if (this.history[this.history.length - 1] !== event.urlAfterRedirects) {
          this.history.push(event.urlAfterRedirects);
        }
        // console.log('Current History Stack:', this.history);
      }
    });
  }

  // Lấy url hiện tại
  current(): string | undefined {
    return this.history[this.history.length - 1];
  }

  // Lấy url trước đó
  previous(): string | undefined {
    if (this.history.length >= 2) {
      return this.history[this.history.length - 2];
    }
    return undefined;
  }

  //navigate như bình thường wrapper
  navigate(url: string, params?: any): void {
    if (params) {
      this.router.navigate([url], { queryParams: params });
    } else {
      this.router.navigateByUrl(url);
    }
  }

  // Phương thức go cũ, giờ chỉ cần gọi navigate vì subscription sẽ tự push history
  go(url: string, params?: any): void {
    this.navigate(url, params);
  }

  push(url: string): void {
    this.history.push(url);
  }

  // Quay lại url trước đó
  back(): void {
    if (this.history.length > 1) {
      this.history.pop(); // Remove current
      const previousUrl = this.history[this.history.length - 1]; // Get previous (now current)

      this.history.pop(); // Remove "current" from our stack because we are leaving it.
      // Wait, if navigate triggers NavigationEnd, it will push the target. 
      // So if we pop 'B', then navigate 'A', NavigationEnd pushes 'A'. Stack: A -> A. Duplicate check handles it? 
      // If Stack: A, B. Pop B -> A. Navigate A. NavEnd A. Check A!=A? false. Stack A.
      // Seems correct.

      this.router.navigateByUrl(previousUrl);
    } else {
      this.router.navigateByUrl('/'); // fallback về trang chủ
    }
  }
}
