import { Component, OnInit } from '@angular/core';
import { forkJoin } from 'rxjs';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { RoomsService } from 'src/app/_services/rooms.service';
import { RouterService } from 'src/app/_services/router.service';

type RoomStatusRow = {
  roomNo: string;
  roomType: string;
  lastName: string;
  firstName: string;
  arrivalDate: any;
  departureDate: any;
  bf: string;
  pax: string;
  status: string;
  note: string;
};

@Component({
  selector: 'app-room-status-report',
  templateUrl: './room-status-report.component.html',
  styleUrls: ['./room-status-report.component.scss'],
})
export class RoomStatusReportComponent implements OnInit {
  reportDate: Date = this.normalizeToNoon(new Date());
  printedAt: Date = new Date();
  isLoading = false;

  rows: RoomStatusRow[] = [];

  constructor(
    private reservationsService: ReservationsService,
    private roomsService: RoomsService,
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
    forkJoin({
      rooms: this.roomsService.getRooms(),
      reservations: this.reservationsService.getReservationByDateRange(date, date),
    }).subscribe({
      next: ({ rooms, reservations }) => {
        const normalizedDate = this.normalizeToMidnight(date);
        const roomList = Array.isArray(rooms) ? rooms : [];
        const dtoList = Array.isArray(reservations) ? reservations : [];

        const sortedRooms = [...roomList].sort((a: any, b: any) => {
          const ra = Number(a?.roomNo);
          const rb = Number(b?.roomNo);
          if (!Number.isNaN(ra) && !Number.isNaN(rb)) return ra - rb;
          return String(a?.roomNo ?? '').localeCompare(String(b?.roomNo ?? ''));
        });

        this.rows = sortedRooms.map((room: any) => {
          const dtoForRoom = dtoList.filter((dto: any) => {
            const r = dto?.reservation;
            const dtoRoom = dto?.room;
            const roomId = Number(room?.id);
            if (!Number.isNaN(roomId) && roomId > 0) {
              if (Number(r?.roomId) === roomId) return true;
              if (Number(dtoRoom?.id) === roomId) return true;
            }
            const roomNo = String(room?.roomNo ?? '');
            const resRoomNo = String(r?.roomNo ?? dtoRoom?.roomNo ?? '');
            return roomNo !== '' && resRoomNo !== '' && roomNo === resRoomNo;
          });

          const pick = this.pickReservationForStatus(dtoForRoom, normalizedDate);

          const base: RoomStatusRow = {
            roomNo: String(room?.roomNo ?? ''),
            roomType: String(room?.roomTypeName ?? ''),
            lastName: '',
            firstName: '',
            arrivalDate: '',
            departureDate: '',
            bf: '',
            pax: '',
            status: pick.status,
            note: '',
          };

          if (!pick.dto) return base;

          const dto = pick.dto;
          const res = dto?.reservation || {};
          const guest = this.pickManagerGuest(dto);

          const pax = (Number(res?.noAdults) || 0) + (Number(res?.noChildren) || 0);
          const bf = this.formatBreakfast(res, pax);

          return {
            ...base,
            lastName: String(guest?.lastName ?? ''),
            firstName: String(guest?.firstName ?? ''),
            arrivalDate: res?.arrivalDate,
            departureDate: res?.departureDate,
            bf,
            pax: pax > 0 ? String(pax) : '',
            note: String(res?.note ?? ''),
          };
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

  formatTime(d: any): string {
    if (!d) return '';
    const date = new Date(d);
    if (Number.isNaN(date.getTime())) return '';
    const hh = String(date.getHours()).padStart(2, '0');
    const mm = String(date.getMinutes()).padStart(2, '0');
    const ss = String(date.getSeconds()).padStart(2, '0');
    return `${hh}:${mm}:${ss}`;
  }

  get totalRooms(): number {
    return this.rows.length;
  }

  private pickReservationForStatus(dtoForRoom: any[], reportDate: Date | null): { dto: any | null; status: string } {
    if (!reportDate) return { dto: null, status: '' };

    const items = Array.isArray(dtoForRoom) ? dtoForRoom : [];

    const overlap = items
      .map((dto: any) => {
        const res = dto?.reservation;
        const a = this.normalizeToMidnight(res?.arrivalDate ? new Date(res.arrivalDate) : null);
        const d = this.normalizeToMidnight(res?.departureDate ? new Date(res.departureDate) : null);
        return { dto, res, a, d };
      })
      .filter(x => x.a && x.d && x.a.getTime() <= reportDate.getTime() && x.d.getTime() >= reportDate.getTime());

    // Prefer checked-in if present
    const checkedIn = overlap.filter(x => Number(x.res?.status) === 3);
    const active = (checkedIn.length > 0 ? checkedIn : overlap)
      .sort((x, y) => (x.a!.getTime() - y.a!.getTime()));

    if (active.length > 0) {
      const best = active[0];
      const isArrival = best.a!.getTime() === reportDate.getTime();
      const isDeparture = best.d!.getTime() === reportDate.getTime();
      if (isDeparture) return { dto: best.dto, status: 'C/O' };
      if (isArrival) return { dto: best.dto, status: 'C/I' };
      return { dto: best.dto, status: 'O/C' };
    }

    const upcoming = items
      .map((dto: any) => {
        const res = dto?.reservation;
        const a = this.normalizeToMidnight(res?.arrivalDate ? new Date(res.arrivalDate) : null);
        return { dto, a };
      })
      .filter(x => x.a && x.a.getTime() > reportDate.getTime())
      .sort((x, y) => x.a!.getTime() - y.a!.getTime());

    if (upcoming.length > 0) return { dto: upcoming[0].dto, status: 'R' };

    return { dto: null, status: '' };
  }

  private pickManagerGuest(dto: any): any {
    const linkGuests = Array.isArray(dto?.linkGuests) ? dto.linkGuests : [];
    const guests = Array.isArray(dto?.guests) ? dto.guests : [];

    const managerLink = linkGuests.find((x: any) => Number(x?.manager) === 1);
    if (managerLink?.guestId) {
      const g = guests.find((x: any) => Number(x?.id) === Number(managerLink.guestId));
      if (g) return g;
    }

    return guests[0] || null;
  }

  private formatBreakfast(res: any, pax: number): string {
    const noBreakfast = Number(res?.noBreakfast);
    if (Number.isFinite(noBreakfast) && noBreakfast > 0) return String(noBreakfast);

    const isBreakfast = Number(res?.isBreakfast);
    if (Number.isFinite(isBreakfast) && isBreakfast > 0) {
      // No explicit quantity; fall back to pax like typical breakfast count.
      return pax > 0 ? String(pax) : '1';
    }

    return '';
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
