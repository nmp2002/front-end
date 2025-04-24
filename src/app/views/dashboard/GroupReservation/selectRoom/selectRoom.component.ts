import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { ReservationsService } from '../../../../_services/reservations.service';
import { TblRooms } from '../../../../model/tblRooms';
import { ChangeDetectorRef } from '@angular/core';
@Component({
  selector: 'app-select-room',
  templateUrl: './selectRoom.component.html',
  styleUrls: ['./selectRoom.component.scss'],
})
export class SelectRoomComponent implements OnInit {
  @Input() isOpenSelectRoom = false;
  @Input() arrivalDate!: Date | null;
  @Input() departureDate!: Date | null;
  @Output() close = new EventEmitter<void>();
  selectedRoomCodes = new Set<string>();
  roomData: any[] = [];
  areaOptions = ['ALL', 'North', 'South', 'East', 'West'];
  selectedArea = 'ALL';
  totalRooms = 0;
  rooms: TblRooms[] = [];
  sortedRoomCounts: { roomTypeCode: string, count: number }[] = [];
  totalSelectedRooms: number = 0;

  constructor(
    private roomService: ReservationsService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    if (this.arrivalDate && this.departureDate) {
      this.fetchAvailableRooms();
    } else {
      console.warn('arrivalDate hoặc departureDate chưa có giá trị!');
    }
  }

  fetchAvailableRooms(): void {
    const arrival = this.arrivalDate!;
    const departure = this.departureDate!;

    this.roomService.getRoomsAvailable(arrival, departure).subscribe((data) => {
      this.rooms = data;

      // Group rooms by type
      this.sortedRoomCounts = this.groupAndSortRoomsByType(this.rooms);

      // Prepare roomData with childRooms
      this.roomData = this.sortedRoomCounts.map(item => ({
        roomType: item.roomTypeCode,
        available: item.count,
        selected: 0,
        remaining: item.count,
        childRooms: this.rooms.filter(room => room.roomTypeCode === item.roomTypeCode) .map(room => ({
          ...room,
          status: 'Còn trống' ,
          selected: false
        }))
      }));

      this.cdr.detectChanges();

      console.log('Available rooms:', this.rooms);
      console.log('Sorted and grouped room counts:', this.sortedRoomCounts);
      console.log('Room data with child rooms:', this.roomData);
    });
  }
  onRoomSelected(parentRoom: any, selectedChild: any, value: boolean) {
    // Cập nhật trạng thái đã chọn cho phòng con
    selectedChild.selected = value;

    // Cập nhật số lượng phòng đã chọn trong nhóm phòng
    const selectedCount = parentRoom.childRooms.filter((r: any) => r.selected).length;
    parentRoom.selected = selectedCount;

    // Cập nhật số lượng phòng đã chọn tổng cộng
    this.updateTotalSelectedRooms();

    // In ra console để kiểm tra
    console.log(`>> Loại phòng: ${parentRoom.roomType}, đã chọn: ${selectedCount}`);
  }


  onCheckboxClicked(event: any): void {
    console.log('Checkbox clicked!', event);
  }



  updateTotalSelectedRooms() {
    let total = 0;

    // Duyệt qua từng nhóm phòng và tính tổng số phòng đã chọn
    this.roomData.forEach((roomGroup: any) => {
      roomGroup.selected = 0;  // Reset lại số phòng đã chọn của nhóm phòng
      roomGroup.childRooms.forEach((room: any) => {
        if (room.selected) {
          roomGroup.selected += 1;
          total += 1;
        }
      });

      // Cập nhật lại số phòng còn trống trong nhóm
      roomGroup.remaining = roomGroup.available - roomGroup.selected;
    });

    // Cập nhật tổng số phòng đã chọn
    this.totalSelectedRooms = total;

    // In ra console để kiểm tra
    console.log(`===> Tổng số phòng đã chọn: ${this.totalSelectedRooms}`);
  }




  groupAndSortRoomsByType(rooms: TblRooms[]): { roomTypeCode: string, count: number }[] {
    const grouped = rooms.reduce((acc, room) => {
      acc[room.roomTypeCode] = (acc[room.roomTypeCode] || 0) + 1;
      return acc;
    }, {} as { [key: string]: number });

    return Object.entries(grouped)
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([roomTypeCode, count]) => ({ roomTypeCode, count }));
  }

  onBack() {
    console.log('Back button clicked');
  }

  onNext() {
    console.log('Next button clicked');
  }

  closeDialog() {
    this.close.emit();
  }
}
