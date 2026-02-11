import { Component, OnInit } from '@angular/core';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { RouterService } from 'src/app/_services/router.service';

type ProjectedRevenueRow = {
  date: Date;
  rooms: number;
  pax: number;
  revenue: number;
};

@Component({
  selector: 'app-projected-revenue-report',
  templateUrl: './projected-revenue-report.component.html',
  styleUrls: ['./projected-revenue-report.component.scss'],
})
export class ProjectedRevenueReportComponent implements OnInit {
  month: Date = this.normalizeToNoon(new Date());
  isLoading = false;
  printedAt: Date = new Date();

  rows: ProjectedRevenueRow[] = [];

  constructor(
    private reservationsService: ReservationsService,
    private routerService: RouterService
  ) {}

  ngOnInit(): void {
    this.load();
  }

  onMonthChanged(value: any): void {
    const d = value ? new Date(value) : null;
    if (!d || Number.isNaN(d.getTime())) return;
    this.month = this.normalizeToNoon(d);
    this.load();
  }

  load(): void {
    this.isLoading = true;
    this.printedAt = new Date();

    const fromDate = this.getMonthStart(this.month);
    const toDate = this.getMonthEnd(this.month);

    this.reservationsService.getReservationByDateRange(fromDate, toDate).subscribe({
      next: (list: any[]) => {
        const dtos = Array.isArray(list) ? list : [];

        const days: Date[] = [];
        for (
          let d = this.normalizeToMidnight(fromDate)!;
          d.getTime() <= this.normalizeToMidnight(toDate)!.getTime();
          d = this.addDays(d, 1)
        ) {
          days.push(new Date(d));
        }

        const rows: ProjectedRevenueRow[] = days.map((day) => {
          const dayMid = this.normalizeToMidnight(day)!;

          const active = dtos.filter((dto: any) => {
            const res = dto?.reservation;
            if (!res) return false;
            if (this.isCancelledOrDeleted(res)) return false;

            const a = this.normalizeToMidnight(res?.arrivalDate ? new Date(res.arrivalDate) : null);
            const dep = this.normalizeToMidnight(res?.departureDate ? new Date(res.departureDate) : null);
            if (!a || !dep) return false;

            // Occupied nights: arrival <= day < departure
            return a.getTime() <= dayMid.getTime() && dayMid.getTime() < dep.getTime();
          });

          const rooms = active.length;
          const pax = active.reduce((sum: number, dto: any) => {
            const res = dto?.reservation || {};
            return sum + (Number(res?.noAdults) || 0) + (Number(res?.noChildren) || 0);
          }, 0);

          const revenue = active.reduce((sum: number, dto: any) => {
            const res = dto?.reservation || {};
            return sum + this.getProjectedNightRevenue(res);
          }, 0);

          return { date: dayMid, rooms, pax, revenue };
        });

        this.rows = rows;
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

  get reportDateText(): string {
    const d = new Date(this.month);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const yyyy = d.getFullYear();
    return `Tháng ${mm}/${yyyy}`;
  }

  get totalRoomsNights(): number {
    return this.rows.reduce((sum, r) => sum + (Number(r.rooms) || 0), 0);
  }

  get totalPax(): number {
    return this.rows.reduce((sum, r) => sum + (Number(r.pax) || 0), 0);
  }

  get totalRevenue(): number {
    return this.rows.reduce((sum, r) => sum + (Number(r.revenue) || 0), 0);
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
    if (!Number.isFinite(n)) return '';
    return n.toLocaleString('en-US');
  }

  private getMonthStart(date: Date): Date {
    const d = new Date(date);
    d.setDate(1);
    d.setHours(12, 0, 0, 0);
    return d;
  }

  private getMonthEnd(date: Date): Date {
    const d = new Date(date);
    d.setMonth(d.getMonth() + 1, 0);
    d.setHours(12, 0, 0, 0);
    return d;
  }

  private addDays(date: Date, days: number): Date {
    const d = new Date(date);
    d.setDate(d.getDate() + days);
    return d;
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

  private isCancelledOrDeleted(res: any): boolean {
    const isCancel = String(res?.isCancel ?? '').toUpperCase();
    const isDelete = String(res?.isDelete ?? '').toUpperCase();
    if (isCancel === 'Y' || isCancel === '1' || isCancel === 'TRUE') return true;
    if (isDelete === 'Y' || isDelete === '1' || isDelete === 'TRUE') return true;
    return false;
  }

  private getProjectedNightRevenue(res: any): number {
    const nightRate = Number(res?.nightRate);
    if (Number.isFinite(nightRate) && nightRate > 0) return nightRate;

    const totalRate = Number(res?.totalRate);
    const nights = Number(res?.nights);
    if (Number.isFinite(totalRate) && totalRate > 0) {
      if (Number.isFinite(nights) && nights > 0) return totalRate / nights;
      return totalRate;
    }

    return 0;
  }
}
