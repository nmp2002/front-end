import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import { NumberUtils } from 'src/app/common/NumberUtils';

@Component({
  selector: 'app-invoice-print',
  templateUrl: './invoice-print.component.html',
  styleUrls: ['./invoice-print.component.scss']
})
export class InvoicePrintComponent implements OnChanges {
  @Input() invoiceData: any;
  @Input() invoicePayment: any;
  @Input() invoiceDeposit: any;
  @Input() viewMode: 'all' | 'single' = 'all';
  @Input() currentPageIndex = 0;
  @Output() pagesComputed = new EventEmitter<number>();
  totalDeposit: number = 0;
  // Tune these if content overflows/underflows a page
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
