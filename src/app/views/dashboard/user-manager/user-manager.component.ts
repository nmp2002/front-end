import { Component, Input, OnInit, ViewEncapsulation } from '@angular/core';
import { TblRolesService } from 'src/app/_services/roles.service';
import { ModuleService } from 'src/app/_services/module.service';
import { TblForms } from 'src/app/model/tblForms';
import { UsersService } from 'src/app/_services/users.service';

@Component({
  selector: 'app-user-manager',
  templateUrl: './user-manager.component.html',
  styleUrls: ['./user-manager.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
})
export class UserManagerComponent implements OnInit {
  @Input() isVisible: boolean = false;

  userList = [{ username: 'admin', fullname: 'Quan Tri', note: '' }];
  newUser = {
    username: '',
    password: '',
    confirmPassword: '',
    fullname: '',
    lastName: '',
    email: '',
    tel: '',
    note: '',
    roleId: undefined,
  };

  permissionList: any[] = [];
  functionList: any[] = [];

  constructor(
    private tblRolesService: TblRolesService,
    private moduleService: ModuleService,
    private usersService: UsersService
  ) {}

  ngOnInit(): void {
    this.tblRolesService.findAll().subscribe((roles: any[]) => {
      this.permissionList = roles;
    });

    this.moduleService.getAllModules().subscribe((modules: any[]) => {
      const treeData: any[] = [];

      modules.forEach((module: any) => {
        const moduleObj = {
          id: `module-${module.id}`,
          parentId: null,
          code: module.code,
          name: module.name,
          type: 'module',
        };
        treeData.push(moduleObj);

        this.moduleService
          .getFormByModuleId(module.id)
          .subscribe((result: any) => {
            const forms = Array.isArray(result) ? result : result.data;
            if (Array.isArray(forms)) {
              forms.forEach((form: any) => {
                treeData.push({
                  id: `form-${form.id}`,
                  parentId: `module-${module.id}`,
                  code: form.code,
                  name: form.name,
                  type: 'form',
                });
              });
            }

            // Cập nhật lại functionList mỗi lần có dữ liệu mới
            this.functionList = [...treeData];
          });
      });
    });
  }

  onClose() {
    this.isVisible = false;
  }
  createNewUser() {
    if (!this.newUser.username || !this.newUser.password) {
      alert('Vui lòng nhập tên đăng nhập và mật khẩu!');
      return;
    }
    if (this.newUser.password !== this.newUser.confirmPassword) {
      alert('Mật khẩu nhập lại không khớp!');
      return;
    }
    this.usersService
      .createUser({
        username: this.newUser.username,
        password: this.newUser.password,
        roleId: this.newUser.roleId,
      })
      .subscribe({
        next: (res) => {
          console.log('giá trị roleId', this.newUser.roleId);

          // Reset form hoặc load lại danh sách user nếu cần
          this.newUser = {
            username: '',
            password: '',
            confirmPassword: '',
            fullname: '',
            lastName: '',
            email: '',
            tel: '',
            note: '',
            roleId: undefined,
          };
        },
        error: (err) => {
          alert('Tạo tài khoản thất bại!');
        },
      });
  }
  onPermissionRowClick(event: any): void {
    console.log('Permission row clicked:', event.data); // Xem giá trị thực tế
    this.newUser.roleId = event.data.id ?? event.data.code;
  }
  onPermissionCellChanged(event: any): void {
    // Nếu tick vào cột boolean thì gán roleId
    if (event.column.dataField === 'selected' && event.value === true) {
      this.newUser.roleId = event.data.id ?? event.data.code;
    } else if (event.column.dataField === 'selected' && event.value === false) {
      this.newUser.roleId = undefined;
    }
    console.log('giá trị roleId', this.newUser.roleId);
  }
  onPermissionSelectionChanged(event: any): void {
    // Nếu có chọn, chỉ tick duy nhất dòng được chọn
    if (event.selectedRowsData && event.selectedRowsData.length > 0) {
      this.permissionList.forEach((item) => (item.selected = false));
      const selected = event.selectedRowsData[0];
      selected.selected = true;
      this.newUser.roleId = selected.id ?? selected.code;
      console.log('roleId được chọn:', this.newUser.roleId);
    } else {
      this.permissionList.forEach((item) => (item.selected = false));
      this.newUser.roleId = undefined;
      console.log('roleId bị xóa:', this.newUser.roleId);
    }
  }

  // Khi tick vào checkbox, chỉ cho phép một dòng được tick
  onPermissionCellValueChanged(event: any): void {
    if (event.column && event.column.dataField === 'selected') {
      if (event.value === true) {
        this.permissionList.forEach((item) => (item.selected = false));
        event.data.selected = true;
      } else {
        event.data.selected = false;
      }
    }
  }
  onPermissionRowPrepared(e: any) {
    if (e.rowType === 'data' && e.data.selected) {
      e.rowElement.classList.add('highlight-row');
    }
  }
  // Tô đậm dòng được tick chọn quyền
  setPermissionRowClass = (row: any) => {
    return row && row.selected ? 'highlight-row' : '';
  };
}
