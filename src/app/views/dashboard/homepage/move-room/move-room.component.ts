import { Component, EventEmitter, Input, OnChanges, Output, SimpleChanges } from '@angular/core';
import Swal from 'sweetalert2';
import { ReservationsService } from 'src/app/_services/reservations.service';
import { TblRateType } from 'src/app/model/TblRateType';

@Component({
  selector: 'app-move-room',
  templateUrl: './move-room.component.html',
  styleUrls: ['./move-room.component.scss'],
})
export class MoveRoomComponent implements OnChanges {
  @Input() isVisible: boolean = false;
  @Output() isVisibleChange = new EventEmitter<boolean>();

  @Input() selectedReservation: any;
  @Input() roomsList: any[] = [];

  @Output() onConfirm = new EventEmitter<{
    toRoomId: number;
    note: string;
    arrivalDate: Date;
    departureDate: Date;
    rateTypeId: number | null;
  }>();

  availableRooms: any[] = [];
  isLoadingRooms = false;

  rateTypes: TblRateType[] = [];
  isLoadingRateTypes = false;

  // Current (read-only)
  fromRoomId: number | null = null;
  currentRateTypeId: number | null = null;
  currentRoomTypeName = '';
  currentNightRate: number = 0;
  currentNights: number = 0;

  // Adjustment (editable)
  adjArrivalDate: Date = new Date();
  adjDepartureDate: Date = new Date();
  adjRateTypeId: number | null = null;
  toRoomId: number | null = null;
  adjRoomTypeName = '';
  adjNightRate: number = 0;
  adjNights: number = 0;

  note = '';

  constructor(private reservationsService: ReservationsService) {}

  private normalizeToNoon(date: Date): Date {
    const d = new Date(date);
    d.setHours(12, 0, 0, 0);
    return d;
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['isVisible'] && this.isVisible) {
      this.resetFormFromReservation();
      this.loadRateTypes();
      this.loadAvailableRooms();
      this.syncAdjustmentDerivedFields();
    }

    if (changes['roomsList'] && !this.isVisible) {
      // keep a reasonable fallback list ready
      this.availableRooms = Array.isArray(this.roomsList) ? [...this.roomsList] : [];
    }
  }

  private resetFormFromReservation(): void {
    const currentRoomId = this.selectedReservation?.roomId;
    this.fromRoomId = currentRoomId != null ? Number(currentRoomId) : null;
    this.currentRateTypeId = this.selectedReservation?.rateTypeId != null ? Number(this.selectedReservation.rateTypeId) : null;
    this.currentRoomTypeName = String(this.selectedReservation?.roomTypeName || '');
    this.currentNightRate = this.pickNightRate(this.selectedReservation);
    this.currentNights = this.pickNights(this.selectedReservation);

    // Adjustment defaults:
    // - Arrival date = today (effective move date)
    // - Departure date = original departure date
    this.adjArrivalDate = this.normalizeToNoon(new Date());
    this.adjDepartureDate = this.selectedReservation?.departureDate
      ? this.normalizeToNoon(new Date(this.selectedReservation.departureDate))
      : this.normalizeToNoon(new Date());
    this.adjRateTypeId = this.currentRateTypeId;

    this.toRoomId = null;
    this.adjRoomTypeName = '';
    this.adjNightRate = 0;
    this.adjNights = 0;
    this.note = '';
  }

  private pickNightRate(res: any): number {
    const candidates = [res?.nightRate, res?.cost, res?.totalRate];
    for (const v of candidates) {
      if (v != null && !Number.isNaN(Number(v))) return Number(v);
    }
    return 0;
  }

  private pickNights(res: any): number {
    if (res?.nights != null && !Number.isNaN(Number(res.nights))) return Number(res.nights);
    const a = res?.arrivalDate ? new Date(res.arrivalDate) : null;
    const d = res?.departureDate ? new Date(res.departureDate) : null;
    return this.calculateNights(a, d);
  }

  private calculateNights(arrival: Date | null, departure: Date | null): number {
    if (!arrival || !departure) return 0;
    const start = new Date(arrival);
    const end = new Date(departure);
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);
    const diffMs = end.getTime() - start.getTime();
    const nights = Math.round(diffMs / (24 * 60 * 60 * 1000));
    return nights >= 0 ? nights : 0;
  }

  private formatDateToDDMMMYY(date: Date): string {
    const options = {
      year: '2-digit',
      month: 'short',
      day: '2-digit',
    } as const;
    return date
      .toLocaleDateString('en-GB', options)
      .replace(/ /g, '-')
      .toUpperCase();
  }

  private loadRateTypes(): void {
    this.isLoadingRateTypes = true;
    this.reservationsService.getRateType().subscribe({
      next: (types: TblRateType[]) => {
        this.rateTypes = Array.isArray(types) ? types : [];
        this.isLoadingRateTypes = false;
      },
      error: () => {
        this.rateTypes = [];
        this.isLoadingRateTypes = false;
      },
    });
  }

  private loadAvailableRooms(): void {
    const arrivalDate = this.adjArrivalDate || (this.selectedReservation?.arrivalDate ? new Date(this.selectedReservation.arrivalDate) : null);
    const departureDate = this.adjDepartureDate || (this.selectedReservation?.departureDate ? new Date(this.selectedReservation.departureDate) : null);

    if (!arrivalDate || !departureDate) {
      this.availableRooms = Array.isArray(this.roomsList) ? [...this.roomsList] : [];
      return;
    }

    this.isLoadingRooms = true;
    this.reservationsService
      .getRoomsAvailable(new Date(arrivalDate), new Date(departureDate))
      .subscribe({
        next: (rooms: any[]) => {
          this.availableRooms = Array.isArray(rooms) ? rooms : [];
          this.isLoadingRooms = false;
        },
        error: () => {
          this.availableRooms = Array.isArray(this.roomsList) ? [...this.roomsList] : [];
          this.isLoadingRooms = false;
        },
      });
  }

  onAdjArrivalChanged(value: any): void {
    this.adjArrivalDate = value ? new Date(value) : new Date();
    this.syncAdjustmentDerivedFields();
    this.loadAvailableRooms();
    this.refreshAdjustedNightRate();
  }

  onAdjDepartureChanged(value: any): void {
    this.adjDepartureDate = value ? new Date(value) : new Date();
    this.syncAdjustmentDerivedFields();
    this.loadAvailableRooms();
  }

  onAdjRateTypeChanged(value: any): void {
    this.adjRateTypeId = value != null ? Number(value) : null;
    this.refreshAdjustedNightRate();
  }

  onToRoomChanged(value: any): void {
    this.toRoomId = value != null ? Number(value) : null;
    const room = (this.availableRooms || []).find((r: any) => Number(r?.id) === Number(this.toRoomId));
    this.adjRoomTypeName = room?.roomTypeName ? String(room.roomTypeName) : '';
    this.refreshAdjustedNightRate();
  }

  private syncAdjustmentDerivedFields(): void {
    this.adjNights = this.calculateNights(this.adjArrivalDate, this.adjDepartureDate);
  }

  private refreshAdjustedNightRate(): void {
    if (!this.toRoomId || !this.adjArrivalDate) {
      this.adjNightRate = 0;
      return;
    }

    const arrivalStr = this.formatDateToDDMMMYY(this.adjArrivalDate);
    const rateTypeId = this.adjRateTypeId != null ? Number(this.adjRateTypeId) : undefined;
    this.reservationsService.getRoomDetails(Number(this.toRoomId), arrivalStr, rateTypeId).subscribe({
      next: (data: any) => {
        const value = data?.cost ?? data?.nightRate ?? data?.price ?? null;
        this.adjNightRate = value != null && !Number.isNaN(Number(value)) ? Number(value) : 0;
      },
      error: () => {
        this.adjNightRate = 0;
      },
    });
  }

  clearForm(): void {
    this.toRoomId = null;
    this.adjRoomTypeName = '';
    this.adjNightRate = 0;
    this.note = '';
  }

  close(): void {
    this.isVisible = false;
    this.isVisibleChange.emit(false);
  }

  confirm(): void {
    const fromRoomId = this.fromRoomId;
    const toRoomId = this.toRoomId;

    if (!toRoomId) {
      Swal.fire({
        icon: 'warning',
        title: 'Thiếu thông tin',
        text: 'Vui lòng chọn phòng chuyển đến.',
      });
      return;
    }

    if (fromRoomId != null && Number(toRoomId) === Number(fromRoomId)) {
      Swal.fire({
        icon: 'warning',
        title: 'Không hợp lệ',
        text: 'Phòng chuyển đến phải khác phòng hiện tại.',
      });
      return;
    }

    this.onConfirm.emit({
      toRoomId: Number(toRoomId),
      note: this.note || '',
      arrivalDate: this.adjArrivalDate,
      departureDate: this.adjDepartureDate,
      rateTypeId: this.adjRateTypeId,
    });
    this.close();
  }
}
