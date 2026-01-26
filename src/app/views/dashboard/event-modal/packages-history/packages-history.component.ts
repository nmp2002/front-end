
import { Component, OnInit } from '@angular/core';
import { PackagesService } from 'src/app/_services/packages.service';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { RouterService } from 'src/app/_services/router.service';
import { TblDiscounts } from 'src/app/model/tblDiscounts';
import { TblPackages } from 'src/app/model/tblPackages';

@Component({
  selector: 'app-packages-history',
  templateUrl: './packages-history.component.html',
  styleUrls: ['./packages-history.component.scss']
})
export class PackagesHistoryComponent implements OnInit {
  allPackages: any[] = [];
  dataCurrency: any[] = [];
  dataPackages: { id: number | undefined; name: string | undefined }[] = [];
  selectedRowKeys: any[] = [];
  selectedRow: any = null;
  isEditPopupVisible = false;
  editRowData: any = null;
  searchData = {
    id: null,
    packageId: null,
    personType: '',
    reservationId: null,
    linkGuestId: null,
    vDate: new Date(),
    createTime: new Date(),
    fromTime: null,
    toTime: null,
    amount: null,
    discount: null,
    totalDue: null,
    credit: null,
    debit: null,
    blankDue: null,
    discountId: null,
    currencyId: null,
    groupResId: null,
    include: '',
    note: '',
    vat: null,
    service: null,
    tranToId: null,
    refNumber: '',
    posterId: null,
    nightAuditUserId: null,
    reDate: null,
    reTime: null,
    reNote: '',
    linkInvoiceId: null,
    suplierId: null,
    fromDate: null,
    toDate: null,
    quantity: null,
    price: null,
    postType: '',
    isCancel: 0,
    cashPaymentId: null,
    priceIn: null,
    discountPercent: null,
    linkId: null,
    guestName: '',
    roomNo: null,
    fromArrivalDate: null as Date | null,
    toArrivalDate: null as Date | null,

  };

  constructor(
    private packagesService: PackagesService,
    private reservationsService: ReservationsService,
    private routerService: RouterService
  ) { }
  serviceTypes = ['ALL', 'MINIBAR', 'SPA', 'LAUNDRY', 'SEE OFF CAR'];
  agencies = ['ALL', 'AGODA', 'BOOKING.COM', 'EXPEDIA'];
  dataSource: any[] = [];

  ngOnInit(): void {
    this.loadPackages();
    this.packagesService.getPackages().subscribe(pkgs => {
      this.allPackages = pkgs;
      setTimeout(() => this.loadData());
    });

    this.reservationsService.getCurrency().subscribe((data: any[]) => {
      this.dataCurrency = data.map((source) => ({
        id: source.id ? Number(source.id) : undefined,
        code: source.code ?? undefined,
      }));
    });
  }

  loadData() {
    // Đồng bộ filter ngày giống cashier-management: set giờ đầu/ngày cuối
    const { fromArrivalDate, toArrivalDate } = this.searchData;
    let from = fromArrivalDate ? new Date(fromArrivalDate) : null;
    let to = toArrivalDate ? new Date(toArrivalDate) : null;
    if (from) from.setHours(0, 0, 0, 0);
    if (to) to.setHours(23, 59, 59, 999);
    console.log('Dữ liệu gửi đi:', this.searchData);
    this.packagesService.searchGuestPackages(this.searchData).subscribe({
      next: (res) => {
        // Lọc các bản ghi có vDate nằm trong khoảng from - to
        let filtered = res;
        if (from && to) {
          filtered = filtered.filter(row => {
            if (!row.vDate || !from || !to) return false;
            const vDate = new Date(row.vDate);
            const fromTime = from ? from.getTime() : -Infinity;
            const toTime = to ? to.getTime() : Infinity;
            const result = vDate.getTime() >= fromTime && vDate.getTime() <= toTime;
            console.log('Lọc ngày:', { vDate: row.vDate, from, to, result });
            return result;
          });
        }
        // Chuyển timeCreate từ giây sang mili giây để hiển thị đúng giờ
        this.dataSource = filtered.map(row => ({
          ...row,
          timeCreate: row.timeCreate ? row.timeCreate * 1000 : null
        }));
      },
      error: (err) => {
        console.error('Lỗi khi load dữ liệu:', err);
      }
    });
  }
  loadPackages() {
    this.packagesService.getPackages().subscribe(
      (data: TblPackages[]) => {
        this.dataPackages = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
        console.log("Phương thức thanh toán:", this.dataPackages);
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu phương thức thanh toán:', error);
      }
    );
  }
  getServiceName = (row: any): string => {
    const pkg = this.allPackages.find(p => p.id === row.packageId);
    return pkg ? pkg.name : '';
  };
  getCurrencyCode = (row: any): string => {
    const currency = this.dataCurrency.find(c => c.id === row.currencyId);
    return currency ? currency.code : '';
  };
  calcTotalAmount = (row: any) => {
    // Thành tiền - Giảm giá
    return (row.amount || 0) - (row.discount || 0);
  };

  calcRemainAmount = (row: any) => {
    // Tổng tiền - Đã trả
    const total = this.calcTotalAmount(row);
    const paid = row.totalDue == null ? 0 : row.totalDue;
    return total - paid;
  };

  getPaidValue(row: any) {
    return row.totalDue == null ? 0 : row.totalDue;
  }
  onSelectionChanged(e: any) {
    if (e.selectedRowsData && e.selectedRowsData.length > 0) {
      this.selectedRowKeys = e.selectedRowKeys;
      this.selectedRow = e.selectedRowsData[0];
    } else {
      this.selectedRowKeys = [];
      this.selectedRow = null;
    }
  }
  onEdit() {
    if (!this.selectedRow) return;
    // Giả sử selectedRow có reservationId, roomNo, guestName, v.v. Nếu cần lấy thêm thông tin, có thể gọi API hoặc lấy từ dataSource/allPackages
    // Tìm reservation tương ứng nếu có (nếu bạn có danh sách reservations như folio-history)
    // Ở đây sẽ truyền đủ các trường tương tự folio-history
    this.editRowData = {
      reservationData: this.selectedRow.reservationData || null,
      guestData: this.selectedRow.guestData || null,
      linkGuestData: this.selectedRow.linkGuestData || null,
      roomData: this.selectedRow.roomData || null,
      guestPackageId: this.selectedRow.id,
      ...this.selectedRow // truyền kèm toàn bộ dữ liệu dòng
    };
    this.isEditPopupVisible = true;
  }

  onEditPopupClose() {
    this.isEditPopupVisible = false;
    this.editRowData = null;
  }

  exportExcel() {
    // TODO: Xuất Excel
  }

  printList() {
    // TODO: In danh sách
  }

  viewPayment() {
    // TODO: Mở popup xem chi tiết thanh toán
  }

  onExit() {
    this.routerService.go('/dashboard');
  }
}
