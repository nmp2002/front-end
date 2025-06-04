import { Component, AfterViewInit } from '@angular/core';
import { DayPilot } from 'daypilot-pro-angular';
import { MatDialog } from '@angular/material/dialog';
import { EventModalComponent } from '../event-modal/event-modal.component';

import { RackRateComponent } from '../reservation/rackRate/rackrate.component';
import { ReservationsService } from '../../../_services/reservations.service';
import { RoomsService } from '../../../_services/rooms.service';
import { Router } from '@angular/router';
import { ReservationComponent } from '../reservation/Reservation.component';
import { forkJoin } from 'rxjs';
import { ReservationStateService } from '../../../_services/reservationState.service';
import { ReservationInfoDTO } from 'src/app/model/ReservationInfoDTO';
import Swal from 'sweetalert2';
interface Floor {
  id: number | string;
  name: string;
}
@Component({
  selector: 'app-homepage',
  templateUrl: './homepage.component.html',
  styleUrls: ['./homepage.component.scss'],
})

export class HomepageComponent implements AfterViewInit {
  dp: DayPilot.Scheduler;
  selectedEventId: string | null = null;
  selectedRoomId: string | null = null;
  allEvents: any[] = [];
  roomsList: any[] = [];
  floorList: Floor[] = [];
  skipRoomSelect = false;
  suppressRoomSelect = false;
  viewMode: 'day' | 'hour' = 'day';
  selectedReservation: any = {};
  menuItems1 = [
    { id: 1, name: 'Lịch sử người dùng' },
    { id: 2, name: 'Đổi mật khẩu' },
    { id: 3, name: 'Log off' },
    { id: 4, name: 'Quản lí người dùng' },
  ];
  menuItems2 = [
    { id: 1, name: 'Sơ đồ theo giờ' },
    { id: 2, name: 'Sơ đồ theo ngày' },
  ];
  menuItems3 = [
    { id: 1, name: 'Tìm phòng rỗi' },
    { id: 2, name: 'Chỉnh sửa đặt phòng khách lẻ' },
    { id: 3, name: 'Xoá đặt phòng' },
    { id: 4, name: 'Huỷ đặt phòng' },
    { id: 5, name: 'Chỉnh sửa đặt phòng khách đoàn' },
    { id: 6, name: 'Huỷ đặt phòng khách đoàn' },
    { id: 7, name: 'Xoá đặt phòng khách đoàn' },
    { id: 8, name: 'Tạo đặt phòng' },
    { id: 9, name: 'Tìm kiếm đặt phòng' },
    { id: 10, name: 'Tìm kiếm đặt phòng huỷ' },
  ];
  menuItems4 = [
    { id: 1, name: 'Dự kiến khách đến' },
    { id: 2, name: 'Check in khách vãng lai-khách lẻ' },
    { id: 3, name: 'Check in khách vãng lai-khách đoàn' },
    { id: 4, name: 'Check in' }
  ];
  menuItems5 = [
    { id: 1, name: 'Quản lí dịch vụ' },
    { id: 2, name: 'Tìm kiếm dịch vụ' },
    { id: 3, name: 'Chuyển đặt phòng' },
    { id: 4, name: 'Sổ nhật ký khách hàng' },
    { id: 5, name: 'Sổ chi tiêu khách hàng' },
    { id: 6, name: 'Tìm kiếm phòng khách đã lưu trú' },
    { id: 7, name: 'Đăng ký tạm trú, tạm vắng' }
  ];
  menuItems6 = [
    { id: 1, name: 'Dự kiến khách đi' },
    { id: 2, name: 'Danh sách checkout theo ngày' },
    { id: 3, name: 'Check out' },
  ];
  menuItems7 = [
    { id: 1, name: 'Kiểm tra tình trạng phòng' },
    { id: 2, name: 'Thêm vào hàng đợi' },
    { id: 3, name: 'Sao chép đặt phòng' },
    { id: 4, name: 'Chuyển phòng nhanh' },
    { id: 5, name: 'Dán thông tin đặt phòng' },
    { id: 6, name: 'Kiểm toán đêm' },
    { id: 7, name: 'Huỷ bỏ thao tác' },
    { id: 8, name: 'Tổng hợp theo loại phòng' },
    { id: 9, name: 'Danh sách khách đợi' },
    { id: 10, name: 'Danh sách khách huỷ đặt phòng' },
    { id: 11, name: 'Bảng thống kê phòng theo tháng' },
    { id: 12, name: 'Sơ đồ phòng theo tháng' }
  ];
  menuItems8 = [
    { id: 1, name: 'Danh sách checkin sớm' },
    { id: 2, name: 'Danh sách khách lưu trú' },
    { id: 3, name: 'Danh sách trả phòng trong ngày' },
    { id: 4, name: 'Danh sách đặt phòng không đến' },
    { id: 5, name: 'Danh sách phòng quá ngày' },
    { id: 6, name: 'Danh sách phòng trả trước hạn' },
    { id: 7, name: 'Danh sách phòng F.O.C' },
    { id: 8, name: 'Danh sách khách sinh nhật' },
    { id: 9, name: 'Thống kê tình trạng phòng trong ngày' },
    { id: 10, name: 'Thống kê khách theo quốc tịch' },
    { id: 11, name: 'Thống kê theo thị phần' },
    { id: 12, name: 'Thống kê ngày khách lượt khách' },
    { id: 13, name: 'Thống kê tổng hợp cuối ngày' },
    { id: 14, name: 'Báo cáo tình trạng phòng' },
    { id: 15, name: 'Báo cáo doanh thu phòng' },
    { id: 16, name: 'Báo cáo doanh thu hàng ngày' },
    { id: 17, name: 'Báo cáo doanh thu tháng' },
    { id: 18, name: 'Báo cáo doanh thu dự kiến' },
    { id: 19, name: 'Báo cáo doanh thu thời điểm' },
    { id: 20, name: 'Báo cáo doanh thu thực tế' },
    { id: 21, name: 'Báo cáo công suất phòng' },
    { id: 22, name: 'Báo cáo công suất phòng theo tháng' },
    { id: 23, name: 'Báo cáo dịch vụ lễ tân theo ngày đi' },
    { id: 24, name: 'Bảng kê tiền phòng lễ tân' },
    { id: 25, name: 'Báo cáo tình trạng khách' },
  ];
  menuItems9 = [
    { id: 1, name: 'Thu ngân' },
    { id: 2, name: 'Báo cáo' },
    { id: 3, name: 'Buồng phòng' },
    { id: 4, name: 'Thiết đặt hệ thống' },
    { id: 5, name: 'Cập nhật hồ sơ công ty' },
    { id: 6, name: 'Tìm kiếm hồ sơ công ty' },
  ];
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


  constructor(private dialog: MatDialog, private reservationsService: ReservationsService, private roomsService: RoomsService, private router: Router, private reservationStateService: ReservationStateService) { }

  ngAfterViewInit(): void {
    this.initializeScheduler();
  }

  initializeScheduler(): void {
    const today = DayPilot.Date.today();
    const yesterday = today.addDays(-1);
    let lastResizeOldStart: Date | null = null;
    let lastResizeOldEnd: Date | null = null;
    this.dp = new DayPilot.Scheduler('dp', {
      startDate: yesterday,
      days: 365,
      scale: "CellDuration",
      timeHeaders: [
        { groupBy: "Month", format: "MMMM yyyy" },
        { groupBy: "Day", format: "d" },
        { groupBy: "Cell", format: " " }
      ],
      cellDuration: 720,
      treeEnabled: true,
      scrollDelayCells: 100,
      height: 500,

      eventMovingStartEndEnabled: true,
      eventClickHandling: "Select",
      rectangleSelectMode: "Free",
      rectangleSelectHandling: "EventSelect",
      rowHeaderColumns: [
        { title: "Room", width: 30 },
        { title: "Type", width: 30, display: "type" },
        { title: "Status", width: 40, display: "status" }
      ],

      onEventRightClick: (args) => this.onTimeRangeRightClick(args),
      onTimeRangeRightClick: (args) => this.onTimeRangeRightClick(args),
      onEventMoving: (args) => {
        const yesterday = DayPilot.Date.today().addDays(-1);
        if (args.start.getDatePart().toString() === yesterday.toString()) {
          args.allowed = false;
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

        // So sánh theo ngày (không so sánh theo giờ)
        if (args.start.getDatePart().toString() === yesterday.toString()) {
          this.dp.clearSelection(); // Hủy chọn
          return;
        }

        // Reset chọn event, nhưng giữ selection vùng trống
        this.selectedEventId = null;
        this.selectedReservation = {};
        // Nếu cần, bạn có thể xử lý thêm logic tại đây
        console.log("Vùng trống vừa được chọn:", args.start, args.end);

      },
      onEventResized: async (args) => {
        const eventId = args.e.id();
        const newStart = args.newStart.toDate();
        const newEnd = args.newEnd.toDate();
        const oldStart = lastResizeOldStart ?? newStart;
        const oldEnd = lastResizeOldEnd ?? newEnd;
        console.log("Event ID:", eventId);
        console.log("Old Start:", oldStart);
        console.log("Old End:", oldEnd);
        console.log("New Start:", newStart);
        console.log("New End:", newEnd);
        if (newEnd > oldEnd) {
          // Kéo phải: Gia hạn ngày đi
          const result = await Swal.fire({
            icon: 'question',
            title: 'Gia hạn phòng',
            text: 'Bạn có muốn gia hạn thêm phòng này không?',
            showCancelButton: true,
            confirmButtonText: 'Đồng ý',
            cancelButtonText: 'Hủy'
          });

          if (result.isConfirmed) {
            this.reservationsService.updateReservationDates(Number(eventId), newStart, newEnd).subscribe(
              () => {
                this.dp.message("Cập nhật thành công!");
                this.loadSchedulerData();
              },
              () => {
                this.dp.message("Không thể cập nhật ngày đặt phòng!");
                this.loadSchedulerData();
              }
            );
          } else {
            this.dp.message("Đã hủy thao tác gia hạn.");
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
            cancelButtonText: 'Hủy'
          });

          if (result.isConfirmed) {
            this.reservationsService.updateReservationDates(Number(eventId), newStart, newEnd).subscribe(
              () => {
                this.dp.message("Cập nhật thành công!");
                this.loadSchedulerData();
              },
              () => {
                this.dp.message("Không thể cập nhật ngày đặt phòng!");
                this.loadSchedulerData();
              }
            );
          } else {
            this.dp.message("Đã hủy thao tác thay đổi ngày đến.");
            this.loadSchedulerData();
          }
        } else {
          this.dp.message("Không có thay đổi hoặc ngày kết thúc không hợp lệ.");
          this.loadSchedulerData();
        }
      },

      onRectangleSelect: (args) => {
        console.log("Rectangle selection started:", args);
        this.dp.multiselect.clear();
      },
      onBeforeTimeHeaderRender: (args) => this.onBeforeTimeHeaderRender(args),
      onEventClick: (args) => this.onReservationClick(args),
      onBeforeCellRender: args => {
        const cell = args.cell;
        const cellDateStr = cell.start.toString("yyyy-MM-dd");
        const yesterdayStr = DayPilot.Date.today().addDays(-1).toString("yyyy-MM-dd");

        // Màu trắng cho cuối tuần
        if (cell.start.getDayOfWeek() === 6 || cell.start.getDayOfWeek() === 0) {
          (cell as any).backColor = "white";
        }

        // Màu xám cho ngày hôm qua
        if (cellDateStr === yesterdayStr) {
          (cell as any).backColor = "#d3d3d3"; // xám nhạt
        }
      },


      onBeforeEventRender: (args) => {
        const status = args.data['reservationData']?.status;
        const isConfirmed = args.data['reservationData']?.isConfirmed;
        const depositPaid = args.data['reservationData']?.depositPaid;
        const arrivalDate = new Date(args.data['reservationData']?.arrivalDate);
        const departureDate = new Date(args.data['reservationData']?.departureDate);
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
        const isTodayDeparture = departureDate.toDateString() === today.toDateString();
        switch (status) {
          case 1:
            if (isPastArrival) {
              args.data.backColor = "rgb(85,150,126)";
              args.data.fontColor = "#ffffff";
            } else if (isToday) {
              args.data.backColor = "rgb(116, 145, 189)";
              args.data.fontColor = "#000000";
            } else if (lateCheckOut === "1") {
              args.data.backColor = "rgb(148,240,7)";
              args.data.fontColor = "#000000";
            } else if (depositPaid > 0) {
              args.data.backColor = "rgb(189,190,1)";
              args.data.fontColor = "#000000";
            } else if (isConfirmed === "1") {
              args.data.backColor = "rgb(250,126,2)";
              args.data.fontColor = "#000000";
            } else {
              args.data.backColor = "rgb(230,203,136)";
              args.data.fontColor = "#666";
            }
            break;
          case 2:
            args.data.backColor = "rgb(189,190,1)";
            break;
          case 3:
            if (isTodayDeparture) {
              args.data.backColor = "rgb(148,240,7)";
              args.data.fontColor = "#000000";
            } else {
              args.data.backColor = "rgb(149,99,194)";
            }
            break;
          default:
            args.data.backColor = "#e0e0e0";
            break;
        }

        args.data.barHidden = true;
        // ⭐ Thêm đoạn này vào cuối hàm:
        if (args.data.id === this.selectedEventId) {
          args.data.cssClass = (args.data.cssClass || '') + ' selected-event-border';
        }
      },

    });

    this.dp.onBeforeRowHeaderRender = (args) => {
      if (args.row.id === this.selectedRoomId) {
        args.row.cssClass = "selected-room-highlight";
      }

    };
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
    if (args.header.level === 2) { // "Cell" level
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
      const percent = totalRooms > 0 ? Math.round((totalOccupiedRooms / totalRooms) * 100) : 0;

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
      this.floorList = Array.from(new Set(rooms.map(room => room.floor)))
        .map(floor => ({ id: floor, name: floor.toString() }));
      const resources = rooms.map(room => ({
        id: room.id.toString(),
        name: room.roomNo,
        type: room.roomTypeCode,
        status: room.status,
      }));

      this.reservationsService.getAllReservation().subscribe((dtos: ReservationInfoDTO[]) => {
        const allEvents = dtos.map(dto => {
          const reservation = dto.reservation;
          const guests = dto.guests;
          const linkGuests = dto.linkGuests;
          const rooms = dto.room;
          const arrival = new Date(reservation.arrivalDate);
          const departure = new Date(reservation.departureDate);

          arrival.setHours(20, 0, 0, 0);
          departure.setHours(12, 0, 0, 0);

          let guestFirstName = '';
          if (Array.isArray(guests)) {
            const guestObj = guests.find(g => g.id === reservation.guestId);
            guestFirstName = guestObj ? guestObj.firstName : '';
          }

          return {
            id: reservation.resCode?.toString() || 'undefined',
            text: guestFirstName || (reservation.resCode ? reservation.resCode.toString() : 'No resCode'),
            roomId: reservation.roomId,
            start: new DayPilot.Date(arrival.toISOString()),
            end: new DayPilot.Date(departure.toISOString()),
            resource: reservation.roomId?.toString(),
            reservationData: reservation,
            guestData: guests,
            linkGuestData: linkGuests,
            roomData: rooms
          };

        });
        this.allEvents = allEvents;
        this.dp.update({ resources, events: allEvents });
        console.log("All events:", allEvents);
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
      // Đưa phòng vừa chọn lên đầu danh sách
      const selectedRoom = this.roomsList.find(room => room.id.toString() === selectedRoomId);
      if (selectedRoom) {
        this.roomsList = [
          selectedRoom,
          ...this.roomsList.filter(room => room.id.toString() !== selectedRoomId)
        ];
      }
      this.selectedRoomId = selectedRoomId;
      if (this.dp) {
        this.dp.scrollToResource(selectedRoomId);
        this.dp.update();
      }
    }
  }

  onReservationClick(args: any): void {
    const eventId = args.e.id();
    this.selectedEventId = eventId;
    const event = this.allEvents.find(ev => ev.id === eventId);

    if (event && event.reservationData) {
      this.selectedReservation = { ...event.reservationData };
      this.selectedReservation.arrivalDate = new Date(this.selectedReservation.arrivalDate);
      this.selectedReservation.departureDate = new Date(this.selectedReservation.departureDate);

      // Lấy tên khách từ guestData
      let guestFirstName = '';
      if (Array.isArray(event.guestData)) {
        const guestObj = event.guestData.find((g: { id: any; }) => g.id === this.selectedReservation.guestId);
        guestFirstName = guestObj ? guestObj.firstName : '';
      }
      this.selectedReservation.guestFirstName = guestFirstName;
      this.selectedReservation.roomTypeName = event.roomData.roomTypeName;
      this.selectedReservation.floor = event.roomData.floor;

      // Ngăn onRoomSelected chạy
      this.suppressRoomSelect = true;
      this.selectedRoomId = event.roomId?.toString();

      // Cập nhật lại giao diện để row được highlight
      if (this.dp) {
        this.dp.update();
      }
    }

    console.log("Selected full reservation:", this.selectedReservation);
  }

  onStatusClick(status: any) {
    console.log('Đã chọn trạng thái:', status.label);
    // Gọi API lọc, hoặc cập nhật dữ liệu trong DayPilot tương ứng
  }


  openNewEvent(args: DayPilot.SchedulerTimeRangeSelectedArgs): void {
    this.reservationsService.getMaxResCode().subscribe(maxResCode => {
      const nextResCode = maxResCode ? maxResCode + 1 : 1;

      const arrivalDate = args.start.toDate();
      const departureDate = args.end.toDate();
      const selectedRoomId = args.resource;

      // Điều hướng đến SmallFieldsComponent
      this.router.navigate(['/dashboard/reservation'], {
        queryParams: {
          resCode: nextResCode,
          arrivalDate: arrivalDate.toISOString(),
          departureDate: departureDate.toISOString(),
          roomId: selectedRoomId
        }
      });

      // Lắng nghe sự kiện trả về
      this.reservationsService.newEventCreated$.subscribe(newEvent => {
        if (newEvent) {
          this.dp.events.add({
            start: new DayPilot.Date(newEvent.arrivalDate),
            end: new DayPilot.Date(newEvent.departureDate),
            id: newEvent.resCode,
            text: newEvent.resCode,
            resource: newEvent.roomId
          });
          this.dp.message("Created Booking Success");
        }
      });
    });
  }
  openNewGroupReservation(args: DayPilot.SchedulerTimeRangeSelectedArgs): void {
    const arrivalDate = args.start.toDate();
    const departureDate = args.end.toDate();

    console.log("arrivalDate", arrivalDate);
    console.log("departureDate", departureDate);

    this.router.navigate(['/dashboard/groupReservation'], {
      queryParams: {
        arrivalDate: arrivalDate,
        departureDate: departureDate
      }
    });
  }

  openEditEventDialog(event: DayPilot.Event): void {
    // Kiểm tra xem event.data.start có phải là đối tượng Date hay không
    const startDate = new Date(event.data.start);  // Chuyển đổi thành đối tượng Date nếu cần
    const endDate = new Date(event.data.end);      // Chuyển đổi thành đối tượng Date nếu cần

    // Kiểm tra lại sau khi chuyển đổi
    console.log('Start Date:', startDate);
    console.log('End Date:', endDate);
    console.log("rescode", event.data.resCode);
    // Điều hướng tới trang với query params
    this.router.navigate(['/dashboard/reservation'], {
      queryParams: {
        resCode: event.data.id,  // Lấy resCode từ event.data thay vì id
        arrivalDate: startDate.toISOString(),  // Chuyển start date thành ISO string
        departureDate: endDate.toISOString(),  // Chuyển end date thành ISO string
        roomId: event.data.roomId  // roomId
      }
    });
  }
  goHome() {
    this.router.navigate(['/homepage']);
  }
  onTimeRangeRightClick(args: any): void {
    const menu = new DayPilot.Menu({
      items: [
        {
          text: "Tạo mới",
          items: [
            {
              text: "Tạo đặt phòng khách lẻ",
              onClick: () => this.openNewEvent(args)
            },
            {
              text: "Tạo đặt phòng khách đoàn",
              onClick: () => this.openNewGroupReservation(args)
            },
          ]
        },
        {
          text: "Thay đổi",
          items: [
            {
              text: "Sửa đặt phòng",
              onClick: () => this.openEditEventDialog(args.e)
            },
            {
              text: "Huỷ đặt phòng",
              onClick: () => this.openNewGroupReservation(args)
            },
            {
              text: "Xoá",
              onClick: () => this.openNewGroupReservation(args)
            },
          ]
        },
        {
          text: "In phiếu khách lẻ",
          onClick: () => this.loadSchedulerData()
        },
        {
          text: "In phiếu khách đoàn",
          onClick: () => this.loadSchedulerData()
        },
        {
          text: "Dùng dịch vụ",
          onClick: () => this.loadSchedulerData()
        },
        {
          text: "Minibar",
          onClick: () => this.loadSchedulerData()
        },
        {
          text: "Danh sách phiếu Minibar",
          onClick: () => this.loadSchedulerData()
        },
        {
          text: "Tạo phiếu giặt là",
          onClick: () => this.loadSchedulerData()
        },
        {
          text: "Danh sách phiếu giặt là",
          onClick: () => this.loadSchedulerData()
        },
        {
          text: "Tạo phiếu hỏng đồ",
          onClick: () => this.loadSchedulerData()
        },
        {
          text: "Danh sách phiếu hỏng đồ",
          onClick: () => this.loadSchedulerData()
        },
        {
          text: "Chuyển thanh toán",
          onClick: () => this.loadSchedulerData()
        },
        {
          text: "Thanh toán",
          onClick: () => this.loadSchedulerData()
        },
        {
          text: "Check In",
          onClick: () => this.loadSchedulerData()
        },
        {
          text: "Check out",
          onClick: () => this.loadSchedulerData()
        },
        {
          text: "Thống kê trong ngày",
          onClick: () => this.loadSchedulerData()
        },
        {
          text: "Thống kê theo ngày",
          onClick: () => this.loadSchedulerData()
        }
      ]
    });

    menu.show(args);
  }
}
