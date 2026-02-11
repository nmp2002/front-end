
import { Component, Input } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { TokenStorageService } from 'src/app/_services/token-storage.service';

@Component({
  selector: 'app-menu-bar',
  templateUrl: './menu-bar.component.html',
  styleUrls: ['./menu-bar.component.scss']
})
export class MenuBarComponent {
  @Input() selectedReservation: any;
  isVisible= false;
  isServicePopupVisible = false;
  isFindCustomerModalOpen = false;
  @Input() disabledMenuItems: { [menu: string]: number[] } = {};
  public filteredMenuItems1: Array<{ id: number; name: string; code: string }> = [];
  public filteredMenuItems3: Array<{ id: number; name: string; code: string }> = [];
  menuItems1: Array<{ id: number; name: string; code: string }> = [
  { id: 1, name: 'Lịch sử người dùng', code: 'mnuUserLog' },
  { id: 2, name: 'Đổi mật khẩu', code: '' },
  { id: 3, name: 'Log off', code: '' },
  { id: 4, name: 'Quản lí người dùng', code: 'mnuUserManager' },
  ];
  menuItems2 = [
    { id: 1, name: 'Sơ đồ theo giờ' },
    { id: 2, name: 'Sơ đồ theo ngày' },
  ];
  menuItems3: Array<{ id: number; name: string; code: string }> = [
    { id: 1, name: 'Tìm phòng rỗi', code: 'mnuFindRoom' },
    { id: 2, name: 'Chỉnh sửa đặt phòng khách lẻ', code: 'mnuEditIndividualReservation' },
    { id: 3, name: 'Xoá đặt phòng', code: 'mnuDeleteReservation' },
    { id: 4, name: 'Huỷ đặt phòng', code: 'mnuCancelReservation' },
    { id: 5, name: 'Chỉnh sửa đặt phòng khách đoàn', code: 'mnuEditGroupReservation' },
    { id: 6, name: 'Huỷ đặt phòng khách đoàn', code: 'mnuCancelGroupReservation' },
    { id: 7, name: 'Xoá đặt phòng khách đoàn', code: 'mnuDeleteGroupReservation' },
    { id: 8, name: 'Tạo đặt phòng', code: 'mnuCreateReservation' },
    { id: 9, name: 'Tìm kiếm đặt phòng', code: 'mnuSearchReservation' },
    { id: 10, name: 'Tìm kiếm đặt phòng huỷ', code: 'mnuSearchCancelledReservation' },
  ];
  menuItems4 = [
    { id: 1, name: 'Dự kiến khách đến' },
    { id: 2, name: 'Check in khách vãng lai-khách lẻ' },
    { id: 3, name: 'Check in khách vãng lai-khách đoàn' },
    { id: 4, name: 'Check in' }
  ];
  menuItems5 = [
    { id: 1, name: 'Quản lí dịch vụ', disabled: false },
    { id: 2, name: 'Tìm kiếm dịch vụ' },
    { id: 3, name: 'Chuyển đặt phòng' },
    { id: 4, name: 'Sổ nhật ký khách hàng' },
    { id: 5, name: 'Sổ chi tiêu khách hàng' },
    { id: 6, name: 'Tìm kiếm phòng khách đã lưu trú' },
    { id: 7, name: 'Đăng ký tạm trú, tạm vắng' }
  ];
  menuItems6 = [
    { id: 1, name: 'Dự kiến khách đi' },
    { id: 2, name: 'Danh sách checkout theo ngày' },
    { id: 3, name: 'Check out' },
  ];
  menuItems7 = [
    { id: 1, name: 'Kiểm tra tình trạng phòng' },
    { id: 2, name: 'Thêm vào hàng đợi' },
    { id: 3, name: 'Sao chép đặt phòng' },
    { id: 4, name: 'Chuyển phòng nhanh' },
    { id: 5, name: 'Dán thông tin đặt phòng' },
    { id: 6, name: 'Kiểm toán đêm' },
    { id: 7, name: 'Huỷ bỏ thao tác' },
    { id: 8, name: 'Tổng hợp theo loại phòng' },
    { id: 9, name: 'Danh sách khách đợi' },
    { id: 10, name: 'Danh sách khách huỷ đặt phòng' },
    { id: 11, name: 'Bảng thống kê phòng theo tháng' },
    { id: 12, name: 'Sơ đồ phòng theo tháng' }
  ];
  menuItems8 = [
    { id: 1, name: 'Danh sách checkin sớm' },
    { id: 2, name: 'Danh sách khách lưu trú' },
    { id: 3, name: 'Danh sách trả phòng trong ngày' },
    { id: 4, name: 'Danh sách đặt phòng không đến' },
    { id: 5, name: 'Danh sách phòng quá ngày' },
    { id: 6, name: 'Danh sách phòng trả trước hạn' },
    { id: 7, name: 'Danh sách phòng F.O.C' },
    { id: 8, name: 'Danh sách khách sinh nhật' },
    { id: 9, name: 'Thống kê tình trạng phòng trong ngày' },
    { id: 10, name: 'Thống kê khách theo quốc tịch' },
    { id: 11, name: 'Thống kê theo thị phần' },
    { id: 12, name: 'Thống kê ngày khách lượt khách' },
    { id: 13, name: 'Thống kê tổng hợp cuối ngày' },
    { id: 14, name: 'Báo cáo tình trạng phòng' },
    { id: 15, name: 'Báo cáo doanh thu phòng' },
    { id: 16, name: 'Báo cáo doanh thu hàng ngày' },
    { id: 17, name: 'Báo cáo doanh thu tháng' },
    { id: 18, name: 'Báo cáo doanh thu dự kiến' },
    { id: 19, name: 'Báo cáo doanh thu thời điểm' },
    { id: 20, name: 'Báo cáo doanh thu thực tế' },
    { id: 21, name: 'Báo cáo công suất phòng' },
    { id: 22, name: 'Báo cáo công suất phòng theo tháng' },
    { id: 23, name: 'Báo cáo dịch vụ lễ tân theo ngày đi' },
    { id: 24, name: 'Bảng kê tiền phòng lễ tân' },
    { id: 25, name: 'Báo cáo tình trạng khách' },
  ];
  menuItems9 = [
    { id: 1, name: 'Thu ngân' },
    { id: 2, name: 'Báo cáo' },
    { id: 3, name: 'Buồng phòng' },
    { id: 4, name: 'Thiết đặt hệ thống' },
    { id: 5, name: 'Cập nhật hồ sơ công ty' },
    { id: 6, name: 'Tìm kiếm hồ sơ công ty' },
  ];

  constructor(private router: Router, public tokenStorage: TokenStorageService, private activatedRoute: ActivatedRoute,) { }
  ngOnInit() {
    this.updateMenu5Disabled();
    this.applyDisabledItems();
    // Tính toán danh sách menu quản trị theo quyền một lần khi khởi tạo
    this.filteredMenuItems1 = this.menuItems1.filter(item =>
      !item.code || this.tokenStorage.isShowButton(item.code, this.activatedRoute)
    );
    console.log('[filteredMenuItems1]', this.filteredMenuItems1);
    // Tính toán danh sách Đặt phòng theo quyền
    this.filteredMenuItems3 = this.menuItems3.filter(item =>
      !item.code || this.tokenStorage.isShowButton(item.code, this.activatedRoute)
    );
  }

  ngOnChanges() {
    this.updateMenu5Disabled();
    this.applyDisabledItems();
    // Cập nhật lại khi có thay đổi input/route
    this.filteredMenuItems1 = this.menuItems1.filter(item =>
      !item.code || this.tokenStorage.isShowButton(item.code, this.activatedRoute)
    );
    console.log('[filteredMenuItems1]', this.filteredMenuItems1);
    this.filteredMenuItems3 = this.menuItems3.filter(item =>
      !item.code || this.tokenStorage.isShowButton(item.code, this.activatedRoute)
    );
  }
  updateMenu5Disabled() {
    // Chỉ disable nếu chưa check-in
    this.menuItems5 = this.menuItems5.map(item =>
      item.id === 1
        ? { ...item, disabled: this.selectedReservation?.status !== 3 }
        : item
    );
  }
  applyDisabledItems() {
    Object.keys(this.disabledMenuItems || {}).forEach(menuKey => {
      const menuArr = (this as any)[menuKey];
      if (Array.isArray(menuArr)) {
        (this as any)[menuKey] = menuArr.map((item: any) => ({
          ...item,
          disabled: this.disabledMenuItems[menuKey].includes(item.id)
        }));
      }
    });
  }
  goHome() {
    this.router.navigate(['/homepage']);
  }

  onViewModeChange(event: any) {
    // Xử lý khi chọn mục trong menu "Sơ đồ buồng phòng"
    // Ví dụ: chuyển trang hoặc cập nhật trạng thái view
    // console.log('View mode changed:', event);
  }

  onMenu8ItemClick(event: any) {
    const selectedItemId = event.itemData?.id;
    switch (selectedItemId) {
      case 2: // Danh sách khách lưu trú
        this.router.navigate(['/dashboard/reports/inhouse-guest-list']);
        break;
      case 3: // Danh sách khách trả phòng trong ngày
        this.router.navigate(['/dashboard/reports/checkout-guest-list']);
        break;
      case 14: // Báo cáo tình trạng phòng
        this.router.navigate(['/dashboard/reports/room-status-report']);
        break;
      case 16: // Báo cáo doanh thu hàng ngày
        this.router.navigate(['/dashboard/reports/daily-revenue-report']);
        break;
      case 17: // Báo cáo doanh thu tháng
        this.router.navigate(['/dashboard/reports/monthly-revenue-report']);
        break;
      case 18: // Báo cáo doanh thu dự kiến
        this.router.navigate(['/dashboard/reports/projected-revenue-report']);
        break;
      default:
        break;
    }
  }

  onMenu5ItemClick(event: any) {
    const selectedItemId = event.itemData?.id;
    console.log('Selected item ID:', selectedItemId);
    switch (selectedItemId) {
      case 1: // Quản lí dịch vụ
        // Lấy roomNo hoặc roomId từ reservation đang chọn
        const roomNo = this.selectedReservation?.roomId || this.selectedReservation?.roomNo;
        this.router.navigate(['/dashboard/folio-history'], {
          queryParams: { roomNo }
        });
        break;
      case 2: // Tìm kiếm dịch vụ
          this.router.navigate(['/dashboard/packages-history']
        );
        break;
      case 3: // Chuyển đặt phòng
        // Mở popup khác
        break;
      default:
        break;
    }
  }
   onMenu9ItemClick(event: any) {
    const selectedItemId = event.itemData?.id;
    switch (selectedItemId) {
      case 1: // Thu ngân
        this.router.navigate(['/dashboard/cashier-management'], {
        });
        break;
      default:
        break;
    }
  }
    onMenu1ItemClick(event: any) {
    console.log('[onMenu1ItemClick] event:', event);
    const selectedItemCode = event.itemData?.code;
    if (selectedItemCode === 'mnuUserManager') {
      this.isVisible = true;
      console.log('[onMenu1ItemClick] Mở dialog Quản lí người dùng');
    }
    // Xử lý các mục khác nếu cần
  }
}
