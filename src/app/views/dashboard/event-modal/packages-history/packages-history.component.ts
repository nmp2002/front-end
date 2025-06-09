import { Component, OnInit } from '@angular/core';
import { PackagesService } from 'src/app/_services/packages.service';

@Component({
  selector: 'app-packages-history',
  templateUrl: './packages-history.component.html',
  styleUrls: ['./packages-history.component.scss']
})
export class PackagesHistoryComponent implements OnInit {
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
  linkId: null
};

  constructor(private packagesService: PackagesService) {}
  serviceTypes = ['ALL', 'MINIBAR', 'SPA', 'LAUNDRY', 'SEE OFF CAR'];
  agencies = ['ALL', 'AGODA', 'BOOKING.COM', 'EXPEDIA'];
  dataSource: any[] = [];

  ngOnInit(): void {
     setTimeout(() => this.loadData());
  }

 loadData() {
  this.packagesService.searchGuestPackages(this.searchData).subscribe({
    next: (res) => {
      this.dataSource = res;
    },
    error: (err) => {
      console.error('Lỗi khi load dữ liệu:', err);
    }
  });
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
}
