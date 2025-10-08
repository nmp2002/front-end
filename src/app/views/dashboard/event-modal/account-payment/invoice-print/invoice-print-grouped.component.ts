import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { NumberUtils } from 'src/app/common/NumberUtils';

@Component({
  selector: 'app-invoice-print-grouped',
  templateUrl: './invoice-print-grouped.component.html',
  styleUrls: ['./invoice-print-grouped.component.scss']
})
export class InvoicePrintGroupedComponent implements OnChanges {
  @Input() invoiceData: any;
  @Input() invoicePayment: any;
  @Input() invoiceDeposit: any;
  @Input() showMultiCurrency: boolean = false;
  @Input() viewMode: 'all' | 'single' = 'all';
  @Input() currentPageIndex = 0;
  @Output() pagesComputed = new EventEmitter<number>();

  today: Date = new Date();

  // Pagination configuration
  readonly rowsFirstPage = 18;
  readonly rowsPerPage = 28;

  pages: any[][] = [[]];
  get pagedItems(): any[][] { return this.pages; }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['invoiceData']) {
      this.recomputePages();
    }
  }

  recomputePages(): void {
    const items = this.invoiceData?.items || [];
    if (!items.length) {
      this.pages = [[]];
      this.pagesComputed.emit(1);
      return;
    }
    const pages: any[][] = [];
    let start = 0;
    const first = Math.min(this.rowsFirstPage, items.length);
    pages.push(items.slice(0, first));
    start = first;
    while (start < items.length) {
      pages.push(items.slice(start, start + this.rowsPerPage));
      start += this.rowsPerPage;
    }
    this.pages = pages;
    this.pagesComputed.emit(this.pages.length);
  }

  // Group các dòng tiền phòng theo loại (ví dụ roomType), trả về mảng [{roomType, quantity, total}]
  get groupedRoomCharges() {
    if (!this.invoiceData?.items) return [];
    // Giả sử mỗi item có trường roomType, nếu không có thì group theo service chứa 'Room charge'
    const groups: {[key: string]: {roomType: string, quantity: number, total: number}} = {};
    for (const item of this.invoiceData.items) {
      // Sửa lại logic group cho phù hợp dữ liệu thực tế
      const type = item.roomType || (item.service && item.service.includes('Room charge') ? 'Room charge' : 'Khác');
      if (!groups[type]) {
        groups[type] = { roomType: type, quantity: 0, total: 0 };
      }
      groups[type].quantity += 1;
      groups[type].total += (item.amount || 0);
    }
    return Object.values(groups);
  }

  get totalGroupedAmount() {
    return this.groupedRoomCharges.reduce((sum: number, group: any) => sum + (group.total || 0), 0);
  }

  get amountInWords() {
    return NumberUtils.numberToVietnameseWords(this.totalGroupedAmount);
  }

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

  get totalDiscount(): number {
    return this.invoiceData.items.reduce((acc: number, item: any) => acc + (item.discount || 0), 0);
  }

  get totalAfterDiscount(): number {
    return this.invoiceData.items.reduce((acc: number, item: any) => acc + ((item.amount || 0) - (item.discount || 0)), 0);
  }

  get exchangeRate() {
    return this.invoiceData?.exchangeRate || 24000;
  }
  get paymentDetail() {
    return this.invoiceData?.paymentDetail || 'Cash';
  }
  get cashAmount() {
    return this.totalGroupedAmount;
  }

  get totalAmountUSD() { return this.exchangeRate ? this.totalAmount / this.exchangeRate : 0; }
  get totalItemBalanceUSD() { return this.exchangeRate ? this.totalItemBalance / this.exchangeRate : 0; }
  get totalPaidUSD() { return this.exchangeRate ? this.totalPaid / this.exchangeRate : 0; }
  get depositUSD() { return this.exchangeRate ? this.deposit / this.exchangeRate : 0; }
  get totalBalanceUSD() { return this.exchangeRate ? this.totalBalance / this.exchangeRate : 0; }
}
 