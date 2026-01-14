import { Component, OnInit, Inject } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../_services/auth.service';
import { TokenStorageService } from '../../_services/token-storage.service';
import { TranslateService } from '@ngx-translate/core';

@Component({
  selector: 'app-login',
  templateUrl: './login.component.html',
  styleUrls: ['./login.component.scss'],
})
export class LoginComponent implements OnInit {
  currentLang = 'vi';
  form: any = {
    username: null,
    password: null,
  };
  isLoggedIn = false;
  isLoginFailed = false;
  errorMessage = '';
  roles: string[] = [];

  constructor(
    private authService: AuthService,
    private tokenStorage: TokenStorageService,
    private translate: TranslateService,
    private router: Router
  ) {
    translate.addLangs(['vi', 'en']);
    translate.setDefaultLang('vi');

    const browserLang = translate.getBrowserLang() || 'vi';
    this.currentLang = ['vi', 'en'].includes(browserLang) ? browserLang : 'vi';
    translate.use(this.currentLang);
  }

  ngOnInit(): void {
    if (this.authService.isAuthenticated()) {
      this.isLoggedIn = true;
      this.reloadPage();
    }
  }

  onSubmit(): void {
    const { username, password } = this.form;
    this.authService.login(username, password, this.currentLang).subscribe({
      next: (data) => {
        this.tokenStorage.saveToken(data.accessToken);
        this.tokenStorage.saveUser(data);
        this.isLoginFailed = false;
        this.isLoggedIn = true;
        this.roles = this.tokenStorage.getUser().roles;
        this.reloadPage();
      },
      error: (err) => {
        console.log(err);
        this.errorMessage =
          err.status === 0
            ? 'Mất kết nối với máy chủ, vui lòng liên hệ admin'
            : err.error.message;
        this.isLoginFailed = true;
      },
    });
  }

  switchLanguage(lang: string) {
    this.translate.use(lang);
    this.currentLang = lang;
    this.isLoginFailed = false; // ẩn thông báo lỗi khi đổi ngôn ngữ
  }

  reloadPage(): void {
    this.router.navigate(['/homepage']);
  }
  redirectToHome(): void {
    this.router.navigate(['/homepage']); // Chuyển hướng về trang chủ
  }
}
