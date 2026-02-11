import { Component, OnInit } from '@angular/core';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { RouterService } from 'src/app/_services/router.service';

type CheckoutRow = {
  resCode: string;
  roomNo: string;
  arrivalDate: any;
  departureDate: any;
  nights: number;
  guestName: string;
  birthday: any;
  adults: number;
  children: number;
  email: string;
  nationality: string;
  note: string;
  company: string;
};

@Component({
  selector: 'app-checkout-guest-list',
  templateUrl: './checkout-guest-list.component.html',
  styleUrls: ['./checkout-guest-list.component.scss'],
})
export class CheckoutGuestListComponent implements OnInit {
  reportDate: Date = this.normalizeToNoon(new Date());
  isLoading = false;

  rows: CheckoutRow[] = [];

  constructor(
    private reservationsService: ReservationsService,
    private routerService: RouterService
  ) {}

  ngOnInit(): void {
    this.load();
  }

  onReportDateChanged(value: any): void {
    const d = value ? new Date(value) : null;
    if (!d || Number.isNaN(d.getTime())) return;
    this.reportDate = this.normalizeToNoon(d);
    this.load();
  }

  load(): void {
    this.isLoading = true;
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
        const filtered = items.filter((dto: any) => {
          const res = dto?.reservation;
          if (!res) return false;

          const dep = this.normalizeToMidnight(
            res?.departureDate ? new Date(res.departureDate) : null
          );
          if (!dep) return false;

          // Checkout list by day: departure date equals report date
          return dep.getTime() === normalizedDate.getTime();
        });

        this.rows = filtered
          .map((dto: any) => this.toRow(dto))
          .sort((a: CheckoutRow, b: CheckoutRow) => {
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

  get totalBookings(): number {
    return this.rows.length;
  }

  get totalAdults(): number {
    return this.rows.reduce((sum, r) => sum + (Number(r.adults) || 0), 0);
  }

  get totalChildren(): number {
    return this.rows.reduce((sum, r) => sum + (Number(r.children) || 0), 0);
  }

  get totalGuests(): number {
    return this.totalAdults + this.totalChildren;
  }

  get companyToShow(): string {
    const companies = this.rows
      .map(r => String(r.company || '').trim())
      .filter(Boolean);
    if (companies.length === 0) return '';
    const first = companies[0];
    return companies.every(c => c === first) ? first : '';
  }

  private toRow(dto: any): CheckoutRow {
    const res = dto?.reservation || {};
    const room = dto?.room || {};

    const linkGuests = Array.isArray(dto?.linkGuests) ? dto.linkGuests : [];
    const guests = Array.isArray(dto?.guests) ? dto.guests : [];

    const managerLink = linkGuests.find((x: any) => Number(x?.manager) === 1);
    const guest = managerLink?.guestId
      ? guests.find((g: any) => Number(g?.id) === Number(managerLink.guestId)) ||
        guests[0]
      : guests[0];

    const arrival = res?.arrivalDate ? new Date(res.arrivalDate) : null;
    const departure = res?.departureDate ? new Date(res.departureDate) : null;
    const nights = this.calcNights(arrival, departure);

    return {
      resCode: String(res?.resCode ?? res?.id ?? ''),
      roomNo: String(room?.roomNo ?? res?.roomNo ?? ''),
      arrivalDate: res?.arrivalDate,
      departureDate: res?.departureDate,
      nights,
      guestName: this.joinName(guest),
      birthday: guest?.birthday,
      adults: Number(res?.noAdults) || 0,
      children: Number(res?.noChildren) || 0,
      email: String(guest?.email ?? ''),
      nationality: String(guest?.nationalityName ?? guest?.nationality ?? ''),
      note: String(res?.note ?? ''),
      company: String(res?.companyName ?? res?.company ?? ''),
    };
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

  private joinName(guest: any): string {
    if (!guest) return '';
    const first = guest?.firstName || '';
    const last = guest?.lastName || '';
    const full = `${last} ${first}`.trim();
    return full || String(guest?.fullName || '').trim();
  }

  private calcNights(arrival: Date | null, departure: Date | null): number {
    const a = this.normalizeToMidnight(arrival);
    const d = this.normalizeToMidnight(departure);
    if (!a || !d) return 0;
    const ms = d.getTime() - a.getTime();
    if (!Number.isFinite(ms) || ms <= 0) return 0;
    return Math.round(ms / (24 * 60 * 60 * 1000));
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
