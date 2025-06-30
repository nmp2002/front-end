import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
@Component({
  selector: 'app-account-payment',
  templateUrl: './account-payment.component.html',
  styleUrls: ['./account-payment.component.scss']
})
export class AccountPaymentComponent implements OnInit {
  // Danh sách khách hàng và nhân viên thu ngân
  paymentForm: FormGroup;
  khachHangList = [
    { id: 1, name: 'Mr. A' },
    { id: 2, name: 'Ms. B' }
  ];
  nhanVienList = [
    { id: 1, name: 'Quản Trị' },
    { id: 2, name: 'Nhân viên 1' }
  ];
  dataPayment: any[] = [];
  dataCredit: any[] = [];
  selectedPaymentType: number | null = null;
  selectedCreditCard: boolean = false;


  // Ngày đến và đi
  ngayDen: Date = new Date('2025-06-25');
  ngayDi: Date = new Date('2025-07-01');

  // Dữ liệu thống kê bên phải
  thongTinTien = [
    { label: 'Tổng tiền', value: '6,493,374' },
    { label: 'Service', value: '0%' },
    { label: 'VAT', value: '0%' },
    { label: 'Tổng cộng', value: '6,493,374' },
    { label: 'Giảm giá', value: '0' },
    { label: 'Đã thanh toán', value: '0' },
    { label: 'Còn lại', value: '6,493,374' },
    { label: 'Tiền đặt trước', value: '0' },
    { label: 'Thanh toán', value: '6,493,374' }
  ];

  // Dữ liệu danh sách thanh toán (data grid)
  danhSachThanhToan = [
    {
      ngay: '25/06/2025',
      service: 'Tiền phòng/ Room charge',
      soTien: 1002729,
      giamGia: 0,
      daTra: 0,
      conNo: 1002729,
      tienTe: 'VND'
    },
    {
      ngay: '26/06/2025',
      service: '303: PICK UP CAR',
      soTien: 477000,
      giamGia: 0,
      daTra: 0,
      conNo: 477000,
      tienTe: 'VND'
    }
  ];
  constructor(private fb: FormBuilder) { }
  ngOnInit(): void {
    this.paymentForm = this.fb.group({
      paymentId: [null],
      creditCardId: [null],
      cardNumber: [''],
      expireDate: [null],
      cvv: ['']
    });

    // Dữ liệu mẫu
    this.dataPayment = [
      { id: 1, name: 'Cash' },
      { id: 9, name: 'Credit Card' },
      { id: 2, name: 'Bank Transfer' }
    ];

    this.dataCredit = [
      { id: 1, name: 'Visa' },
      { id: 2, name: 'MasterCard' },
      { id: 3, name: 'Amex' }
    ];
  }
  onPaymentTypeChanged(e: any): void {
  this.selectedPaymentType = e.value;

  // Nếu chọn loại thẻ (id === 9), bật flag để hiển thị ô nhập thêm
  this.selectedCreditCard = this.selectedPaymentType === 9;

  if (!this.selectedCreditCard) {
    this.paymentForm.patchValue({
      creditCardId: null,
      cardNumber: '',
      expireDate: null,
      cvv: ''
    });
  }
}

onCreditCardSelected(e: any): void {
  // Bạn có thể xử lý thêm ở đây nếu cần
}

}
