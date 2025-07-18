import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { NumberUtils } from 'src/app/common/NumberUtils';

@Component({
  selector: 'app-invoice-print',
  templateUrl: './invoice-print.component.html',
  styleUrls: ['./invoice-print.component.scss']
})
export class InvoicePrintComponent {
  @Input() invoiceData: any;
  @Input() invoicePayment: any;
  @Input() invoiceDeposit: any;
  totalDeposit: number = 0;
  get totalAmount(): number {
    return this.invoiceData.items.reduce((acc: number, item: any) => acc + item.amount, 0);
  }

  get totalPaid(): number {
    return this.invoiceData.items.reduce((acc: number, item: any) => acc + item.paid, 0);
  }

  get totalBalance(): number {
    return this.totalAmount - this.totalPaid - this.deposit;
  }

  get totalItemBalance(): number {
    return this.invoiceData.items.reduce((acc: number, item: any) => acc + (item.balance || 0), 0);
  }

  get deposit(): number {
    return this.invoiceDeposit ? this.invoiceDeposit.totalDeposit : 0;
  }

  get amountInWords(): string {
    return NumberUtils.numberToVietnameseWords(this.totalBalance);
  }
  get totalDiscount(): number {
    return this.invoiceData.items.reduce((acc: number, item: any) => acc + (item.discount || 0), 0);
  }

  get totalAfterDiscount(): number {
    return this.invoiceData.items.reduce((acc: number, item: any) => acc + ((item.amount || 0) - (item.discount || 0)), 0);
  }
  today: Date = new Date();
}
