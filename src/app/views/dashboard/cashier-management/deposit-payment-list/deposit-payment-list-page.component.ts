import { Component, OnInit, ViewChild } from '@angular/core';
import { DepositPaymentService } from 'src/app/_services/depositPayment.service';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { TblPaymentOptions } from 'src/app/model/TblPaymentOptions';

@Component({
  selector: 'app-deposit-payment-list-page',
  templateUrl: './deposit-payment-list-page.component.html',
  styleUrls: ['./deposit-payment-list-page.component.scss']
})
export class DepositPaymentListPageComponent implements OnInit {
  dataSource: any[] = [];
   @ViewChild('fromTimeBoxRef') fromTimeBoxRef: any;
  @ViewChild('toTimeBoxRef') toTimeBoxRef: any;
  totalVND: number = 0;
    fromDate: string | number | Date = new Date();
  toDate: string | number | Date = new Date();
  dataPayment: { id: number | undefined; name: string | undefined }[] = [];
    fromTime: string = '';
  toTime: string = '';
  filterModel: any = {
    depositDate: null,
    depositTime: null,
    cashier: '',
    paymentMethod: '',
    customerName: '',
    invoiceNumber: '',
    department: '',
    status: '', // Đã kích hoạt, chưa kích hoạt, cả hai
    roomNo: null,
    stayPeriod: ''
  };

  constructor(private depositPaymentService: DepositPaymentService,private reservationService: ReservationsService) {}

  ngOnInit() {
    this.onSearch();
    this.loadPaymentOption();
  }

  onSearch() {
    // Chuẩn hóa model gửi đi
    const model = {
      depositDate: this.filterModel.depositDate,
      depositTime: this.filterModel.depositTime,
      cashier: this.filterModel.cashier,
      paymentMethod: this.filterModel.paymentMethod,
      customerName: this.filterModel.customerName,
      roomNo: this.filterModel.roomNo,
      invoiceNumber: this.filterModel.invoiceNumber,
      department: this.filterModel.department,
      status: this.filterModel.status,
      stayPeriod: this.filterModel.stayPeriod
    };
    this.depositPaymentService.searchGuestInvoice(model).subscribe(res => {
      console.log('API searchGuestInvoice trả về:', res);
      let data = res || [];
      // Lọc theo ngày depositDate
      if (this.fromDate && this.toDate) {
        const from = new Date(this.fromDate);
        from.setHours(0, 0, 0, 0);
        const to = new Date(this.toDate);
        to.setHours(23, 59, 59, 999);
        data = data.filter((item: any) => {
          if (!item.depositDate) return false;
          const date = new Date(item.depositDate).getTime();
          const result = date >= from.getTime() && date <= to.getTime();
          // Debug log tương tự cashier
          // console.log('Lọc ngày:', {depositDate: item.depositDate, from, to, result});
          return result;
        });
      }
      // Lọc theo giờ depositTime (hỗ trợ ca đêm)
      if (this.fromTime && this.toTime) {
        data = data.filter((item: any) => {
          if (!item.depositTime) return false;
          let time: Date;
          if (typeof item.depositTime === 'string' || typeof item.depositTime === 'number') {
            time = new Date(item.depositTime);
          } else {
            return false;
          }
          const h = time.getHours().toString().padStart(2, '0');
          const m = time.getMinutes().toString().padStart(2, '0');
          const s = time.getSeconds().toString().padStart(2, '0');
          const t = `${h}:${m}:${s}`;
          let result = false;
          if (this.fromTime <= this.toTime) {
            result = t >= this.fromTime && t <= this.toTime;
          } else {
            result = t >= this.fromTime || t <= this.toTime;
          }
          // Debug log tương tự cashier
          // console.log('Lọc giờ:', {depositTime: item.depositTime, t, fromTime: this.fromTime, toTime: this.toTime, result});
          return result;
        });
      }
      this.dataSource = data;
      this.totalVND = this.dataSource.reduce((sum, item) => sum + (item.tongTien || item.amount || 0), 0);
    });
  }

  onClear() {
    this.filterModel = {
      fromDate: null,
      toDate: null,
      fromTime: '',
      toTime: '',
      cashier: '',
      paymentMethod: '',
      customerName: '',
      roomNo: '',
      invoiceNumber: '',
      department: '',
      status: '',
    };
    this.onSearch();
  }
    loadPaymentOption(): void {
      this.reservationService.getPayment().subscribe(
        (data: TblPaymentOptions[]) => {
          this.dataPayment = data.map((source) => ({
            id: source.id ? Number(source.id) : undefined,
            name: source.name,
          }));
          console.log("Phương thức thanh toán:", this.dataPayment);
        },
        (error) => {
          console.error('Lỗi khi lấy dữ liệu phương thức thanh toán:', error);
        }
      );
    }
    getPaymentMethod = (row: any): string => {
    if (!row?.paymentId) return '';
    const payment = this.dataPayment.find(c => c.id === Number(row.paymentId));
    return payment?.name || '';
  };
   onTimeTextBoxChanged(e: any, control: 'fromTime' | 'toTime') {
  let value = e?.value ?? '';

  // Nếu nhập đúng 6 số thì tự động thêm dấu :
  if (/^\d{6}$/.test(value)) {
    value = `${value.slice(0, 2)}:${value.slice(2, 4)}:${value.slice(4)}`;
  }

  // Gán lại giá trị sau format
  this[control] = value;

  // Kiểm tra hợp lệ: đúng định dạng HH:mm:ss
  if (/^\d{2}:\d{2}:\d{2}$/.test(value)) {
    const [hh, mm, ss] = value.split(':').map(Number);
    const isValid = hh >= 0 && hh < 24 && mm >= 0 && mm < 60 && ss >= 0 && ss < 60;

    if (!isValid) {
      // ❌ Không hợp lệ → reset input
      this[control] = '';

      // Nếu dùng ViewChild thì reset luôn input trên giao diện:
      if (control === 'fromTime') {
        this.fromTimeBoxRef?.instance?.option('value', '');
      } else {
        this.toTimeBoxRef?.instance?.option('value', '');
      }

      console.warn('Thời gian không hợp lệ:', value);
    }

    // ✅ Nếu hợp lệ → giữ nguyên (không làm gì)
  }
}
  onExit() {
    // Quay lại cashier và khôi phục session nếu có
    const session = sessionStorage.getItem('cashier-session');
    if (session) {
      // Có thể truyền state qua router nếu cần, hoặc chỉ cần navigate
      // Xóa session sau khi dùng nếu muốn
      // sessionStorage.removeItem('cashier-session');
    }
    // Điều hướng về cashier
    window.location.href = '/dashboard/cashier-management';
    // Nếu dùng router: this.router.navigate(['/dashboard/cashier-management']);
  }
}
