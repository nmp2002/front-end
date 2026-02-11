import { Component, OnInit } from '@angular/core';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { RouterService } from 'src/app/_services/router.service';

type InhouseRow = {
  roomNo: string;
  guestName: string;
  company: string;
  arrivalDate: any;
  departureDate: any;
  arrivalTime: any;
  birthday: any;
  adults: number;
  children: number;
  nationality: string;
  note: string;
};

@Component({
  selector: 'app-inhouse-guest-list',
  templateUrl: './inhouse-guest-list.component.html',
  styleUrls: ['./inhouse-guest-list.component.scss'],
})
export class InhouseGuestListComponent implements OnInit {
  reportDate: Date = this.normalizeToNoon(new Date());
  isLoading = false;
  printedAt: Date = new Date();

  rows: InhouseRow[] = [];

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
        const filtered = items.filter((dto: any) => {
          const res = dto?.reservation;
          if (!res) return false;

          // Filter for in-house: arrival <= reportDate <= departure
          const a = this.normalizeToMidnight(res?.arrivalDate ? new Date(res.arrivalDate) : null);
          const d = this.normalizeToMidnight(res?.departureDate ? new Date(res.departureDate) : null);
          if (!a || !d) return false;
          if (normalizedDate.getTime() < a.getTime()) return false;
          if (normalizedDate.getTime() > d.getTime()) return false;

          // Prefer checked-in status if present
          const status = Number(res?.status);
          if (!Number.isNaN(status) && status > 0) {
            // 3 is used as checked-in elsewhere in the app
            if (status !== 3) return false;
          }

          return true;
        });

        this.rows = filtered
          .map((dto: any) => this.toRow(dto))
          .sort((a: InhouseRow, b: InhouseRow) => {
            // Sort by room number if numeric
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

  private toRow(dto: any): InhouseRow {
    const res = dto?.reservation || {};
    const room = dto?.room || {};

    const linkGuests = Array.isArray(dto?.linkGuests) ? dto.linkGuests : [];
    const guests = Array.isArray(dto?.guests) ? dto.guests : [];

    const managerLink = linkGuests.find((x: any) => Number(x?.manager) === 1);
    const guest = managerLink?.guestId
      ? guests.find((g: any) => Number(g?.id) === Number(managerLink.guestId)) || guests[0]
      : guests[0];

    const guestName = this.joinName(guest);

    return {
      roomNo: String(room?.roomNo ?? res?.roomNo ?? ''),
      guestName,
      company: String(res?.companyName ?? res?.company ?? ''),
      arrivalDate: res?.arrivalDate,
      departureDate: res?.departureDate,
      arrivalTime: res?.arrivalTime,
      birthday: guest?.birthday,
      adults: Number(res?.noAdults) || 0,
      children: Number(res?.noChildren) || 0,
      nationality: String(guest?.nationalityName ?? guest?.nationality ?? ''),
      note: String(res?.note ?? ''),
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

  formatTimeFromSeconds(seconds: any): string {
    const s = Number(seconds);
    if (!Number.isFinite(s) || s < 0) return '';
    const hh = Math.floor(s / 3600);
    const mm = Math.floor((s % 3600) / 60);
    const ss = Math.floor(s % 60);
    return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`;
  }

  private joinName(guest: any): string {
    if (!guest) return '';
    const first = guest?.firstName || '';
    const last = guest?.lastName || '';
    const full = `${last} ${first}`.trim();
    return full || String(guest?.fullName || '').trim();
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
