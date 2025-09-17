import { Component, Input, OnInit, ViewEncapsulation } from '@angular/core';
import Swal from 'sweetalert2';
import { TblRolesService } from 'src/app/_services/roles.service';
import { ModuleService } from 'src/app/_services/module.service';
import { TblForms } from 'src/app/model/tblForms';
import { UsersService } from 'src/app/_services/users.service';
import { log } from 'console';

@Component({
  selector: 'app-user-manager',
  templateUrl: './user-manager.component.html',
  styleUrls: ['./user-manager.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
})
export class UserManagerComponent implements OnInit {
  @Input() isVisible: boolean = false;
  selectedModuleIds: number[] = [];
  selectedFormCodes: string[] = [];
  selectedTreeKeys: any[] = [];
  userList: any[] = [];
  newUser = {
    username: '',
    password: '',
    confirmPassword: '',
    firstName: '',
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
    // Lấy danh sách user kèm role cho data-grid
    this.usersService.getAllUsersWithRoles().subscribe((data: any[]) => {
      this.userList = data.map(item => ({
        username: item.userInfo?.userName ?? '',
        firstName: item.userInfo?.userfirstName ?? '',
        note: item.roleInfo?.name ?? ''
      }));
      console.log('userList:', this.userList);
    });
    console.log('userList:', this.userList);
    // Nếu dùng API trả về [[role, moduleRole], ...]
    this.tblRolesService.findAllWithModule().subscribe((data: any[]) => {
      const roleMap: { [roleId: number]: any } = {};
      data.forEach((item) => {
        const role = item[0];
        const moduleRole = item[1];
        if (!roleMap[role.id]) {
          roleMap[role.id] = { ...role, Chọn: false, moduleRoles: [] };
        }
        if (moduleRole) {
          roleMap[role.id].moduleRoles.push(moduleRole);
        }
      });
      this.permissionList = Object.values(roleMap);
      console.log('permissionList:', this.permissionList);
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
      this.permissionList.forEach((item) => {
        item.selected = false;
        item['Chọn'] = false;
      });
      const selected = event.selectedRowsData[0];
      selected.selected = true;
      selected['Chọn'] = true;
      this.newUser.roleId = selected.id ?? selected.code;
      console.log('roleId được chọn:', this.newUser.roleId);

      // Tick tất cả module và form mà role đó có quyền
      const selectedModuleIds: number[] = [];
      const selectedFormCodes: string[] = [];
      const selectedTreeKeys: string[] = [];
      if (selected.moduleRoles && Array.isArray(selected.moduleRoles)) {
        selected.moduleRoles.forEach((moduleRole: any) => {
          if (moduleRole.moduleId) {
            selectedModuleIds.push(moduleRole.moduleId);
            selectedTreeKeys.push(`module-${moduleRole.moduleId}`);
            if (moduleRole.allowFormCode) {
              const formCodes = moduleRole.allowFormCode.split(',');
              this.functionList.forEach((item) => {
                if (
                  item.type === 'form' &&
                  item.parentId === `module-${moduleRole.moduleId}` &&
                  formCodes.includes(item.code)
                ) {
                  selectedFormCodes.push(item.code);
                  selectedTreeKeys.push(item.id);
                }
              });
            }
          }
        });
      }
      this.selectedModuleIds = selectedModuleIds;
      this.selectedFormCodes = selectedFormCodes;
      this.selectedTreeKeys = selectedTreeKeys;
    } else {
      this.permissionList.forEach((item) => {
        item.selected = false;
        item['Chọn'] = false;
      });
      this.newUser.roleId = undefined;
      this.selectedTreeKeys = [];
      console.log('roleId bị xóa:', this.newUser.roleId);
    }
  }
  onTreeSelectionChanged(event: any) {
    const selectedNodes = event.selectedRowsData;
    console.log('selectedNodes:', selectedNodes);
    this.selectedModuleIds = selectedNodes
      .filter((node: any) => node.type === 'module')
      .map((node: any) => {
        if (typeof node.id === 'string' && node.id.startsWith('module-')) {
          return Number(node.id.replace('module-', ''));
        }
        return node.id;
      });
    this.selectedFormCodes = selectedNodes
      .filter((node: any) => node.type === 'form')
      .map((node: any) => node.code);
    console.log('selectedFormCodes:', this.selectedFormCodes);
  }
  updateUserAndRole() {
    console.log('[updateUserAndRole] called, newUser:', this.newUser);
    // Chỉ cập nhật quyền cho user đã chọn, không kiểm tra tài khoản/mật khẩu
    if (!this.newUser.roleId) {
      Swal.fire({ icon: 'warning', title: 'Thiếu quyền', text: 'Vui lòng chọn quyền để cập nhật!' });
      return;
    }
    this.updateModuleRolesForRole(this.newUser.roleId);
  }

  // Hàm riêng cho nút 'Nhập mới' (tạo user mới)
  createNewUser() {
    console.log('[createNewUser] called, newUser:', this.newUser);
    if (!this.newUser.username || !this.newUser.password) {
      Swal.fire({ icon: 'warning', title: 'Thiếu thông tin', text: 'Vui lòng nhập tên đăng nhập và mật khẩu!' });
      return;
    }
    if (this.newUser.password !== this.newUser.confirmPassword) {
      Swal.fire({ icon: 'error', title: 'Mật khẩu không khớp', text: 'Mật khẩu nhập lại không khớp!' });
      return;
    }
    if (!this.newUser.roleId) {
      Swal.fire({ icon: 'warning', title: 'Thiếu quyền', text: 'Vui lòng chọn quyền cho user!' });
      return;
    }
    this.usersService
      .createUser({
        username: this.newUser.username,
        password: this.newUser.password,
        roleId: this.newUser.roleId,
        firstName: this.newUser.firstName,
        lastName: this.newUser.lastName,
        email: this.newUser.email,
        tel: this.newUser.tel,
        note: this.newUser.note
      })
      .subscribe({
        next: (res) => {
          Swal.fire({ icon: 'success', title: 'Thành công', text: 'Tạo tài khoản thành công!' });
          // Sau khi tạo user, cập nhật quyền cho role
          this.updateModuleRolesForRole(this.newUser.roleId);
          this.newUser = {
            username: '',
            password: '',
            confirmPassword: '',
            firstName: '',
            lastName: '',
            email: '',
            tel: '',
            note: '',
            roleId: undefined,
          };
        },
        error: (err) => {
          Swal.fire({ icon: 'error', title: 'Thất bại', text: 'Tạo tài khoản thất bại!' });
        },
      });
  }

  updateModuleRolesForRole(roleId: any) {
    Swal.fire({
      icon: 'info',
      title: 'Đang gửi quyền',
      text: `[updateModuleRolesForRole] roleId: ${roleId}, moduleIds: ${this.selectedModuleIds.join(',')}, formCodes: ${this.selectedFormCodes.join(',')}`
    });
    console.log('[updateModuleRolesForRole] called, roleId:', roleId, 'selectedModuleIds:', this.selectedModuleIds, 'selectedFormCodes:', this.selectedFormCodes);
  this.selectedModuleIds.forEach((moduleId) => {
      // Chỉ lấy formCode thuộc moduleId hiện tại
      const formCodesOfModule = this.functionList
        .filter(
          (item) =>
            item.type === 'form' &&
            item.parentId === `module-${moduleId}`
        )
        .map((item) => item.code);

      // Chỉ lấy formCode được chọn thuộc module này
      const allowFormCodes = formCodesOfModule.filter(code => this.selectedFormCodes.includes(code));

      // Nếu không tick form nào, lấy tất cả form thuộc module đó
      const finalFormCodes = allowFormCodes.length > 0 ? allowFormCodes : formCodesOfModule;

      const moduleRole = {
        moduleId: moduleId,
        rolesId: roleId,
        allowFormCode: finalFormCodes.join(','),
      };
      console.log('Gửi moduleRole:', moduleRole, 'moduleId:', moduleId, 'formCodes:', finalFormCodes);
      this.moduleService.updateModuleRole(moduleRole).subscribe({
        next: (res) => {
          Swal.fire({ icon: 'success', title: 'Thành công', text: 'Cập nhật quyền thành công!' });
        },
        error: (err) => {
          Swal.fire({ icon: 'error', title: 'Thất bại', text: 'Cập nhật quyền thất bại!' });
        },
      });
    });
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
   // ...existing code...
  onUserRowClick(event: any): void {
    const selectedUser = event.data;
    // Tìm role tương ứng trong permissionList
    const matchedRole = this.permissionList.find(role => role.code === selectedUser.note);
    if (matchedRole) {
      this.permissionList.forEach((item) => (item.selected = false));
      matchedRole.selected = true;
      this.newUser.roleId = matchedRole.id ?? matchedRole.code;
      this.onPermissionSelectionChanged({ selectedRowsData: [matchedRole] });
    } else {
      this.permissionList.forEach((item) => (item.selected = false));
      this.newUser.roleId = undefined;
      this.selectedTreeKeys = [];
      this.onPermissionSelectionChanged({ selectedRowsData: [] });
    }
  }
    getSelectedPermissionKeys(): any[] {
      if (this.newUser.roleId !== undefined && this.newUser.roleId !== null) {
        return this.permissionList
          .filter(item => item.id === this.newUser.roleId)
          .map(item => item.id);
      }
      return [];
    }
}
