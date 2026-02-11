import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-report-shell',
  templateUrl: './report-shell.component.html',
  styleUrls: ['./report-shell.component.scss'],
})
export class ReportShellComponent {
  @Input() title = '';
  @Input() isLoading = false;

  // Common printable header
  @Input() showHeader = true;
  // Default: show printable header only when printing
  @Input() headerPrintOnly = true;
  // If true, report provides its own header markup via content projection
  @Input() customHeader = false;
  // Optional logo for common header (and can be reused by custom header)
  @Input() logoSrc = '';
  @Input() hotelName = 'KHÁCH SẠN';
  @Input() hotelAddress = '';
  @Input() reportDate: Date | null = null;
  @Input() reportDateText = '';
  @Input() printedAt: Date | null = null;
  @Input() showPrintedAt = true;
  @Input() printedAtLabel = 'In lúc';
  @Input() printedAtMode: 'date' | 'datetime' = 'date';

  // Viewer toolbar
  @Input() showToolbar = true;
  @Input() showZoom = true;
  @Input() pageIndex: number | null = null;
  @Input() pageCount: number | null = null;

  zoom = 100;
  zoomItems = [
    { value: 50, text: '50%' },
    { value: 75, text: '75%' },
    { value: 100, text: '100%' },
    { value: 125, text: '125%' },
    { value: 150, text: '150%' },
  ];

  @Output() printClick = new EventEmitter<void>();
  @Output() backClick = new EventEmitter<void>();
  @Output() forwardClick = new EventEmitter<void>();

  @Output() exportClick = new EventEmitter<void>();
  @Output() findClick = new EventEmitter<void>();
  @Output() refreshClick = new EventEmitter<void>();

  @Output() pageIndexChange = new EventEmitter<number>();

  onZoomChanged(value: any) {
    const next = Number(value);
    if (!Number.isFinite(next) || next <= 0) return;
    this.zoom = next;
  }

  get pageIndexToShow(): number {
    const v = Number(this.pageIndex);
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 1;
  }

  get pageCountToShow(): number {
    const v = Number(this.pageCount);
    return Number.isFinite(v) && v > 0 ? Math.floor(v) : 1;
  }

  onPageIndexChanged(value: any) {
    const next = Number(value);
    if (!Number.isFinite(next)) return;
    const clamped = Math.min(Math.max(1, Math.floor(next)), this.pageCountToShow);
    this.pageIndexChange.emit(clamped);
  }

  goFirst() {
    if (this.pageCountToShow <= 1) return;
    this.pageIndexChange.emit(1);
  }

  goPrev() {
    if (this.pageCountToShow <= 1) return;
    this.pageIndexChange.emit(Math.max(1, this.pageIndexToShow - 1));
  }

  goNext() {
    if (this.pageCountToShow <= 1) return;
    this.pageIndexChange.emit(Math.min(this.pageCountToShow, this.pageIndexToShow + 1));
  }

  goLast() {
    if (this.pageCountToShow <= 1) return;
    this.pageIndexChange.emit(this.pageCountToShow);
  }

  formatDate(d: any): string {
    if (!d) return '';
    const date = new Date(d);
    if (Number.isNaN(date.getTime())) return '';
    const dd = String(date.getDate()).padStart(2, '0');
    const mm = String(date.getMonth() + 1).padStart(2, '0');
    const yyyy = date.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }

  formatDateTime(d: any): string {
    if (!d) return '';
    const date = new Date(d);
    if (Number.isNaN(date.getTime())) return '';
    const ddmmyyyy = this.formatDate(date);
    const hh = String(date.getHours()).padStart(2, '0');
    const mi = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    return `${ddmmyyyy} ${hh}:${mi}:${ss}`;
  }
}
