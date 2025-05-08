import { Component, HostListener, OnInit } from '@angular/core';
import { NotificationService } from '../../_services/notification.service';
import { TokenStorageService } from '../../_services/token-storage.service';
import { navItems } from './_nav';
import { UserIdleService } from 'angular-user-idle';
import { AuthService } from '../../_services/auth.service';
import { NavigationEnd, Router } from '@angular/router';
import { filter } from 'rxjs';

@Component({
  selector: 'app-dashboard',
  templateUrl: './default-layout.component.html',
})
export class DefaultLayoutComponent implements OnInit {

  isShowNotification = false;
  isExpiredSession = false;
  notificationContent = '';
  public navItems = navItems;
  isShowHeader = true;
  public perfectScrollbarConfig = {
    suppressScrollX: true
  };
  constructor(private tokenStorage: TokenStorageService,
    private notificationService: NotificationService,
    private authService: AuthService,
    private userIdle: UserIdleService,  private router: Router) { }

    ngOnInit(): void {
      this.loadDataControl();
      var navItemsValue = this.tokenStorage.getListMenuTree();
      this.navItems = navItemsValue != null && navItemsValue != undefined ? navItemsValue : [];

      // Lắng nghe sự kiện NavigationEnd để cập nhật isShowHeader khi thay đổi URL
      this.router.events.pipe(
        filter(event => event instanceof NavigationEnd) // Chỉ lắng nghe sự kiện NavigationEnd
      ).subscribe(() => {
        this.checkHeaderVisibility();
      });

      // Kiểm tra khi lần đầu load
      this.checkHeaderVisibility();
    }

    // Hàm kiểm tra trang hiện tại và quyết định hiển thị header
    checkHeaderVisibility() {
      if (this.router.url === '/homepage') {
        this.isShowHeader = true; // Hiển thị header cho trang homepage
      } else {
        this.isShowHeader = false; // Ẩn header cho các trang khác
      }
    }

  loadDataControl() {
    // this.notificationService.getNotification().subscribe((data) => {
    //   if (data != null && data != undefined) {
    //     if (data.content != null && data.content != undefined && data.content.trim() != '') {
    //       this.isShowNotification = true;
    //       this.notificationContent = data.content;
    //     }
    //   }
    // });
  }

  // catchTimoutInActivity() {
  //   this.userIdle.resetTimer();
  //   this.userIdle.startWatching();
  //   // Show ra console dem timeout / dong lai de ko viet log nhieu
  //   // this.userIdle.onTimerStart().subscribe(count => console.log(count));
  //   this.userIdle.onTimeout().subscribe(() => {
  //     this.userIdle.resetTimer();
  //     this.userIdle.stopTimer();
  //     if (!this.isExpiredSession) {
  //       this.authService.logOut();
  //       this.isExpiredSession = true;
  //     }
  //   });
  // }

  // @HostListener('window:mousemove') refreshUserState() {
  //   this.userIdle.stopTimer();
  // }
}
