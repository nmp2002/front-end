import { Component, OnInit } from '@angular/core';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { RouterService } from 'src/app/_services/router.service';

type DailyRevenueRow = {
  roomTypeCode: string;
  roomNo: string;
  guestName: string;
  company: string;
  arrivalDate: any;
  departureDate: any;
  roomRevenue: number;
  surcharge: number;
  discount: number;
  minibar: number;
  laundry: number;
  restaurant: number;
  other: number;
  total: number;
};

@Component({
  selector: 'app-daily-revenue-report',
  templateUrl: './daily-revenue-report.component.html',
  styleUrls: ['./daily-revenue-report.component.scss'],
})
export class DailyRevenueReportComponent implements OnInit {
  reportDate: Date = this.normalizeToNoon(new Date());
  printedAt: Date = new Date();
  isLoading = false;

  rows: DailyRevenueRow[] = [];

  constructor(
    private reservationsService: ReservationsService,
    private routerService: RouterService
  ) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.isLoading = true;
    this.printedAt = new Date();
    const date = this.reportDate;

    this.reservationsService.getReservationByDateRange(date, date).subscribe({
      next: (list: any[]) => {
        const normalizedDate = this.normalizeToMidnight(date);
        if (!normalizedDate) {
          this.rows = [];
          this.isLoading = false;
          return;
        }

        const items = Array.isArray(list) ? list : [];

        // Rooms sold for the day: reservations overlapping the report date
        const filtered = items.filter((dto: any) => {
          const res = dto?.reservation;
          if (!res) return false;

          const a = this.normalizeToMidnight(res?.arrivalDate ? new Date(res.arrivalDate) : null);
          const d = this.normalizeToMidnight(res?.departureDate ? new Date(res.departureDate) : null);
          if (!a || !d) return false;
          return a.getTime() <= normalizedDate.getTime() && d.getTime() >= normalizedDate.getTime();
        });

        this.rows = filtered
          .map((dto: any) => this.toRow(dto))
          .sort((a: DailyRevenueRow, b: DailyRevenueRow) => {
            const ra = Number(a.roomNo);
            const rb = Number(b.roomNo);
            if (!Number.isNaN(ra) && !Number.isNaN(rb)) return ra - rb;
            return String(a.roomNo).localeCompare(String(b.roomNo));
          });

        this.isLoading = false;
      },
      error: () => {
        this.rows = [];
        this.isLoading = false;
      },
    });
  }

  print(): void {
    window.print();
  }

  back(): void {
    this.routerService.go('/dashboard');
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

  formatMoney(v: any): string {
    const n = Number(v);
    if (!Number.isFinite(n)) return '0';
    return new Intl.NumberFormat('en-US', { maximumFractionDigits: 0 }).format(n);
  }

  get totalRoomsSold(): number {
    return this.rows.length;
  }

  get totalAmount(): number {
    return this.rows.reduce((sum, r) => sum + (Number(r.total) || 0), 0);
  }

  get totalRoomRevenue(): number {
    return this.rows.reduce((sum, r) => sum + (Number(r.roomRevenue) || 0), 0);
  }

  private toRow(dto: any): DailyRevenueRow {
    const res = dto?.reservation || {};
    const room = dto?.room || {};

    const linkGuests = Array.isArray(dto?.linkGuests) ? dto.linkGuests : [];
    const guests = Array.isArray(dto?.guests) ? dto.guests : [];

    const managerLink = linkGuests.find((x: any) => Number(x?.manager) === 1);
    const guest = managerLink?.guestId
      ? guests.find((g: any) => Number(g?.id) === Number(managerLink.guestId)) || guests[0]
      : guests[0];

    const guestName = this.joinName(guest);

    const nights = Math.max(1, Number(res?.nights) || 1);
    const nightRate = Number(res?.nightRate);
    const totalRate = Number(res?.totalRate);
    const roomRevenue = Number.isFinite(nightRate)
      ? nightRate
      : (Number.isFinite(totalRate) ? Math.round(totalRate / nights) : 0);

    const surcharge = (Number(res?.extras) || 0) + (Number(res?.extrasPerson) || 0);
    const discount = Number(res?.discountAmount) || 0;

    const minibar = 0;
    const laundry = 0;
    const restaurant = 0;
    const other = 0;

    const total = roomRevenue + surcharge - discount + minibar + laundry + restaurant + other;

    return {
      roomTypeCode: String(room?.roomTypeCode ?? ''),
      roomNo: String(room?.roomNo ?? res?.roomNo ?? ''),
      guestName,
      company: String(res?.companyName ?? res?.company ?? ''),
      arrivalDate: res?.arrivalDate,
      departureDate: res?.departureDate,
      roomRevenue,
      surcharge,
      discount,
      minibar,
      laundry,
      restaurant,
      other,
      total,
    };
  }

  private joinName(guest: any): string {
    if (!guest) return '';
    const first = guest?.firstName || '';
    const last = guest?.lastName || '';
    const full = `${last} ${first}`.trim();
    return full || String(guest?.vietnamName || guest?.fullName || '').trim();
  }

  private normalizeToNoon(date: Date): Date {
    const d = new Date(date);
    d.setHours(12, 0, 0, 0);
    return d;
  }

  private normalizeToMidnight(date: Date | null): Date | null {
    if (!date) return null;
    const d = new Date(date);
    if (Number.isNaN(d.getTime())) return null;
    d.setHours(0, 0, 0, 0);
    return d;
  }
}
