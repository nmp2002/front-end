import { Component, EventEmitter, Input, Output } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';

@Component({
  selector: 'app-payment-extension',
  templateUrl: './payment-extension.component.html',
  styleUrls: ['./payment-extension.component.scss']
})
export class PaymentExtensionComponent {
  @Input() usdToVndRate: number | null = null;
  @Output() close = new EventEmitter<void>();

  paymentForm: FormGroup;

  // Dữ liệu mẫu, có thể truyền động từ cha
  currentDateTime = '17/07/2025 11:13:14';
  currentDate = new Date(2025, 6, 17); // 17/07/2025
  currentTime = '11:13:14';
  customerName = 'M. TRAN VAN ANH';
  roomNo = '204';
  totalUsd = 87.5;
  totalVnd = 2100000;
  selectedPaymentType: number = 1;
  payUsd = 83.33;
  payVnd = 100000;

  paymentRows = [
    { date: '17/07/2025', amountUsd: 83.33, amountVnd: 100000, method: 'Cash' }
  ];

  // Dữ liệu mẫu cho loại thanh toán và thẻ
  dataPayment = [
    { id: 1, name: 'Cash' },
    { id: 9, name: 'Credit Card' }
  ];
  dataCredit = [
    { id: 1, name: 'Visa' },
    { id: 2, name: 'MasterCard' }
  ];
  selectedCreditCardId = 1;
  cardNumber = '';
  expireDate: string | Date = '';
  cvv = '';

  constructor(private fb: FormBuilder) {
    this.paymentForm = this.fb.group({
      paymentId: [1],
      creditCardId: [1],
      cardNumber: [''],
      expireDate: [''],
      cvv: ['']
    });
  }

  onPaymentTypeChanged(e: any) {
    this.selectedPaymentType = e.value;
    this.paymentForm.get('paymentId')?.setValue(e.value);
  }
  onCreditCardSelected(e: any) {
    this.selectedCreditCardId = e.value;
    this.paymentForm.get('creditCardId')?.setValue(e.value);
  }

  get safeUsdToVndRate(): number {
    return this.usdToVndRate ?? 0;
  }

  onClose() {
    this.close.emit();
  }
}
