import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';
import { TblRooms } from '../../../../model/tblRooms';
import { ChangeDetectorRef } from '@angular/core';
import { GroupReservationsService } from 'src/app/_services/groupReservations.service';
import { AbstractControl, Form, FormGroup } from '@angular/forms';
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
  @Input() groupGuestList: any[] = [];
  @Input() resCode: number;
  @Input() formControl: any;
  @Input() isUpdate: boolean;
  @Output() close = new EventEmitter<void>();
  @Output() groupGuestListChange = new EventEmitter<any[]>();
  @Output() roomDataValueChange = new EventEmitter<any[]>();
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
  //lưu giá của các phòng, truyền xuống selectroom
  roomCost: any[] = [];
  constructor(
    private groupService: GroupReservationsService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    console.log('roomDataValue:', this.roomDataValue);

    if (this.arrivalDate && this.departureDate) {
      this.fetchAvailableRooms();
      //console.log('resCode:', this.resCode);
    } else {
      console.warn('arrivalDate hoặc departureDate chưa có giá trị!');
    }
    this.roomData = this.roomDataValue;
    this.loadRoomCost();
    // console.log('data:', this.groupGuestList);
  }
  get autoHeight(): number {
    return this.selectedChildRooms?.length ? 500 : 330;
  }
  loadRoomCost() {
    this.groupService.getAllRoomCost().subscribe(
      (data: any[]) => {
        this.roomCost = data;
        console.log('roomCost:', this.roomCost);
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu chi phí phòng:', error);
      }
    );
  }
  getRemovedRooms(oldData: any[], newData: any[]) {
    const newRoomIds = new Set(
      newData.flatMap((rt) => rt.childRooms.map((room: any) => room.roomCode))
    );

    const removedRooms = oldData.flatMap((rt) =>
      rt.childRooms.filter(
        (room: any) => room.selected === true && !newRoomIds.has(room.roomCode)
      )
    );

    return removedRooms;
  }

  fetchAvailableRooms(): void {
    const arrival = new Date(this.arrivalDate!);
    const departure = new Date(this.departureDate!);

    const previouslySelectedRoomCodes = new Set(
      this.selectedRooms.map((room) => room.roomCode)
    );

    this.groupService
      .getAvailableRooms(arrival, departure, this.resCode)
      .subscribe((data) => {
        this.rooms = data;
        this.sortedRoomCounts = this.groupAndSortRoomsByType(this.rooms);
        this.roomData = this.sortedRoomCounts.map((item) => {
          const childRooms = this.rooms
            .filter((room) => room.roomTypeCode === item.roomTypeCode)
            .map((room) => {
              const isSelected = previouslySelectedRoomCodes.has(room.roomCode);
              return {
                ...room,
                status: room.selected ? 'Đang đặt' : 'Còn trống',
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
        //xử lý thêm là, roomData sẽ là mảng lưu các phòng, sẽ lấy các phòng trống
        //mới nhất và thêm các phòng đã đặt của group reservation đó
        //từ từ hãng cập nhật, kiểm tra roomData mới với lại roomDataValue xem
        //có room nào bị mất chưa, nếu mất rồi thì đưa ra thông báo những room đã mất
        const removedRooms = this.getRemovedRooms(
          this.roomDataValue,
          this.roomData
        );
        if (this.roomDataValue.length != 0) {
          if (removedRooms.length > 0) {
            const roomCodes = removedRooms.map((room) => room.roomCode);
            this.errorMessage = `Các phòng sau đã có người khác đặt: ${roomCodes.join(
              ', '
            )}`;
            this.roomData = this.removeRoomsByCode(
              this.roomDataValue,
              roomCodes
            );
            this.groupGuestListChange.emit(
              this.removeGuestsByRoomCode(this.groupGuestList, roomCodes)
            );
          } else {
            this.errorMessage = '';
            this.roomData = this.roomDataValue;
          }
        }
        // ✅ Cập nhật lại selectedRooms và total
        this.updateSelectedRoomsDataSource();
        this.updateTotalSelectedRooms();

        this.cdr.detectChanges();

        // console.log('group guest list', this.groupGuestList);
        // console.log('Room data with child rooms:', this.roomData);
      });
  }

  removeGuestsByRoomCode(rooms: any, roomCodes: any) {
    const codesToDelete = Array.isArray(roomCodes) ? roomCodes : [roomCodes];
    return rooms.filter((room: any) => !codesToDelete.includes(room.roomCode));
  }

  removeRoomsByCode(roomsData: any, roomCodesToRemove: any) {
    return roomsData
      .map((roomType: any) => {
        const filteredChildRooms = roomType.childRooms.filter(
          (room: any) => !roomCodesToRemove.includes(room.roomCode)
        );
        return {
          ...roomType,
          childRooms: filteredChildRooms,
          available: filteredChildRooms.length,
          remaining: filteredChildRooms.length - roomType.selected,
        };
      })
      .filter((roomType: any) => roomType.childRooms.length > 0); // (Tùy chọn) Xóa roomType nếu không còn childRooms
  }

  handleCellClick(e: any, parentRoom: any) {
    if (e.column?.dataField === 'selected') {
      e.data.selected = !e.data.selected;

      parentRoom.selected = parentRoom.childRooms.filter(
        (room: any) => room.selected
      ).length;
      parentRoom.remaining = parentRoom.available - parentRoom.selected;

      this.updateSelectedRoomsDataSource();
      this.groupGuestList = this.syncRoomData(
        this.roomData,
        this.groupGuestList
      );
      this.groupGuestListChange.emit(this.groupGuestList);
      this.updateTotalSelectedRooms();
      // console.log('roomData:', this.roomData);
      //lấy giá từ roomCost và cộng tổng tiền của các phòng
      this.updateRoomCost();
    }
  }
  updateRoomCost() {
    let totalRate = 0;
    this.selectedRooms.forEach((room: any) => {
      if (room.selected) {
        const cost = this.roomCost.find(
          (c) => c.roomCode == room.roomCode && c.personType == 'Adult'
        );
        // console.log("cost:", cost);

        if (cost) {
          totalRate += cost.cost;
        }
      }
    });
    // console.log('nights:', this.formControl.get('nights')?.valueRate);
    this.formControl.patchValue({
      nightRate: totalRate,
      balancedue: totalRate * this.formControl.get('nights')?.value,
      totalRate: totalRate * this.formControl.get('nights')?.value,
    });
  }
  syncRoomData(object1: any, object2: any) {
    let updatedObject2 = [...object2];
    const roomStatus = new Map();
    object1.forEach((roomType: any) => {
      roomType.childRooms.forEach((room: any) => {
        roomStatus.set(room.roomCode, room.selected);
      });
    });
    // console.log('roomStatus:', roomStatus);
    
    updatedObject2 = updatedObject2.filter((item) => {
      const isSelected = roomStatus.get(item.roomCode);
      if (isSelected === false) {
        return false; // Loại bỏ item này
      }
      return true; // Giữ lại
    });

    object1.forEach((roomType: any) => {
      roomType.childRooms.forEach((room: any) => {
        if (room.selected === true) {
          const exists = updatedObject2.some(
            (item) => item.roomCode === room.roomCode
          );
          if (!exists) {
            // console.log('date:', this.arrivalDate, this.departureDate);
            const cost = this.roomCost.find(
              (c) => c.roomCode == room.roomCode && c.personType == 'Adult'
            );

            const newEntry = {
              manager: 1,
              guestType: 'Người lớn',
              roomCode: room.roomCode,
              arrivalDate: this.arrivalDate,
              departureDate: this.departureDate,
              nights: this.calculateNights(
                this.arrivalDate,
                this.departureDate
              ),
              birthday: room.birthday,
              roomTypeCode: room.roomTypeCode,
              roomTypeId: room.roomTypeId,
              guestName: '',
              dob: null,
              nationalityId: null,
              noAdults: 1,
              noChildren: 0,
              isBreakfast: 1,
              noBreakfast: 1,
              price: 0,
              currency: 'VND',
              note: '',
              id: room.roomCode + Date.now(),
              roomId: room.id,
              nightRate: cost?.cost ?? 0,
              totalRate: cost?.cost ?? 0,
              credit: 0,
              blankDue: cost?.cost ?? 0,
            };
            updatedObject2.push(newEntry);
          }
        }
      });
    });

    return updatedObject2;
  }
  calculateNights(startDate: Date | null, endDate: Date | null): number {
    if (!startDate || !endDate) return 0;
    const start = new Date(startDate);
    const end = new Date(endDate);
    const diffTime = end.getTime() - start.getTime();
    return Math.ceil(diffTime / (1000 * 3600 * 24));
  }
  updateSelectedRoomsDataSource() {
    const selected: any[] = [];
    this.roomData.forEach((group) => {
      selected.push(...group.childRooms.filter((room: any) => room.selected));
    });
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
    this.groupGuestList = this.updateRepresentative(this.groupGuestList);
    if (this.groupGuestList.length > 0) {
      this.isGroupFormVisible = true;
    } else {
      this.errorMessage = 'Không có phòng nào được chọn!';
    }
  }

  updateRepresentative(guests: any) {
    const roomGroups = guests.reduce((acc: any, guest: any) => {
      if (!acc[guest.roomCode]) {
        acc[guest.roomCode] = [];
      }
      acc[guest.roomCode].push(guest);
      return acc;
    }, {});

    const updatedGuests = [];
    for (const roomCode in roomGroups) {
      const roomGuests = roomGroups[roomCode];
      if (roomGuests.length === 1) {
        roomGuests[0].manager = 1;
        updatedGuests.push(roomGuests[0]);
      } else {
        updatedGuests.push(...roomGuests);
      }
    }

    return updatedGuests;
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
    const groupedRooms = new Map<
      string,
      { adults: number; children: number }
    >();
    let totalAdults = 0;
    let totalChildren = 0;

    this.groupGuestList.forEach((row) => {
      const key = row.roomCode;
      if (!groupedRooms.has(key)) {
        groupedRooms.set(key, { adults: 0, children: 0 });
      }
      const current = groupedRooms.get(key)!;
      current.adults += row.guestType == 'Người lớn' ? 1 : 0;
      current.children += row.guestType == 'Trẻ em' ? 1 : 0;
      totalAdults += row.guestType == 'Người lớn' ? 1 : 0;
      totalChildren += row.guestType == 'Trẻ em' ? 1 : 0;
    });
    this.formControl.patchValue({
      adults: totalAdults,
      children: totalChildren,
      rooms: total,
    });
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
    this.errorMessage = '';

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
    this.groupGuestListChange.emit(updatedGuestList);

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
    // console.log('people:', this.totalAdults, this.totalChildren);

    this.updateTotalSelectedRooms();
    this.updateSelectedRoomsDataSource();
  }
}
