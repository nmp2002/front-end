import { Component, OnInit } from '@angular/core';
import { PackagesService } from 'src/app/_services/packages.service';
import { ReservationsService } from 'src/app/_services/reservations.service';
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

  constructor(private packagesService: PackagesService, private reservationsService: ReservationsService) { }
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
    console.log('Dữ liệu gửi đi:', this.searchData);
    this.packagesService.searchGuestPackages(this.searchData).subscribe({
      next: (res) => {
        // Chuyển timeCreate từ giây sang mili giây để hiển thị đúng giờ
        this.dataSource = res.map(row => ({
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
    return total - (row.totalDue|| 0);
  };
  exportExcel() {
    // TODO: Xuất Excel
  }

  printList() {
    // TODO: In danh sách
  }

  viewPayment() {
    // TODO: Mở popup xem chi tiết thanh toán
  }
}
