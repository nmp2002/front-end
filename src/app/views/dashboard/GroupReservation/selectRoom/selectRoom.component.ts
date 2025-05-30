import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { ReservationsService } from '../../../../_services/reservations.service';
import { TblRooms } from '../../../../model/tblRooms';
import { ChangeDetectorRef } from '@angular/core';
import { GroupMemberComponent } from './groupMember/groupMember.component';
@Component({
  selector: 'app-select-room',
  templateUrl: './selectRoom.component.html',
  styleUrls: ['./selectRoom.component.scss'],
})
export class SelectRoomComponent implements OnInit {
  @Input() isOpenSelectRoom = false;
  @Input() rateTypeId!: number;
  @Input() arrivalDate!: Date | null;
  @Input() departureDate!: Date | null;
  @Input() roomDataValue: any[] = [];
  @Output() close = new EventEmitter<void>();
  @Output() confirmGroupData = new EventEmitter<any[]>();
  @Output() roomDataValueChange = new EventEmitter<any[]>();
  groupGuestList: any[] = [];
  roomData: any[] = [];
  selectedRoomCodes = new Set<string>();
  areaOptions = ['ALL', 'North', 'South', 'East', 'West'];
  dataSource: any[] = [];
  selectedArea = 'ALL';
  totalRooms = 0;
  rooms: TblRooms[] = [];
  errorMessage: string = '';
  sortedRoomCounts: {
    roomTypeCode: string;
    roomTypeName: string;
    count: number;
  }[] = [];

  totalSelectedRooms: number = 0;
  selectedRooms: any[] = [];
  selectedChildRooms: any[] = [];
  selectedRowData: any;
  isGroupFormVisible = false; // Điều khiển hiển thị component con
  groupFormData: any[] = []; // Dữ liệu nhận về từ GroupMemberComponent
  selectedTabIndex: number = 0;
  constructor(
    private roomService: ReservationsService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    console.log('roomDataValue:', this.roomDataValue);

    if (this.arrivalDate && this.departureDate) {
      this.fetchAvailableRooms();
    } else {
      console.warn('arrivalDate hoặc departureDate chưa có giá trị!');
    }
    this.roomData = this.roomDataValue;
    //console.log('room data: selectRoom', this.roomDataValue);
  }
  get autoHeight(): number {
    return this.selectedChildRooms?.length ? 500 : 330;
  }

  getRemovedRooms(oldData: any[], newData: any[]) {
    const newRoomIds = new Set(
      newData.flatMap((rt) => rt.childRooms.map((room: any) => room.roomCode))
    );
    const removedRooms = oldData.flatMap((rt) =>
      rt.childRooms.filter((room: any) => !newRoomIds.has(room.roomCode))
    );
    return removedRooms;
  }

  fetchAvailableRooms(): void {
    const arrival = this.arrivalDate!;
    const departure = this.departureDate!;

    const previouslySelectedRoomCodes = new Set(
      this.roomDataValue.map((room) => room.roomCode)
    );

    this.roomService.getRoomsAvailable(arrival, departure).subscribe((data) => {
      this.rooms = data;
      this.sortedRoomCounts = this.groupAndSortRoomsByType(this.rooms);
      this.roomData = this.sortedRoomCounts.map((item) => {
        const childRooms = this.rooms
          .filter((room) => room.roomTypeCode === item.roomTypeCode)
          .map((room) => {
            const isSelected = previouslySelectedRoomCodes.has(room.roomCode);
            return {
              ...room,
              status: 'Còn trống',
              selected: isSelected,
            };
          });

        const selectedCount = childRooms.filter((r) => r.selected).length;
        return {
          roomType: item.roomTypeCode,
          available: item.count,
          roomTypeName: item.roomTypeName,
          selected: selectedCount,
          remaining: item.count - selectedCount,
          childRooms: childRooms,
        };

      });

      //từ từ hãng cập nhật, kiểm tra roomData mới với lại roomDataValue xem
      //có room nào bị mất chưa, nếu mất rồi thì đưa ra thông báo những room đã mất
      const removedRooms = this.getRemovedRooms(
        this.roomDataValue,
        this.roomData
      );
      if (removedRooms.length > 0) {
        const roomCodes = removedRooms.map((room) => room.roomCode);
        this.errorMessage = `Các phòng sau đã có người khác đặt: ${roomCodes.join(', ')}`;
      } else this.errorMessage = 'Các phòng đã chọn vẫn còn trống!';
      // ✅ Cập nhật lại selectedRooms và total
      this.updateSelectedRoomsDataSource();
      this.updateTotalSelectedRooms();

      this.cdr.detectChanges();

      console.log('Available rooms:', this.rooms);
      console.log('Room data with child rooms:', this.roomData);
    });
  }

  handleCellClick(e: any, parentRoom: any) {
    if (e.column?.dataField === 'selected') {
      e.data.selected = !e.data.selected;

      parentRoom.selected = parentRoom.childRooms.filter(
        (room: any) => room.selected
      ).length;
      parentRoom.remaining = parentRoom.available - parentRoom.selected;

      this.updateTotalSelectedRooms();
      this.updateSelectedRoomsDataSource();
    }
  }
  updateSelectedRoomsDataSource() {
    const selected: any[] = [];
    this.roomData.forEach((group) => {
      selected.push(...group.childRooms.filter((room: any) => room.selected));
    });
    console.log('roomdata', this.roomData);
    this.selectedRooms = selected;
    this.dataSource = [...this.selectedRooms];
  }

  onTabChanged(e: any) {
    if (e.previousValue === 1 && e.value === 0) {
      this.fetchAvailableRooms();
    }
  }

  openGroupMembersForm() {
    this.selectedRooms = [];

    this.roomData.forEach((group) => {
      const selected = group.childRooms.filter((room: any) => room.selected);

      selected.forEach((room: any) => {
        room.arrivalDate = this.arrivalDate;
        room.departureDate = this.departureDate;
      });

      this.selectedRooms.push(...selected);
    });

    // Gộp phòng mới vào groupGuestList (nếu chưa tồn tại)
    this.selectedRooms.forEach((room) => {
      const exists = this.groupGuestList.some(
        (g) => g.roomCode === room.roomCode
      );
      if (!exists) {
        this.groupGuestList.push(room);
      }
    });

    if (this.groupGuestList.length > 0) {
      this.isGroupFormVisible = true;
    } else {
      console.warn('Không có phòng nào được chọn!');
    }
  }

  onGroupFormClosed() {
    this.isGroupFormVisible = false;
  }

  updateTotalSelectedRooms() {
    let total = 0;
    this.roomData.forEach((roomGroup: any) => {
      total += roomGroup.childRooms.filter((r: any) => r.selected).length;
    });
    this.totalSelectedRooms = total;
  }

  groupAndSortRoomsByType(
    rooms: TblRooms[]
  ): { roomTypeCode: string; roomTypeName: string; count: number }[] {
    const groupedMap = new Map<
      string,
      { roomTypeCode: string; roomTypeName: string; count: number }
    >();

    rooms.forEach((room) => {
      const code = room.roomTypeCode;
      const name = room.roomTypeName;
      if (!groupedMap.has(code)) {
        groupedMap.set(code, {
          roomTypeCode: code,
          roomTypeName: name,
          count: 1,
        });
      } else {
        groupedMap.get(code)!.count++;
      }
    });

    return Array.from(groupedMap.values()).sort((a, b) =>
      a.roomTypeCode.localeCompare(b.roomTypeCode)
    );
  }

  onRoomRowClick(e: any): void {
    this.selectedRowData = e.data;
    this.selectedChildRooms = e.data.childRooms || [];
  }


  closeDialog() {
    this.roomDataValueChange.emit(this.roomData);
    this.close.emit();
  }
  onGroupDataConfirmed(updatedGuestList: any[]) {
    this.groupGuestList = updatedGuestList; // chứa đầy đủ thông tin đã nhập
    this.isGroupFormVisible = false;
    this.confirmGroupData.emit(updatedGuestList);

    // Cập nhật lại selectedRooms và đồng bộ với roomData
    this.selectedRooms = [...updatedGuestList];
    this.roomData.forEach((group) => {
      group.childRooms.forEach((room: any) => {
        room.selected = this.groupGuestList.some(
          (guest) => guest.roomCode === room.roomCode
        );
      });
      group.selected = group.childRooms.filter((r: any) => r.selected).length;
      group.remaining = group.available - group.selected;
    });

    this.updateTotalSelectedRooms();
    this.updateSelectedRoomsDataSource();
  }
}
