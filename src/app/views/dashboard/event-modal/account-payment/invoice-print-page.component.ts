import { Component, OnInit, HostListener } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { GroupReservationsService } from 'src/app/_services/groupReservations.service';
import { TblCurrency } from 'src/app/model/TblCurrency';
import { PackagesService } from 'src/app/_services/packages.service';

@Component({
  selector: 'app-invoice-print-page',
  templateUrl: './invoice-print-page.component.html',
  styleUrls: ['./invoice-print-page.component.scss']
})
export class InvoicePrintPageComponent implements OnInit {
  reservation: any;
  invoiceData: any = { items: [] };
  invoicePayment: any;
  invoiceDeposit: any;
  invoiceDataGrouped: any;
  isRoomChargeGrouped = false;
  showMultiCurrency = false;
  isGroupMode = false;
  groupResId: number | null = null;
  dataCurrency: TblCurrency[] = [];
  dataPackages: { id: number; name: string }[] = [];
  resId!: number;
  viewMode: 'all' | 'single' = 'all';
  currentPageIndex = 0;
  totalPages = 1;
  // Viewer controls
  zoom = 1;
  fitMode: 'none' | 'width' | 'page' = 'none';
  minZoom = 0.5;
  maxZoom = 3;
  zoomStep = 0.1;
  // persist key
  private viewerStateKey = 'invoicePrintViewerState';

  constructor(
    private route: ActivatedRoute,
    private reservationsService: ReservationsService,
    private groupReservationsService: GroupReservationsService,
    private packagesService: PackagesService
  ) {}

  ngOnInit(): void {
    this.route.paramMap.subscribe(p => {
      const encoded = p.get('res');
      if (!encoded) return;
      let decoded = encoded;
      try { decoded = atob(encoded); } catch {}
      this.resId = Number(decoded);
      if (!isNaN(this.resId)) {
        this.loadReservation();
      }
    });
    this.route.queryParamMap.subscribe(q => {
      this.isRoomChargeGrouped = q.get('roomGrouped') === '1';
      this.showMultiCurrency = q.get('multiCurrency') === '1';
      this.viewMode = (q.get('viewMode') === 'single') ? 'single' : 'all';
    });
  }

  loadReservation() {
    this.reservationsService.getReservationById(this.resId).subscribe(r => {
      this.reservation = r?.reservation;
      if (this.reservation?.groupResId) {
        this.groupResId = this.reservation.groupResId;
        this.isGroupMode = !!this.groupResId && this.groupResId > 0;
      }
      this.initStaticPaymentInfo();
      this.loadSupportData();
    });
  }

  initStaticPaymentInfo() {
    this.invoicePayment = {
      guestFirstName: this.reservation?.guestFirstName,
      resCode: this.reservation?.id ?? this.reservation?.resCode,
      arrivalDate: this.reservation?.arrivalDate,
      departureDate: this.reservation?.departureDate,
      roomNo: this.reservation?.roomNo,
      address: this.reservation?.address,
      company: '',
      paymentMethod: ''
    };
  }

  loadSupportData() {
    this.reservationsService.getCurrency().subscribe(c => this.dataCurrency = c);
    this.packagesService.getPackages().subscribe(p => {
      this.dataPackages = p.map((x: any) => ({ id: Number(x.id), name: x.name || '' }));
      if (this.isGroupMode && this.groupResId) {
        this.groupReservationsService.getAccountPaymentByGroup(this.groupResId).subscribe(raw => {
          this.buildGroupItems(raw);
        });
      } else {
        this.reservationsService.getAccountPaymentById(this.resId).subscribe(raw => {
          this.buildSingleItems(raw);
        });
      }
    });
  }

  getCurrencyCode(id: number | undefined) {
    return this.dataCurrency.find(c => c.id === id)?.code || '';
  }

  buildSingleItems(data: any) {
    const rack = (data?.rackrate || []).map((r: any, i: number) => ({
      stt: i + 1,
      date: r.nightDate,
      amount: r.nightRate || 0,
      discount: r.discount || 0,
      paid: (r.paid && r.paid > 0) ? (r.paid - (r.discount || 0)) : (r.paid || 0),
      balance: (r.nightRate || 0) - (r.discount || 0) - ((r.paid && r.paid > 0) ? (r.paid - (r.discount || 0)) : (r.paid || 0)),
      currency: this.getCurrencyCode(r.currencyId),
      service: `${this.reservation?.roomNo}: Tiền phòng / Room charge`
    }));
    const packages = (data?.packages || []).map((p: any, idx: number) => ({
      stt: rack.length + idx + 1,
      date: p.vDate,
      amount: p.amount || 0,
      discount: p.discount || 0,
      paid: (p.totalDue && p.totalDue > 0) ? (p.totalDue - (p.discount || 0)) : (p.totalDue || 0),
      balance: (p.amount || 0) - (p.discount || 0) - ((p.totalDue && p.totalDue > 0) ? (p.totalDue - (p.discount || 0)) : (p.totalDue || 0)),
      currency: this.getCurrencyCode(p.currencyId),
      service: `${this.reservation?.roomNo}: ${this.dataPackages.find(x => x.id === p.packageId)?.name || 'Dịch vụ khác'}`
    }));
    const items = [...rack, ...packages];
    this.invoiceData = { items };
    this.invoiceDataGrouped = { items: this.isRoomChargeGrouped ? this.groupRoomCharges(items) : items };
    this.invoiceDeposit = { totalDeposit: (data?.deposit || []).reduce((s: number, d: any) => s + (d.amount || 0), 0) };
    this.buildReadyHook();
  }

  buildGroupItems(groupArray: any[]) {
    const combined: any[] = [];
    let stt = 1;
    groupArray.forEach(entry => {
      const res = entry?.reservation || {};
      const roomNo = res?.roomNo || res?.roomCode || '---';
      const resGroupResId = res?.groupResId;
      const tranToId = res?.tranToId ?? res?.tranToID ?? res?.transferToId;
      const rackList = (entry.rackrate || entry.rackRateList || []).filter((r: any) => tranToId != null && resGroupResId != null && Number(tranToId) === Number(resGroupResId));
      rackList.forEach((r: any) => {
        const paidVal = (r.paid && r.paid > 0) ? (r.paid - (r.discount || 0)) : (r.paid || 0);
        combined.push({
          stt: stt++,
          date: r.nightDate,
          amount: r.nightRate || 0,
          discount: r.discount || 0,
          paid: paidVal,
          balance: (r.nightRate || 0) - (r.discount || 0) - paidVal,
          currency: this.getCurrencyCode(r.currencyId),
          service: `${roomNo}: Tiền phòng / Room charge`
        });
      });
      const packageList = (entry.packages || entry.packageList || []).filter((p: any) => {
        const itemTran = p?.tranToId ?? p?.tranToID ?? p?.transferToId ?? tranToId;
        return itemTran != null && resGroupResId != null && Number(itemTran) === Number(resGroupResId);
      });
      packageList.forEach((p: any) => {
        const paidVal = (p.totalDue && p.totalDue > 0) ? (p.totalDue - (p.discount || 0)) : (p.totalDue || 0);
        combined.push({
          stt: stt++,
          date: p.vDate,
          amount: p.amount || 0,
          discount: p.discount || 0,
          paid: paidVal,
          balance: (p.amount || 0) - (p.discount || 0) - paidVal,
          currency: this.getCurrencyCode(p.currencyId),
          service: `${roomNo}: ${this.dataPackages.find(x => x.id === p.packageId)?.name || 'Dịch vụ khác'}`
        });
      });
    });
    this.invoiceData = { items: combined };
    this.invoiceDataGrouped = { items: this.isRoomChargeGrouped ? this.groupRoomCharges(combined) : combined };
    this.invoiceDeposit = { totalDeposit: groupArray.reduce((sum: number, entry: any) => sum + (entry.deposit || entry.depositList || []).reduce((s: number, d: any) => s + (d.amount || 0), 0), 0) };
    this.buildReadyHook();
  }

  groupRoomCharges(items: any[]) {
    const groups: Record<string, any> = {};
    items.forEach(it => {
      if (it.service && String(it.service).toLowerCase().includes('room charge')) {
        const roomKey = (it.service.split(':')[0] || '---').trim();
        if (!groups[roomKey]) {
          groups[roomKey] = { stt: Object.keys(groups).length + 1, date: it.date, service: `${roomKey}: Tiền phòng / Room charge (Gộp)`, amount: 0, discount: 0, paid: 0, balance: 0, currency: it.currency };
        }
        groups[roomKey].amount += it.amount || 0;
        groups[roomKey].discount += it.discount || 0;
        groups[roomKey].paid += it.paid || 0;
        groups[roomKey].balance += it.balance || 0;
      }
    });
    const nonRoom = items.filter(i => !(i.service && String(i.service).toLowerCase().includes('room charge')));
    return [...Object.values(groups), ...nonRoom];
  }

  onPagesComputed(count: number) { this.totalPages = count; }

  // ========== Viewer control methods ==========
  zoomIn() { if (this.zoom < this.maxZoom) { this.zoom = +(this.zoom + this.zoomStep).toFixed(2); this.fitMode = 'none'; this.persistState(); } }
  zoomOut() { if (this.zoom > this.minZoom) { this.zoom = +(this.zoom - this.zoomStep).toFixed(2); this.fitMode = 'none'; this.persistState(); } }
  resetZoom() { this.zoom = 1; this.fitMode = 'none'; this.persistState(); }

  fitWidth() { this.fitMode = 'width'; this.applyFit(); this.persistState(); }
  fitPage() { this.fitMode = 'page'; this.applyFit(); this.persistState(); }
  private applyFit() {
    // Basic heuristic: width fit sets zoom relative to container width; page fit tries to keep page fully visible.
    // We'll rely on CSS scaling wrapper; exact calculation could be enhanced later.
    setTimeout(() => {
      const host = document.querySelector('.print-container');
      if (!host) return;
      const pageEl = host.querySelector('.invoice-page');
      if (!pageEl) return;
      const hostRect = host.getBoundingClientRect();
      const pageRect = pageEl.getBoundingClientRect();
      if (this.fitMode === 'width') {
        const wRatio = hostRect.width / pageRect.width;
        this.zoom = +wRatio.toFixed(2);
      } else if (this.fitMode === 'page') {
        const wRatio = hostRect.width / pageRect.width;
        const hRatio = hostRect.height / pageRect.height;
        this.zoom = +Math.min(wRatio, hRatio).toFixed(2);
      }
    }, 30);
  }

  firstPage() { if (this.viewMode === 'single') { this.currentPageIndex = 0; this.persistState(); } }
  lastPage() { if (this.viewMode === 'single') { this.currentPageIndex = Math.max(0, this.totalPages - 1); this.persistState(); } }
  prevPage() { if (this.viewMode === 'single' && this.currentPageIndex > 0) { this.currentPageIndex--; this.persistState(); } }
  nextPage() { if (this.viewMode === 'single' && this.currentPageIndex < this.totalPages - 1) { this.currentPageIndex++; this.persistState(); } }
  toggleViewMode() { this.viewMode = this.viewMode === 'single' ? 'all' : 'single'; if (this.viewMode === 'all') { this.currentPageIndex = 0; } this.persistState(); setTimeout(() => this.applyFit(), 50); }

  onJumpPage(e: Event) {
    const val = Number((e.target as HTMLInputElement).value) - 1;
    if (!isNaN(val) && val >= 0 && val < this.totalPages) {
      this.currentPageIndex = val;
      this.persistState();
    }
  }

  // Persist / restore
  persistState() {
    const state = { zoom: this.zoom, fitMode: this.fitMode, viewMode: this.viewMode, currentPageIndex: this.currentPageIndex };
    try { sessionStorage.setItem(this.viewerStateKey, JSON.stringify(state)); } catch {}
  }
  restoreState() {
    try {
      const raw = sessionStorage.getItem(this.viewerStateKey);
      if (!raw) return;
      const st = JSON.parse(raw);
      if (st.zoom) this.zoom = st.zoom;
      if (st.fitMode) this.fitMode = st.fitMode;
      if (st.viewMode) this.viewMode = st.viewMode;
      if (typeof st.currentPageIndex === 'number') this.currentPageIndex = st.currentPageIndex;
      setTimeout(() => this.applyFit(), 60);
    } catch {}
  }

  // Call restore after data ready
  private dataReadyOnce = false;
  private checkDataReady() {
    if (!this.dataReadyOnce && this.invoiceData?.items?.length) {
      this.dataReadyOnce = true;
      this.restoreState();
    }
  }

  // Hook into build methods
  private buildReadyHook() { this.checkDataReady(); }

  // Global helpers exposed to template
  printNative() { try { window.print(); } catch {} }
  encodeRes(code: any): string { if (!code) return ''; try { return btoa(String(code)); } catch { return String(code); } }

  // Keyboard shortcuts
  @HostListener('window:keydown', ['$event'])
  handleKeys(ev: KeyboardEvent) {
    const ctrl = ev.ctrlKey || (ev as any).metaKey;
    switch (true) {
      case ctrl && (ev.key === '+' || ev.key === '='): this.zoomIn(); ev.preventDefault(); break;
      case ctrl && ev.key === '-': this.zoomOut(); ev.preventDefault(); break;
      case ctrl && ev.key === '0': this.resetZoom(); ev.preventDefault(); break;
      case ev.key.toLowerCase() === 'w': this.fitWidth(); ev.preventDefault(); break;
      case ev.key.toLowerCase() === 'f': this.fitPage(); ev.preventDefault(); break;
      case ev.key === 'PageDown' || ev.key === 'ArrowRight': this.nextPage(); ev.preventDefault(); break;
      case ev.key === 'PageUp' || ev.key === 'ArrowLeft': this.prevPage(); ev.preventDefault(); break;
      case ev.key === 'Home': this.firstPage(); ev.preventDefault(); break;
      case ev.key === 'End': this.lastPage(); ev.preventDefault(); break;
      case ctrl && ev.key.toLowerCase() === 'p': this.printNative(); ev.preventDefault(); break;
    }
  }
}
