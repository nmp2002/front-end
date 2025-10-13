
import { Component, Input, OnInit, ViewEncapsulation } from '@angular/core';
import Swal from 'sweetalert2';
import { TblRolesService } from 'src/app/_services/roles.service';
import { TblRoleService } from 'src/app/_services/role.service';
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
  selectedFormCodesByModule: { [moduleId: number]: string[] } = {};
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
  private tblRoleService: TblRoleService,
    private moduleService: ModuleService,
    private usersService: UsersService
  ) {}

  ngOnInit(): void {
    // Lấy danh sách user kèm role cho data-grid
    this.usersService.getAllUsersWithRoles().subscribe((data: any[]) => {
      this.userList = data.map(item => ({
        username: item.userInfo?.userName ?? '',
        fullname: ((item.staffInfo?.firstName ?? '') + ' ' + (item.staffInfo?.lastName ?? '')).trim(),
        firstName: item.staffInfo?.firstName ?? '',
        lastName: item.staffInfo?.lastName ?? '',
        email: item.staffInfo?.email ?? '',
        tel: item.staffInfo?.phone ?? '',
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

  // Thêm một dòng quyền mới vào bảng "Thêm quyền"
  addPermissionRow(): void {
    const tempId = -Date.now(); // ID tạm âm để không trùng ID thật từ BE
    const newRole = {
      id: tempId,
      code: '',
      name: '',
      selected: true,
      Chọn: true,
      moduleRoles: [] as any[],
    } as any;
    // Bỏ tick các quyền cũ và chọn dòng mới để dễ chỉnh sửa
    (this.permissionList || []).forEach(i => { i.selected = false; i['Chọn'] = false; });
    // Clone mảng để kích hoạt change detection của Angular/DevExtreme
    this.permissionList = [...(this.permissionList || []), newRole];
    // Đặt roleId hiện tại theo dòng mới để grid highlight
    this.newUser.roleId = tempId as any;
  }

  // Lưu/ tạo role mới nếu có dòng mới được thêm
  saveNewRoleIfAny(): Promise<boolean> {
    return new Promise((resolve) => {
      const newRow = (this.permissionList || []).find(r => typeof r.id === 'number' && r.id < 0);
      if (!newRow) return resolve(true);
      const code = (newRow.code || '').trim();
      const name = (newRow.name || '').trim();
      const description = (newRow.description || '').trim();
      if (!code || !name) {
        Swal.fire({ icon: 'warning', title: 'Thiếu thông tin', text: 'Vui lòng nhập Mã quyền và Tên quyền!' });
        return resolve(false);
      }
      // Sử dụng TblRoleService (role/) có sẵn createOrUpdateRole
      const groupRoleId = 0; // tuỳ hệ thống, tạm để 0
      const status = 'A';
      this.tblRoleService.createOrUpdateRole(0, code, name, groupRoleId, status, description, false)
        .subscribe({
          next: (res) => {
            Swal.fire({ icon: 'success', title: 'Thành công', text: 'Tạo quyền mới thành công!' });
            // Reload lại danh sách quyền để lấy ID thật
            this.reloadPermissions();
            resolve(true);
          },
          error: (err) => {
            Swal.fire({ icon: 'error', title: 'Thất bại', text: 'Tạo quyền mới thất bại!' });
            resolve(false);
          }
        });
    });
  }

  private reloadPermissions(): void {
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
      this.enforceSinglePermissionChoice();
    });
  }

  // Handler cho nút Cập nhật: tạo quyền mới (nếu có) rồi mới cập nhật user/role
  onClickUpdate(): void {
    this.saveNewRoleIfAny().then(ok => {
      if (ok) this.updateUserAndRole();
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
    // Reset tất cả tick module và form trước khi chọn mới
    this.selectedModuleIds = [];
    this.selectedFormCodesByModule = {};
    this.selectedTreeKeys = [];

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

      // Tick đúng module và form của role đó
      const selectedModuleIds: number[] = [];
      const selectedFormCodesByModule: { [moduleId: number]: string[] } = {};
      const selectedTreeKeys: string[] = [];
      if (selected.moduleRoles && Array.isArray(selected.moduleRoles)) {
        selected.moduleRoles.forEach((moduleRole: any) => {
          if (moduleRole.moduleId && moduleRole.allowFormCode) {
            const formCodes = moduleRole.allowFormCode.split(',').filter((code: string) => !!code);
            if (formCodes.length > 0) {
              selectedModuleIds.push(moduleRole.moduleId);
              selectedFormCodesByModule[moduleRole.moduleId] = formCodes;
              selectedTreeKeys.push(`module-${moduleRole.moduleId}`);
              this.functionList.forEach((item) => {
                if (
                  item.type === 'form' &&
                  item.parentId === `module-${moduleRole.moduleId}` &&
                  formCodes.includes(item.code)
                ) {
                  selectedTreeKeys.push(item.id);
                }
              });
            }
          }
        });
      }
      this.selectedModuleIds = selectedModuleIds;
      this.selectedFormCodesByModule = selectedFormCodesByModule;
      this.selectedTreeKeys = selectedTreeKeys;
      this.enforceSinglePermissionChoice();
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
    // Lấy các form được tick
    const selectedFormNodes = selectedNodes.filter((node: any) => node.type === 'form');
    // Tạo selectedFormCodesByModule
    const selectedFormCodesByModule: { [moduleId: number]: string[] } = {};
    selectedFormNodes.forEach((node: any) => {
      if (typeof node.parentId === 'string' && node.parentId.startsWith('module-')) {
        const moduleId = Number(node.parentId.replace('module-', ''));
        if (!selectedFormCodesByModule[moduleId]) selectedFormCodesByModule[moduleId] = [];
        selectedFormCodesByModule[moduleId].push(node.code);
      }
    });
    // Các module có ít nhất một form được tick
    const selectedModuleIds = Object.keys(selectedFormCodesByModule).map(id => Number(id));
    this.selectedModuleIds = selectedModuleIds;
    this.selectedFormCodesByModule = selectedFormCodesByModule;
    // Chỉ tick module nếu có ít nhất một form được tick, và chỉ tick các form đã chọn
    const selectedTreeKeys: string[] = [];
    selectedModuleIds.forEach(moduleId => {
      // Tick module
      selectedTreeKeys.push(`module-${moduleId}`);
      // Chỉ tick các form đã chọn
      (selectedFormCodesByModule[moduleId] || []).forEach(code => {
        const formNode = this.functionList.find(item => item.type === 'form' && item.parentId === `module-${moduleId}` && item.code === code);
        if (formNode) selectedTreeKeys.push(formNode.id);
      });
    });
    this.selectedTreeKeys = selectedTreeKeys;
    console.log('selectedFormCodesByModule:', this.selectedFormCodesByModule);
  }
  updateUserAndRole() {
    console.log('[updateUserAndRole] called, newUser:', this.newUser);
    // Cập nhật thông tin user + staff + role trước, sau đó (nếu có chọn) cập nhật module-roles
    if (!this.newUser.username) {
      Swal.fire({ icon: 'warning', title: 'Thiếu tài khoản', text: 'Vui lòng chọn user để cập nhật!' });
      return;
    }

    // Chuẩn hoá roleId về kiểu number nếu có
    const roleId = this.newUser.roleId !== undefined && this.newUser.roleId !== null
      ? Number(this.newUser.roleId)
      : undefined as any;

    // Nếu chỉ chọn 1 module và muốn gửi lên BE để set full form cho module đó, có thể gửi moduleId
    const selectedModuleIds = Object.keys(this.selectedFormCodesByModule)
      .filter((id) => (this.selectedFormCodesByModule[Number(id)] || []).length > 0)
      .map((id) => Number(id));
    const singleModuleId = selectedModuleIds.length === 1 ? selectedModuleIds[0] : undefined;

    this.usersService.updateUserInfo({
      username: this.newUser.username,
      // password: không gửi nếu không đổi
      roleId: roleId,
      firstName: this.newUser.firstName,
      lastName: this.newUser.lastName,
      email: this.newUser.email,
      tel: this.newUser.tel,
      // Tuỳ chọn: nếu muốn BE auto cấp toàn bộ form cho module này cho role
      moduleId: singleModuleId,
    }).subscribe({
      next: (res) => {
        // Sau khi cập nhật userInfo xong, nếu có form/module chi tiết đã tick, tiếp tục cập nhật module-roles
        if (selectedModuleIds.length > 0 && roleId !== undefined) {
          this.updateModuleRolesForRole(roleId);
        } else {
          Swal.fire({ icon: 'success', title: 'Thành công', text: 'Cập nhật thông tin người dùng thành công!' });
        }
      },
      error: (err) => {
        Swal.fire({ icon: 'error', title: 'Thất bại', text: 'Cập nhật thông tin người dùng thất bại!' });
      }
    });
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
          // Reset toàn bộ trạng thái về ban đầu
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
          this.selectedModuleIds = [];
          this.selectedFormCodesByModule = {};
          this.selectedTreeKeys = [];
          this.permissionList.forEach((item) => {
            item.selected = false;
            item['Chọn'] = false;
          });
        },
        error: (err) => {
          Swal.fire({ icon: 'error', title: 'Thất bại', text: 'Tạo tài khoản thất bại!' });
        },
      });
  }

  updateModuleRolesForRole(roleId: any) {

    // Chỉ lấy các module có ít nhất một form được tick
    this.selectedModuleIds = Object.keys(this.selectedFormCodesByModule)
      .filter((id) => (this.selectedFormCodesByModule[Number(id)] || []).length > 0)
      .map((id) => Number(id));

    // Gom tất cả module-role thành một mảng, chỉ gửi các form đã tick
    const moduleRoles: any[] = this.selectedModuleIds.map((moduleId) => {
      const allowFormCodes = this.selectedFormCodesByModule[moduleId] || [];
      return {
        moduleId: moduleId,
        rolesId: roleId,
        allowFormCode: allowFormCodes.join(','),
      };
    });

    if (moduleRoles.length === 0) {
      Swal.fire({ icon: 'warning', title: 'Thiếu module', text: 'Vui lòng chọn module và form để cập nhật quyền!' });
      return;
    }

    // Log dữ liệu gửi lên backend
    console.log('Dữ liệu gửi backend (moduleRoles):', JSON.stringify(moduleRoles));

    this.moduleService.updateModuleRoles(moduleRoles).subscribe({
      next: (res) => {
        Swal.fire({ icon: 'success', title: 'Thành công', text: res });
      },
      error: (err) => {
        Swal.fire({ icon: 'error', title: 'Thất bại', text: 'Cập nhật quyền thất bại!' });
      },
    });
  }
  // Khi tick vào checkbox, chỉ cho phép một dòng được tick
  onPermissionCellValueChanged(event: any): void {
    if (!event || !event.column) return;
    // DevExtreme onCellValueChanged: dùng event.column.dataField
    if (event.column.dataField !== 'Chọn') return;
    const checked = event.value === true;
    if (checked) {
      (this.permissionList || []).forEach(r => {
        if (r !== event.data) {
          r['Chọn'] = false;
          r.selected = false;
        }
      });
      event.data['Chọn'] = true;
      event.data.selected = true;
      this.newUser.roleId = event.data.id ?? event.data.code;
    } else {
      // Không cho phép đồng thời có nhiều dòng true; nếu bỏ check thì bỏ roleId
      event.data['Chọn'] = false;
      event.data.selected = false;
      this.newUser.roleId = undefined;
    }
    // Sau mỗi lần thay đổi, đảm bảo chỉ còn duy nhất 1 dòng được chọn
    this.enforceSinglePermissionChoice();
    // Buộc grid vẽ lại để cập nhật checkbox các dòng khác
    if (event.component) {
      event.component.refresh();
    }
  }
  // Click trực tiếp vào ô checkbox để toggle (vì đã disable editing mặc định)
  onPermissionCellClick(e: any) {
    if (!e || !e.column || e.column.dataField !== 'Chọn') return;
    const rowData = e.data;
    const newVal = !rowData['Chọn'];
    if (newVal) {
      (this.permissionList || []).forEach(r => { r['Chọn'] = false; r.selected = false; });
      rowData['Chọn'] = true;
      rowData.selected = true;
      this.newUser.roleId = rowData.id ?? rowData.code;
    } else {
      rowData['Chọn'] = false;
      rowData.selected = false;
      this.newUser.roleId = undefined;
    }
    this.enforceSinglePermissionChoice();
  }
  // Chỉ cho sửa các quyền mới (id âm). Các quyền cũ: khoá code & name, cho phép (hoặc không) sửa description.
  onPermissionEditorPreparing(e: any) {
    if (e.parentType === 'dataRow' && ['code','name','description'].includes(e.dataField)) {
      const rowData = e.row && e.row.data;
      if (!rowData) return;
      const isNewRow = typeof rowData.id === 'number' && rowData.id < 0;
      if (!isNewRow) {
        // Option A: khóa luôn cả code, name, description với quyền cũ
        e.editorOptions.readOnly = true;
      } else {
        // Hàng mới: luôn cho sửa
        e.editorOptions.readOnly = false;
      }
    }
  }
   public resetFormAndSelection(): void {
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
    this.selectedModuleIds = [];
    this.selectedFormCodesByModule = {};
    this.selectedTreeKeys = [];
    (this.permissionList ?? []).forEach((item: any) => {
      item.selected = false;
      item['Chọn'] = false;
    });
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
    // Reset các module và form đã tick trước đó
    this.selectedModuleIds = [];
    this.selectedFormCodesByModule = {};
    this.selectedTreeKeys = [];

    // Bind dữ liệu vào newUser
    this.newUser.username = selectedUser.username ?? '';
    this.newUser.firstName = selectedUser.firstName ?? '';
    this.newUser.lastName = selectedUser.lastName ?? '';
    this.newUser.email = selectedUser.email ?? '';
    this.newUser.tel = selectedUser.tel ?? '';
    this.newUser.note = selectedUser.note ?? '';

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
  // Đảm bảo luôn chỉ có duy nhất một quyền có Chọn = true
  private enforceSinglePermissionChoice(): void {
    let found = false;
    (this.permissionList || []).forEach(r => {
      if (r['Chọn']) {
        if (!found) {
          found = true;
          r.selected = true;
          this.newUser.roleId = r.id ?? r.code;
        } else {
          r['Chọn'] = false;
          r.selected = false;
        }
      } else {
        // đồng bộ hoá selected false nếu Chọn false
        if (r.selected && r['Chọn'] === false) {
          r.selected = false;
        }
      }
    });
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
