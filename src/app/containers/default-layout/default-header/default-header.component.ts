import { Component, Input, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { ClassToggleService, HeaderComponent } from '@coreui/angular';
import { TokenStorageService } from '../../../_services/token-storage.service';
import { UserChangePassComponent } from '../../../views/system/user/user-change-pass/user-change-pass.component';
import { MatDialog } from '@angular/material/dialog';
import { TranslateService } from '@ngx-translate/core';
@Component({
  selector: 'app-default-header',
  templateUrl: './default-header.component.html',
  styleUrls: ['./default-header.component.scss'],

})
export class DefaultHeaderComponent extends HeaderComponent implements OnInit {

  @Input() sidebarId: string = "sidebar";

  urlAvatar: any;
  isAvatar = false;
  isAvatarDefault = false;

  constructor(private classToggler: ClassToggleService,
    private tokenStorage: TokenStorageService,
    private translate: TranslateService,
    public dialog: MatDialog, private router: Router) {
    super();
  }

  ngOnInit(): void {
    this.urlAvatar = this.tokenStorage.getAvartarByUser();
    if (this.urlAvatar != null && this.urlAvatar != undefined && this.urlAvatar != '') {
      this.isAvatar = true;
    } else {
      this.isAvatarDefault = true;
    }
  }

  logOut(): void {
    this.tokenStorage.signOut();
    this.router.navigate(['/login']);
  }
  switchLanguage(lang: string) {
  this.translate.use(lang);
  localStorage.setItem('lang', lang); // Lưu vào localStorage nếu cần
}
  changePassword(): void {
    let data = {
      userId: this.tokenStorage.getUser().id,
      isAdminReset: false
    }
    const dialogRef = this.dialog.open(UserChangePassComponent, {
      data: data,
      width: '50%'
    });
  }
}
