import { Component, OnInit } from '@angular/core';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { RouterService } from 'src/app/_services/router.service';

type MonthlyRevenueRow = {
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
  bar: number;
  other: number;
  total: number;
};

type MonthlyRevenueGroup = {
  company: string;
  rows: MonthlyRevenueRow[];
};

@Component({
  selector: 'app-monthly-revenue-report',
  templateUrl: './monthly-revenue-report.component.html',
  styleUrls: ['./monthly-revenue-report.component.scss'],
})
export class MonthlyRevenueReportComponent implements OnInit {
  // Any date within the month is fine; the report will compute month range from it
  reportDate: Date = this.normalizeToNoon(new Date());
  printedAt: Date = new Date();
  isLoading = false;

  groups: MonthlyRevenueGroup[] = [];

  constructor(
    private reservationsService: ReservationsService,
    private routerService: RouterService
  ) {}

  ngOnInit(): void {
    this.load();
  }

  get title(): string {
    const mm = String(this.reportDate.getMonth() + 1).padStart(2, '0');
    const yyyy = this.reportDate.getFullYear();
    return `BÁO CÁO DOANH THU THÁNG ${mm}/${yyyy}`;
  }

  get reportDateText(): string {
    const mm = String(this.reportDate.getMonth() + 1).padStart(2, '0');
    const yyyy = this.reportDate.getFullYear();
    return `Tháng ${mm}/${yyyy}`;
  }

  load(): void {
    this.isLoading = true;
    this.printedAt = new Date();

    const y = this.reportDate.getFullYear();
    const m = this.reportDate.getMonth();

    const monthStart = new Date(y, m, 1, 12, 0, 0, 0);
    const monthEnd = new Date(y, m + 1, 0, 12, 0, 0, 0);

    const start = this.normalizeToMidnight(monthStart);
    const end = this.normalizeToMidnight(monthEnd);

    if (!start || !end) {
      this.groups = [];
      this.isLoading = false;
      return;
    }

    this.reservationsService.getReservationByDateRange(monthStart, monthEnd).subscribe({
      next: (list: any[]) => {
        const items = Array.isArray(list) ? list : [];

        const filtered = items.filter((dto: any) => {
          const res = dto?.reservation;
          if (!res) return false;

          const a = this.normalizeToMidnight(res?.arrivalDate ? new Date(res.arrivalDate) : null);
          const d = this.normalizeToMidnight(res?.departureDate ? new Date(res.departureDate) : null);
          if (!a || !d) return false;

          return a.getTime() <= end.getTime() && d.getTime() >= start.getTime();
        });

        const rows = filtered.map((dto: any) => this.toRow(dto));

        const byCompany = new Map<string, MonthlyRevenueRow[]>();
        for (const r of rows) {
          const key = (r.company || '').trim() || 'KHÁCH LẺ';
          const arr = byCompany.get(key) ?? [];
          arr.push(r);
          byCompany.set(key, arr);
        }

        this.groups = Array.from(byCompany.entries())
          .map(([company, companyRows]) => ({
            company,
            rows: companyRows.sort((a, b) => {
              const ra = Number(a.roomNo);
              const rb = Number(b.roomNo);
              if (!Number.isNaN(ra) && !Number.isNaN(rb)) return ra - rb;
              return String(a.roomNo).localeCompare(String(b.roomNo));
            }),
          }))
          .sort((a, b) => a.company.localeCompare(b.company));

        this.isLoading = false;
      },
      error: () => {
        this.groups = [];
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
    return this.groups.reduce((sum, g) => sum + g.rows.length, 0);
  }

  groupTotalRoomRevenue(g: MonthlyRevenueGroup): number {
    return g.rows.reduce((sum, r) => sum + (Number(r.roomRevenue) || 0), 0);
  }
  groupTotalSurcharge(g: MonthlyRevenueGroup): number {
    return g.rows.reduce((sum, r) => sum + (Number(r.surcharge) || 0), 0);
  }
  groupTotalDiscount(g: MonthlyRevenueGroup): number {
    return g.rows.reduce((sum, r) => sum + (Number(r.discount) || 0), 0);
  }
  groupTotalMinibar(g: MonthlyRevenueGroup): number {
    return g.rows.reduce((sum, r) => sum + (Number(r.minibar) || 0), 0);
  }
  groupTotalLaundry(g: MonthlyRevenueGroup): number {
    return g.rows.reduce((sum, r) => sum + (Number(r.laundry) || 0), 0);
  }
  groupTotalRestaurant(g: MonthlyRevenueGroup): number {
    return g.rows.reduce((sum, r) => sum + (Number(r.restaurant) || 0), 0);
  }
  groupTotalBar(g: MonthlyRevenueGroup): number {
    return g.rows.reduce((sum, r) => sum + (Number(r.bar) || 0), 0);
  }
  groupTotalOther(g: MonthlyRevenueGroup): number {
    return g.rows.reduce((sum, r) => sum + (Number(r.other) || 0), 0);
  }
  groupTotalAmount(g: MonthlyRevenueGroup): number {
    return g.rows.reduce((sum, r) => sum + (Number(r.total) || 0), 0);
  }

  get totalRoomRevenue(): number {
    return this.groups.reduce((sum, g) => sum + this.groupTotalRoomRevenue(g), 0);
  }
  get totalSurcharge(): number {
    return this.groups.reduce((sum, g) => sum + this.groupTotalSurcharge(g), 0);
  }
  get totalDiscount(): number {
    return this.groups.reduce((sum, g) => sum + this.groupTotalDiscount(g), 0);
  }
  get totalMinibar(): number {
    return this.groups.reduce((sum, g) => sum + this.groupTotalMinibar(g), 0);
  }
  get totalLaundry(): number {
    return this.groups.reduce((sum, g) => sum + this.groupTotalLaundry(g), 0);
  }
  get totalRestaurant(): number {
    return this.groups.reduce((sum, g) => sum + this.groupTotalRestaurant(g), 0);
  }
  get totalBar(): number {
    return this.groups.reduce((sum, g) => sum + this.groupTotalBar(g), 0);
  }
  get totalOther(): number {
    return this.groups.reduce((sum, g) => sum + this.groupTotalOther(g), 0);
  }
  get totalAmount(): number {
    return this.groups.reduce((sum, g) => sum + this.groupTotalAmount(g), 0);
  }

  private toRow(dto: any): MonthlyRevenueRow {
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

    // For month report, prefer totalRate (total for the reservation) if available
    const roomRevenue = Number.isFinite(totalRate)
      ? totalRate
      : (Number.isFinite(nightRate) ? nightRate * nights : 0);

    const surcharge = (Number(res?.extras) || 0) + (Number(res?.extrasPerson) || 0);
    const discount = Number(res?.discountAmount) || 0;

    const minibar = 0;
    const laundry = 0;
    const restaurant = 0;
    const bar = 0;
    const other = 0;

    const total = roomRevenue + surcharge - discount + minibar + laundry + restaurant + bar + other;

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
      bar,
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
