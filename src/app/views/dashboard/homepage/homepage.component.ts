import { Component, AfterViewInit, ViewEncapsulation } from '@angular/core';
import { DayPilot } from 'daypilot-pro-angular';
import { MatDialog } from '@angular/material/dialog';
import { ReservationsService } from '../../../_services/reservations.service';
import { RoomsService } from '../../../_services/rooms.service';
import { Router } from '@angular/router';
import { ReservationStateService } from '../../../_services/reservationState.service';
import { ReservationInfoDTO } from 'src/app/model/ReservationInfoDTO';
import Swal from 'sweetalert2';
import { TblRoomArea } from 'src/app/model/TblRoomArea';
import { TblRoomTypes } from 'src/app/model/TblRoomTypes';
interface Floor {
  id: number | string;
  name: string;
}
@Component({
  selector: 'app-homepage',
  templateUrl: './homepage.component.html',
  styleUrls: ['./homepage.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
})
export class HomepageComponent implements AfterViewInit {
  isDetailPopupVisible = false;
  detailReservation: any = {};
  dp: DayPilot.Scheduler;
  selectedDate: string | number | Date = new Date();
  isServicePopupVisible = false;
  selectedEventId: string | null = null;
  selectedRoomId: string | null = null;
  allEvents: any[] = [];
  roomsList: any[] = [];
  floorList: Floor[] = [];
  skipRoomSelect = false;
  suppressRoomSelect = false;
  suppressFloorSelect = false; // Thêm biến cờ để ngăn onFloorChanged
  viewMode: 'day' | 'hour' = 'day';
  selectedReservation: any = {};
  selectedEventData: any; // Khai báo biến dùng để truyền vào app-service
  dataRoomArea: { id: number | undefined; name: string | undefined }[] = [];
  dataRoomTypes: { id: string | undefined; name: string | undefined }[] = [];
  statusList = [
    { label: 'Exp Arr', color: 'rgb(116, 145, 189)', count: 4 },
    { label: 'No Show', color: 'rgb(85,150,126)', count: 2 },
    { label: 'Res', color: 'rgb(230,203,136)', count: 6 },
    { label: 'Confirmed', color: 'rgb(250,126,2)', count: 10 },
    { label: 'Deposit', color: 'rgb(189,190,1)', count: 8 },
    { label: 'Day Use', color: 'rgb(247,254,122)', count: 3 },
    { label: 'F.O.C', color: 'rgb(248,21,255)', count: 1 },
    { label: 'In House', color: 'rgb(149,99,194)', count: 15 },
    { label: 'Exp Dept', color: 'rgb(148,240,7)', count: 0 },
    { label: 'Vacant Dirty', color: 'rgb(5,249,249)', count: 5 },
    { label: '000', color: 'red', count: 7 },
    { label: 'Vacant Ready', color: '#ffffff', count: 9 },
  ];
  injector: any;

  constructor(
    private dialog: MatDialog,
    private reservationsService: ReservationsService,
    private roomsService: RoomsService,
    private router: Router,
    private reservationStateService: ReservationStateService
  ) {}

  ngAfterViewInit(): void {
    this.loadArea();
    this.loadRoomType();
    this.initializeScheduler();
  }
  loadArea(): void {
    this.reservationsService.getRoomArea().subscribe(
      (data: TblRoomArea[]) => {
        this.dataRoomArea = data.map((source) => ({
          id: source.id ? Number(source.id) : undefined,
          name: source.name,
        }));
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu guest type:', error);
      }
    );
  }
  loadRoomType(): void {
    this.reservationsService.getRoomType().subscribe(
      (data: TblRoomTypes[]) => {
        const sortedData = data
          .slice()
          .sort((a, b) => (Number(a.pos) ?? 0) - (Number(b.pos) ?? 0));
        this.dataRoomTypes = sortedData.map((source) => ({
          id: source.id ? source.id.toString() : undefined,
          name: source.name,
        }));
      },
      (error) => {
        console.error('Lỗi khi lấy dữ liệu guest type:', error);
      }
    );
  }
  initializeScheduler(): void {
    const today = DayPilot.Date.today();
    const yesterday = today.addDays(-1);
    let lastResizeOldStart: Date | null = null;
    let lastResizeOldEnd: Date | null = null;
    this.dp = new DayPilot.Scheduler('dp', {
      startDate: yesterday,
      days: 365,
      scale: 'CellDuration',
      timeHeaders: [
        { groupBy: 'Month', format: 'MMMM yyyy' },
        { groupBy: 'Day', format: 'd' },
        { groupBy: 'Cell', format: ' ' },
      ],
      cellDuration: 720,
      height: 500,
      treeEnabled: true,
      scrollDelayCells: 100,
      eventMovingStartEndEnabled: true,
      eventClickHandling: 'Select',
      rectangleSelectMode: 'Free',
      rectangleSelectHandling: 'EventSelect',
      rowHeaderColumns: [
        { title: 'Room', width: 30 },
        { title: 'Type', width: 30, display: 'type' },
        { title: 'Status', width: 40, display: 'status' },
      ],
      eventDoubleClickHandling: 'Enabled',
      onEventDoubleClick: (args) => this.onReservationDoubleClick(args),
      onEventRightClick: (args) => this.onTimeRangeRightClick(args),
      onTimeRangeRightClick: (args) => this.onTimeRangeRightClick(args),
      onEventMoving: (args) => {
        const yesterday = DayPilot.Date.today().addDays(-1);
        if (args.start.getDatePart().toString() === yesterday.toString()) {
          args.allowed = false;
        }
      },
      onBeforeRowHeaderRender: (args) => {
        if (args.row.id === this.selectedRoomId) {
          args.row.cssClass =
            (args.row.cssClass || '') + ' dp-resource-selected';
        }
      },
      onEventResizing: (args) => {
        const yesterday = DayPilot.Date.today().addDays(-1);
        lastResizeOldStart = args.e.data.start.toDate();
        lastResizeOldEnd = args.e.data.end.toDate();

        if (
          args.start.getDatePart().toString() === yesterday.toString() ||
          args.end.getDatePart().toString() === yesterday.toString()
        ) {
          args.allowed = false;
        }
      },
      onTimeRangeSelected: (args) => {
        const yesterday = DayPilot.Date.today().addDays(-1);

        if (args.start.getDatePart().toString() === yesterday.toString()) {
          this.dp.clearSelection();
          return;
        }
        const eventsInRange = this.dp.events
          .forRange(args.start, args.end)
          .filter((ev) => {
            const resource =
              typeof ev.resource === 'function' ? ev.resource() : ev.resource;
            return resource === args.resource;
          });
        if (eventsInRange.length > 0) {
          this.dp.clearSelection();
          return;
        }
        // Lưu id của event được chọn trước đó
        const previouslySelectedId = this.selectedEventId;

        // Reset selected
        this.selectedEventId = null;
        this.selectedReservation = {};

        // Nếu có event đã được chọn trước, gọi update riêng cho nó
        if (previouslySelectedId) {
          const previousEvent = this.dp.events.list.find(
            (e) => e.id === previouslySelectedId
          );
          if (previousEvent) {
            this.dp.events.update(previousEvent);
          }
        }

        console.log('Vùng trống vừa được chọn:', args.start, args.end);
      },

      onEventResized: async (args) => {
        const eventId = args.e.id();
        const newStart = args.newStart.toDate();
        const newEnd = args.newEnd.toDate();
        const oldStart = lastResizeOldStart ?? newStart;
        const oldEnd = lastResizeOldEnd ?? newEnd;
        // console.log('Event ID:', eventId);
        // console.log('Old Start:', oldStart);
        // console.log('Old End:', oldEnd);
        // console.log('New Start:', newStart);
        // console.log('New End:', newEnd);
        if (newEnd > oldEnd) {
          // Kéo phải: Gia hạn ngày đi
          const result = await Swal.fire({
            icon: 'question',
            title: 'Gia hạn phòng',
            text: 'Bạn có muốn gia hạn thêm phòng này không?',
            showCancelButton: true,
            confirmButtonText: 'Đồng ý',
            cancelButtonText: 'Hủy',
          });

          if (result.isConfirmed) {
            this.reservationsService
              .updateReservationDates(Number(eventId), newStart, newEnd)
              .subscribe(
                () => {
                  this.dp.message('Cập nhật thành công!');
                  this.loadSchedulerData();
                },
                () => {
                  this.dp.message('Không thể cập nhật ngày đặt phòng!');
                  this.loadSchedulerData();
                }
              );
          } else {
            this.dp.message('Đã hủy thao tác gia hạn.');
            this.loadSchedulerData();
          }
        } else if (newStart < oldStart) {
          // Kéo trái: Thay đổi ngày đến
          const result = await Swal.fire({
            icon: 'question',
            title: 'Thay đổi ngày đến',
            text: 'Bạn có muốn thay đổi ngày đến cho phòng này không?',
            showCancelButton: true,
            confirmButtonText: 'Đồng ý',
            cancelButtonText: 'Hủy',
          });

          if (result.isConfirmed) {
            this.reservationsService
              .updateReservationDates(Number(eventId), newStart, newEnd)
              .subscribe(
                () => {
                  this.dp.message('Cập nhật thành công!');
                  this.loadSchedulerData();
                },
                () => {
                  this.dp.message('Không thể cập nhật ngày đặt phòng!');
                  this.loadSchedulerData();
                }
              );
          } else {
            this.dp.message('Đã hủy thao tác thay đổi ngày đến.');
            this.loadSchedulerData();
          }
        } else {
          this.dp.message('Không có thay đổi hoặc ngày kết thúc không hợp lệ.');
          this.loadSchedulerData();
        }
      },

      onRectangleSelect: (args) => {
        console.log('Rectangle selection started:', args);
        this.dp.multiselect.clear();
      },
      onBeforeTimeHeaderRender: (args) => this.onBeforeTimeHeaderRender(args),

      onEventClick: (args) => this.onReservationClick(args),
      onBeforeCellRender: (args) => {
        const cell = args.cell;
        const cellDateStr = cell.start.toString('yyyy-MM-dd');
        const yesterdayStr = DayPilot.Date.today()
          .addDays(-1)
          .toString('yyyy-MM-dd');

        // Màu trắng cho cuối tuần
        if (
          cell.start.getDayOfWeek() === 6 ||
          cell.start.getDayOfWeek() === 0
        ) {
          (cell as any).backColor = 'white';
        }

        // Màu xám cho ngày hôm qua
        if (cellDateStr === yesterdayStr) {
          (cell as any).backColor = '#d3d3d3'; // xám nhạt
        }
      },
      onBeforeEventRender: (args) => {
        const status = args.data['reservationData']?.status;
        const isConfirmed = args.data['reservationData']?.isConfirmed;
        const depositPaid = args.data['reservationData']?.depositPaid;
        const arrivalDate = new Date(args.data['reservationData']?.arrivalDate);
        const departureDate = new Date(
          args.data['reservationData']?.departureDate
        );
        const lateCheckOut = args.data['reservationData']?.lateCheckOut;
        const earlyCheckIn = args.data['reservationData']?.earlyCheckIn;
        const today = new Date();
        const isPastArrival = arrivalDate < today && status === 1;
        const endDate = new Date(args.data.end as string | number | Date); // Ép kiểu rõ ràng
        const yesterdayDate = new Date();
        yesterdayDate.setDate(yesterdayDate.getDate() - 1);

        // Ẩn event nếu ngày kết thúc = hôm qua
        if (departureDate.toDateString() === yesterdayDate.toDateString()) {
          args.data.hidden = true;
          return;
        }

        // So sánh ngày (bỏ phần giờ)
        const isToday = arrivalDate.toDateString() === today.toDateString();
        const isTodayDeparture =
          departureDate.toDateString() === today.toDateString();
        switch (status) {
          case 1:
            if (isToday) {
              args.data.backColor = 'rgb(116, 145, 189)';
              args.data.fontColor = '#000000';
            } else if (isPastArrival) {
              args.data.backColor = 'rgb(85,150,126)';
              args.data.fontColor = '#ffffff';
            } else if (lateCheckOut === '1') {
              args.data.backColor = 'rgb(148,240,7)';
              args.data.fontColor = '#000000';
            } else if (depositPaid > 0) {
              args.data.backColor = 'rgb(189,190,1)';
              args.data.fontColor = '#000000';
            } else if (isConfirmed === '1') {
              args.data.backColor = 'rgb(250,126,2)';
              args.data.fontColor = '#000000';
            } else {
              args.data.backColor = 'rgb(230,203,136)';
              args.data.fontColor = '#666';
            }
            break;
          case 2:
            args.data.backColor = 'rgb(189,190,1)';
            break;
          case 3:
            if (isTodayDeparture) {
              args.data.backColor = 'rgb(148,240,7)';
              args.data.fontColor = '#000000';
            } else {
              args.data.backColor = 'rgb(149,99,194)';
            }
            break;
          default:
            args.data.backColor = '#e0e0e0';
            break;
        }

        args.data.barHidden = true;
        // ⭐ Thêm đoạn này vào cuối hàm:
        if (args.data.id === this.selectedEventId) {
          args.data.cssClass =
            (args.data.cssClass || '') + ' selected-event-border';
        }
      },
    });
    this.dp.init();
    this.dp.scrollTo(yesterday);
    this.loadSchedulerData();
  }
  onViewModeChange(e: any) {
    const selectedId = e.itemData.id;
    this.viewMode = selectedId === 1 ? 'hour' : 'day';
  }
  onBeforeTimeHeaderRender(args: any): void {
    const headerDate = args.header.start.toDate();
    const dayOfWeek = headerDate.getDay(); // 0: Chủ Nhật, 6: Thứ Bảy

    // Chỉ áp dụng cho nhóm Day (dòng có số ngày)
    if (args.header.level === 1) {
      if (dayOfWeek === 0 || dayOfWeek === 6) {
        args.header.html = `<span style="color: red;">${headerDate.getDate()}</span>`;
      } else {
        args.header.html = `${headerDate.getDate()}`;
      }
    }
    if (args.header.level === 2) {
      // "Cell" level
      const cellStart = new Date(args.header.start.value);

      const dayStart = new Date(cellStart);
      dayStart.setHours(0, 0, 0, 0);

      const dayEnd = new Date(dayStart);
      dayEnd.setHours(23, 59, 59, 999);

      const totalRooms = this.roomsList.length;
      // Tập hợp các phòng đã được đặt trong ngày
      const occupiedRooms = new Set<string>();
      for (const event of this.allEvents) {
        const start = new Date(event.start);
        const end = new Date(event.end);

        if (start < dayEnd && end > dayStart) {
          occupiedRooms.add(event.resource);
        }
      }

      const count = totalRooms - occupiedRooms.size;
      const totalOccupiedRooms = occupiedRooms.size;
      const percent =
        totalRooms > 0
          ? Math.round((totalOccupiedRooms / totalRooms) * 100)
          : 0;

      // Xác định ô cell là ô đầu tiên hay thứ hai trong ngày
      const cellHour = cellStart.getHours();
      if (cellHour === 0) {
        args.header.html = `<div style="text-align:center; font-weight:bold;">${count}</div>`;
      } else {
        args.header.html = `<div style="text-align:center; color:#0a84ff;">${percent}%</div>`;
      }
    }
  }

  loadSchedulerData(): void {
    this.roomsService.getRooms().subscribe((rooms: any[]) => {
      if (!rooms || rooms.length === 0) return;
      this.roomsList = rooms;
      this.floorList = Array.from(new Set(rooms.map((room) => room.floor))).map(
        (floor) => ({ id: floor, name: floor.toString() })
      );
      const resources = rooms.map((room) => ({
        id: room.id.toString(),
        name: room.roomNo,
        type: room.roomTypeCode,
        status: room.status,
      }));

      this.reservationsService
        .getAllReservation()
        .subscribe((dtos: ReservationInfoDTO[]) => {
          // ...existing code...
          const today = new Date();
          today.setHours(0, 0, 0, 0);
          const allEvents = dtos
            .map((dto) => {
              const reservation = dto.reservation;
              const guests = dto.guests;
              const linkGuests = dto.linkGuests;
              const rooms = dto.room;
              let arrival = new Date(reservation.arrivalDate);
              let departure = new Date(reservation.departureDate);

              // Nếu là day use (ngày đến = ngày đi)
              if (
                arrival.toDateString() === departure.toDateString() &&
                reservation.arrivalTime &&
                reservation.departureTime
              ) {
                function secondsToTimeString(seconds: number | string): string {
                  if (typeof seconds === 'string') return seconds;
                  const h = Math.floor(Number(seconds) / 3600);
                  const m = Math.floor((Number(seconds) % 3600) / 60);
                  const s = Number(seconds) % 60;
                  return `${h.toString().padStart(2, '0')}:${m
                    .toString()
                    .padStart(2, '0')}:${s.toString().padStart(2, '0')}`;
                }
                // Chuyển đổi sang chuỗi "HH:mm:ss" nếu là số
                const arrivalTimeStr = secondsToTimeString(
                  reservation.arrivalTime
                );
                const departureTimeStr = secondsToTimeString(
                  reservation.departureTime
                );

                const [aHour, aMin, aSec] = arrivalTimeStr
                  .split(':')
                  .map(Number);
                const [dHour, dMin, dSec] = departureTimeStr
                  .split(':')
                  .map(Number);

                const events = [];
                const dayUseDate = new Date(reservation.arrivalDate); // luôn là ngày day use

                if (aHour < 12 && dHour > 12) {
                  // Cả ngày
                  const start = new Date(dayUseDate);
                  start.setHours(7, 0, 0, 0);
                  const end = new Date(dayUseDate);
                  end.setHours(23, 59, 0, 0);

                  events.push({
                    id: reservation.resCode?.toString(),
                    text:
                      getGuestName(
                        guests,
                        reservation.guestId,
                        reservation.resCode
                      ) || reservation.resCode,
                    roomId: reservation.roomId,
                    start: new DayPilot.Date(start.toISOString()),
                    end: new DayPilot.Date(end.toISOString()),
                    resource: reservation.roomId?.toString(),
                    reservationData: reservation,
                    guestData: guests,
                    linkGuestData: linkGuests,
                    roomData: rooms,
                  });
                } else if (aHour < 12 && dHour <= 12) {
                  // Chỉ block sáng
                  const start = new Date(dayUseDate);
                  start.setHours(7, 0, 0, 0);
                  const end = new Date(dayUseDate);
                  end.setHours(12, 0, 0, 0);

                  events.push({
                    id: reservation.resCode?.toString(),
                    text:
                      getGuestName(
                        guests,
                        reservation.guestId,
                        reservation.resCode
                      ) || reservation.resCode,
                    roomId: reservation.roomId,
                    start: new DayPilot.Date(start.toISOString()),
                    end: new DayPilot.Date(end.toISOString()),
                    resource: reservation.roomId?.toString(),
                    reservationData: reservation,
                    guestData: guests,
                    linkGuestData: linkGuests,
                    roomData: rooms,
                  });
                } else if (aHour >= 12 && dHour > 12) {
                  // Chỉ block chiều
                  const start = new Date(dayUseDate);
                  start.setHours(19, 0, 0, 0);
                  const end = new Date(dayUseDate);
                  end.setHours(23, 59, 0, 0);

                  events.push({
                    id: reservation.resCode?.toString(),
                    text:
                      getGuestName(
                        guests,
                        reservation.guestId,
                        reservation.resCode
                      ) || reservation.resCode,
                    roomId: reservation.roomId,
                    start: new DayPilot.Date(start.toISOString()),
                    end: new DayPilot.Date(end.toISOString()),
                    resource: reservation.roomId?.toString(),
                    reservationData: reservation,
                    guestData: guests,
                    linkGuestData: linkGuests,
                    roomData: rooms,
                  });
                }
                return events;
              } else {
                // Bình thường (qua đêm)
                arrival.setHours(20, 0, 0, 0);
                departure.setHours(12, 0, 0, 0);

                return [
                  {
                    id: reservation.resCode?.toString() || 'undefined',
                    text:
                      getGuestName(
                        guests,
                        reservation.guestId,
                        reservation.resCode
                      ) || reservation.resCode,
                    roomId: reservation.roomId,
                    start: new DayPilot.Date(arrival.toISOString()),
                    end: new DayPilot.Date(departure.toISOString()),
                    resource: reservation.roomId?.toString(),
                    reservationData: reservation,
                    guestData: guests,
                    linkGuestData: linkGuests,
                    roomData: rooms,
                  },
                ];
              }
            })
            .flat();

          // Đếm số lượng reservation theo status trong ngày hôm nay
          const todayStr = today.toISOString().slice(0, 10);
          const statusCount: { [key: number]: number } = {};
          dtos.forEach((dto) => {
            const reservation = dto.reservation;
            const arrival = new Date(reservation.arrivalDate);
            const departure = new Date(reservation.departureDate);
            // So sánh bằng số mốc thời gian (timestamp)
            const todayStart = today.getTime();
            const arrivalStart = new Date(arrival).setHours(0, 0, 0, 0);
            const departureEnd = new Date(departure).setHours(23, 59, 59, 999);
            if (todayStart >= arrivalStart && todayStart <= departureEnd) {
              const status = reservation.status;
              statusCount[status] = (statusCount[status] || 0) + 1;
            }
          });
          // Cập nhật lại count cho statusList
          this.statusList = this.statusList.map((item) => {
            // Map label sang status code nếu cần
            // Ví dụ: 'Res' = 1, 'Deposit' = 2, 'In House' = 3, ...
            let statusCode = 1;
            switch (item.label) {
              case 'Res':
                statusCode = 1;
                break;
              case 'Deposit':
                statusCode = 2;
                break;
              case 'In House':
                statusCode = 3;
                break;
              case 'Confirmed':
                statusCode = 4;
                break;
              case 'No Show':
                statusCode = 5;
                break;
              case 'Exp Arr':
                statusCode = 6;
                break;
              case 'Exp Dept':
                statusCode = 7;
                break;
              // Thêm các case khác nếu có
              default:
                statusCode = -1;
            }
            return {
              ...item,
              count: statusCount[statusCode] || 0,
            };
          });

          function getGuestName(guests: any[], guestId: any, resCode: any) {
            if (Array.isArray(guests)) {
              const guestObj = guests.find((g) => g.id === guestId);
              return guestObj
                ? guestObj.firstName
                : resCode
                ? resCode.toString()
                : 'No resCode';
                
            }
            return resCode ? resCode.toString() : 'No resCode';
          }
          // ...existing code...
          
          this.allEvents = allEvents;
          this.dp.update({ resources, events: allEvents });
          // console.log('All events:', allEvents);
        });
    });
  }

  onRoomSelected(e: any): void {
    if (this.suppressRoomSelect) {
      this.suppressRoomSelect = false;
      return;
    }

    const selectedRoomId = e.value?.toString();
    if (selectedRoomId) {
      const selectedRoom = this.roomsList.find(
        (room) => room.id.toString() === selectedRoomId
      );
      if (selectedRoom) {
        this.roomsList = [
          selectedRoom,
          ...this.roomsList.filter(
            (room) => room.id.toString() !== selectedRoomId
          ),
        ];
        this.selectedReservation.floor = selectedRoom.floor;
      }
      this.selectedRoomId = selectedRoomId;
      this.selectedEventId = null; // <-- Reset highlight event
      this.selectedEventData = null;
      if (this.dp) {
        this.dp.scrollToResource(selectedRoomId);
        this.dp.update();
      }
      this.floorList = Array.from(
        new Set(this.roomsList.map((room) => room.floor))
      ).map((floor) => ({ id: floor, name: floor.toString() }));
    }
  }
  onDateChanged(e: any): void {
    const date = new Date(e.value);
    if (date && this.dp) {
      this.dp.scrollTo(new DayPilot.Date(date));
    }
  }

  onFloorChanged(e: any): void {
    if (this.suppressFloorSelect) {
      this.suppressFloorSelect = false;
      return;
    }
    const selectedFloor = e.value;
    this.selectedReservation.floor = selectedFloor;
    const firstRoom = this.roomsList.find(
      (room) => room.floor === selectedFloor
    );
    if (firstRoom) {
      this.selectedReservation = {
        roomId: firstRoom.id,
        roomTypeName: firstRoom.roomTypeName,
        floor: selectedFloor,
      };
      this.selectedRoomId = firstRoom.id.toString();
      this.selectedEventId = null; // <-- Reset highlight event
      this.selectedEventData = null;
      if (this.dp) {
        this.dp.scrollToResource(firstRoom.id.toString());
        this.dp.update();
      }
    }
  }
  onReservationClick(args: any): void {
    const eventId = args.e.id();
    this.selectedEventId = eventId;
    const event = args.e.data;

    if (event && event.reservationData) {
      this.selectedReservation = { ...event.reservationData };
      this.selectedEventData = event;
      this.selectedReservation.arrivalDate = new Date(
        this.selectedReservation.arrivalDate
      );
      this.selectedReservation.departureDate = new Date(
        this.selectedReservation.departureDate
      );

      // Lấy tên khách từ guestData
      let guestFirstName = '';
      let address = '';
      let gender = 1;
      if (Array.isArray(event.guestData)) {
        const guestObj = event.guestData.find(
          (g: { id: any }) => g.id === this.selectedReservation.guestId
        );
        guestFirstName = guestObj ? guestObj.firstName : '';
        address = guestObj ? guestObj.address : '';
        gender = guestObj ? guestObj.gender : 1; // Mặc định là 1 nếu không tìm thấy
      }
      this.selectedReservation.guestFirstName = guestFirstName;
      this.selectedReservation.roomTypeName = event.roomData.roomTypeName;
      this.selectedReservation.floor = event.roomData.floor;
      this.selectedReservation.address = address;
      this.selectedReservation.gender = gender;
      // Ngăn onRoomSelected và onFloorChanged chạy
      this.suppressRoomSelect = true;
      this.suppressFloorSelect = true;
      this.selectedRoomId = event.roomId?.toString();

      // Cập nhật lại giao diện để row được highlight
      if (this.dp) {
        this.dp.update();
      }
    }

    console.log('Selected full reservation:', this.selectedReservation);
  }
  // Xử lý double click event để mở popup chi tiết
  onReservationDoubleClick(args: any): void {
    const event = args.e.data;
    console.log('Double click event:', event); // Thêm dòng này để kiểm tra
    if (event && event.reservationData) {
      this.detailReservation = {
        ...event.reservationData,
        guests: event.guestData || [],
        linkGuests: event.linkGuestData || [],
        roomData: event.roomData || {},
      };
      this.isDetailPopupVisible = true;
    }
  }

  // Đóng popup chi tiết
  closeDetailPopup() {
    this.isDetailPopupVisible = false;
  }
  onStatusClick(status: any) {
    console.log('Đã chọn trạng thái:', status.label);
    // Gọi API lọc, hoặc cập nhật dữ liệu trong DayPilot tương ứng
  }

  openNewEvent(args: DayPilot.SchedulerTimeRangeSelectedArgs): void {
    this.reservationsService.getMaxResCode().subscribe((maxResCode) => {
      const nextResCode = maxResCode ? maxResCode + 1 : 1;

      let arrivalDate = args.start.toDate();
      let departureDate = args.end.toDate();
      const selectedRoomId = args.resource;

      // Nghiệp vụ khách sạn: vùng chọn từ 00:00 hoặc 12:00 ngày A đến 00:00 ngày B
      if (
        (args.start.getHours() === 0 && args.end.getHours() === 0) ||
        (args.start.getHours() === 12 && args.end.getHours() === 0)
      ) {
        // Ngày đến = ngày A, ngày đi = ngày B - 1, giờ đi 12:00
        departureDate.setDate(departureDate.getDate() - 1);
        departureDate.setHours(12, 0, 0, 0); // Check-out 12:00
      } else {
        // Các trường hợp khác: chuẩn hóa giờ check-in/check-out
        departureDate.setHours(12, 0, 0, 0); // Check-out 12:00
      }
      arrivalDate.setHours(12, 0, 0, 0); // Check-in 14:00

      this.router.navigate(['/dashboard/reservation'], {
        queryParams: {
          resCode: nextResCode,
          arrivalDate:
            arrivalDate.getFullYear() +
            '-' +
            (arrivalDate.getMonth() + 1).toString().padStart(2, '0') +
            '-' +
            arrivalDate.getDate().toString().padStart(2, '0') +
            'T12:00:00',
          departureDate:
            departureDate.getFullYear() +
            '-' +
            (departureDate.getMonth() + 1).toString().padStart(2, '0') +
            '-' +
            departureDate.getDate().toString().padStart(2, '0') +
            'T12:00:00',
          roomId: selectedRoomId,
        },
      });

      // Lắng nghe sự kiện trả về
      this.reservationsService.newEventCreated$.subscribe((newEvent) => {
        if (newEvent) {
          this.dp.events.add({
            start: new DayPilot.Date(newEvent.arrivalDate),
            end: new DayPilot.Date(newEvent.departureDate),
            id: newEvent.resCode,
            text: newEvent.resCode,
            resource: newEvent.roomId,
          });
          this.dp.message('Created Booking Success');
        }
      });
    });
  }
  formatDateToISO(date: Date): string {
    return date.toISOString().split('T')[0] + 'T12:00:00';
  }

  openNewGroupReservation(args: DayPilot.SchedulerTimeRangeSelectedArgs): void {
    const arrivalDate = args.start.toDate();
    const departureDate = args.end.toDate();

    if (
      (args.start.getHours() === 0 && args.end.getHours() === 0) ||
      (args.start.getHours() === 12 && args.end.getHours() === 0)
    ) {
      // Ngày đến = ngày A, ngày đi = ngày B - 1, giờ đi 12:00
      departureDate.setDate(departureDate.getDate() - 1);
    }

    this.router.navigate(['/dashboard/groupReservation'], {
      queryParams: {
        arrivalDate: this.formatDateToISO(arrivalDate),
        departureDate: this.formatDateToISO(departureDate),
      },
    });
  }

  openEditEventDialog(event: DayPilot.Event): void {
    // Kiểm tra xem event.data.start có phải là đối tượng Date hay không
    const startDate = new Date(event.data.start); // Chuyển đổi thành đối tượng Date nếu cần
    const endDate = new Date(event.data.end); // Chuyển đổi thành đối tượng Date nếu cần

    // Kiểm tra lại sau khi chuyển đổi
    // console.log('Start Date:', startDate);
    // console.log('End Date:', endDate);
    // console.log('rescode', event.data.resCode);
    // Điều hướng tới trang với query params
    this.router.navigate(['/dashboard/reservation'], {
      queryParams: {
        resCode: event.data.id, // Lấy resCode từ event.data thay vì id
        arrivalDate: startDate.toISOString(), // Chuyển start date thành ISO string
        departureDate: endDate.toISOString(), // Chuyển end date thành ISO string
        roomId: event.data.roomId, // roomId
      },
    });
  }
  goHome() {
    this.router.navigate(['/homepage']);
  }
  deleteGroupReservation(event: DayPilot.Event): void {}
  editGroupReservation(event: DayPilot.Event): void {
    const data = event.data;
    const resCode = data.reservationData?.groupResId;
    // console.log('resCode', resCode);

    if (resCode) {
      this.router.navigate(['/dashboard/groupReservation'], {
        queryParams: {
          resCode: resCode,
        },
      });
    }
  }

  onTimeRangeRightClick(args: any): void {
    let suaNhom: number | null = null;
    try {
      suaNhom = args.e.data.reservationData.groupResId; // có thể throw nếu bất kỳ đoạn nào là undefined
    } catch (err) {
      suaNhom = null;
    }
    let resCode: string | null = null;
    try {
      resCode = args.e.data.id;
    } catch (err) {
      resCode = null;
    }
    const menu = new DayPilot.Menu({
      items: [
        {
          text: 'Tạo mới',
          items: [
            {
              text: 'Tạo đặt phòng khách lẻ',
              onClick: () => this.openNewEvent(args),
            },
            {
              text: 'Tạo đặt phòng khách đoàn',
              onClick: () => this.openNewGroupReservation(args),
            },
          ],
        },
        {
          text: 'Thay đổi',
          items: [
            {
              text: 'Sửa đặt phòng',
              onClick: () => this.openEditEventDialog(args.e),
            },
            {
              text: 'Huỷ đặt phòng',
              onClick: () => this.openNewGroupReservation(args),
            },
            {
              text: 'Xoá',
              onClick: () => this.openNewGroupReservation(args),
            },
            { text: '-' },
            {
              text: 'Sửa nhóm',
              onClick: () => this.editGroupReservation(args.e),
              disabled: !suaNhom,
            },
            {
              text: 'Hủy đặt phòng khách đoàn',
              onClick: () => this.deleteGroupReservation(args.e),
              disabled: !suaNhom,
            },
            {
              text: 'Xóa đặt phòng khách đoàn',
              onClick: () => this.deleteGroupReservation(args.e),
              disabled: !suaNhom,
            },
            { text: '-' },
            {
              text: 'Chuyển phòng',
              onClick: () => this.deleteGroupReservation(args.e),
            },
          ],
          disabled: !resCode,
        },
        { text: '-' },
        {
          text: 'In phiếu khách lẻ',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'In phiếu khách đoàn',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'Dùng dịch vụ',
          onClick: () => this.openServicePopup(),
        },
        { text: '-' },
        {
          text: 'Minibar',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'Danh sách phiếu Minibar',
          onClick: () => this.loadSchedulerData(),
        },
        { text: '-' },
        {
          text: 'Tạo phiếu giặt là',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'Danh sách phiếu giặt là',
          onClick: () => this.loadSchedulerData(),
        },
        { text: '-' },
        {
          text: 'Tạo phiếu hỏng đồ',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'Danh sách phiếu hỏng đồ',
          onClick: () => this.loadSchedulerData(),
        },
        { text: '-' },
        {
          text: 'Chuyển thanh toán',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'Thanh toán',
          onClick: () => this.navigateToPaymentPage(),
        },
        {
          text: 'Check In',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'Check Out',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'Khôi phục check in',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'Thống kê trong ngày',
          onClick: () => this.loadSchedulerData(),
        },
        {
          text: 'Thống kê theo ngày',
          onClick: () => this.loadSchedulerData(),
        },
      ],
    });

    menu.show(args);
  }
  navigateToPaymentPage(): void {
    if (!this.selectedReservation || !this.selectedReservation.resCode) {
      console.warn('Không có dữ liệu đặt phòng để thanh toán.');
      return;
    }
    // Mã hóa resCode bằng Base64
    const encodedResCode = btoa(this.selectedReservation.resCode.toString());
    localStorage.setItem(
      'reservationData',
      JSON.stringify(this.selectedReservation)
    );
    console.log('Dữ liệu truyền đi', this.selectedReservation);
    this.router.navigate(
      ['/dashboard/account-payment', encodedResCode],
      {
        state: { selectedReservation: this.selectedReservation },
      }
    );
  }

  openServicePopup(): void {
    if (this.isServicePopupVisible) {
      this.isServicePopupVisible = false;
      setTimeout(() => {
        this.isServicePopupVisible = true;
        console.log('Đã reset và mở lại popup');
      }, 10);
    } else {
      this.isServicePopupVisible = true;
      console.log('Đã mở popup');
    }
  }
  // Hàm đóng modal
  closeServicePopup(): void {
    this.isServicePopupVisible = false; // Đóng modal
  }
}
