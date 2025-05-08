import { Component, AfterViewInit } from '@angular/core';
import { DayPilot } from 'daypilot-pro-angular';
import { MatDialog } from '@angular/material/dialog';
import { EventModalComponent } from '../event-modal/event-modal.component';
import { BookingModalComponent } from '../booking-modal/booking-modal.component';
import { RackRateComponent } from '../reservation/rackRate/rackrate.component';
import { ReservationsService } from '../../../_services/reservations.service';
import { RoomsService } from '../../../_services/rooms.service';
import { Router } from '@angular/router';
import { ReservationComponent } from '../reservation/Reservation.component';
import { forkJoin } from 'rxjs';
import { ReservationStateService } from '../../../_services/reservationState.service';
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
  selectedReservation: any = {};
  menuItems1 = [
    { id: 1, name: 'Item 1' },
    { id: 2, name: 'Item 2' },
    { id: 3, name: 'Item 3' }
  ];

  menuItems2 = [
    { id: 1, name: 'Item A' },
    { id: 2, name: 'Item B' },
    { id: 3, name: 'Item C' }
  ];
  constructor(private dialog: MatDialog, private reservationsService: ReservationsService, private roomsService: RoomsService, private router: Router, private reservationStateService: ReservationStateService) { }

  ngAfterViewInit(): void {
    this.initializeScheduler();
  }

  initializeScheduler(): void {
    const today = DayPilot.Date.today();
    const yesterday = today.addDays(-1);
    this.dp = new DayPilot.Scheduler('dp', {
      startDate: yesterday,
      days: 365,
      scale: "CellDuration",
      timeHeaders: [
        { groupBy: "Month", format: "MMMM yyyy" },
        { groupBy: "Day", format: "d" },
        { groupBy: "Cell", format: " " } // Giữ nguyên format là string trống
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
      onTimeRangeSelected: (args) => this.onTimeRangeRightClick(args),
      onRectangleSelect: (args) => {
        console.log("Rectangle selection started:", args);
        this.dp.multiselect.clear();
      },
      onBeforeTimeHeaderRender: (args) => this.onBeforeTimeHeaderRender(args),
      onEventClick: (args) => this.onReservationClick(args),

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

  onBeforeTimeHeaderRender(args: any): void {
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
      const resources = rooms.map(room => ({
        id: room.id.toString(),
        name: room.roomNo,
        type: room.roomTypeCode,
        status: room.status,
      }));

      this.reservationsService.getAllReservation().subscribe((reservations: any[]) => {
        const allEvents = reservations.map(reservation => {
          const arrival = new Date(reservation.arrivalDate);
          const departure = new Date(reservation.departureDate);

          arrival.setHours(20, 0, 0, 0); // tránh bị trừ ngày do timezone
          departure.setHours(12, 0, 0, 0);

          return {
            id: reservation.resCode?.toString() || 'undefined',
            text: reservation.resCode || 'No resCode',
            roomId: reservation.roomId,
            start: new DayPilot.Date(arrival.toISOString()),
            end: new DayPilot.Date(departure.toISOString()),
            resource: reservation.roomId.toString(),
            reservationData: reservation
          };
        });
        this.allEvents = allEvents;
        console.log("allEvents", allEvents);
        this.dp.update({ resources, events: allEvents });
      });
    });
  }


  onRoomSelected(e: any): void {
    const selectedRoomId = e.value?.toString();
    if (selectedRoomId && this.dp) {
      this.selectedRoomId = selectedRoomId; // gán để dùng lại trong onBeforeRowHeaderRender
      this.dp.scrollToResource(selectedRoomId);
      this.dp.update(); // cần update để gọi lại render
    }
  }

  onReservationClick(args: any): void {
    const eventId = args.e.id();
    const event = this.allEvents.find(ev => ev.id === eventId);

    if (event && event.reservationData) {
      this.selectedReservation = { ...event.reservationData };

      // nếu cần format ngày:
      this.selectedReservation.arrivalDate = new Date(this.selectedReservation.arrivalDate);
      this.selectedReservation.departureDate = new Date(this.selectedReservation.departureDate);
    }

    console.log("Selected full reservation:", this.selectedReservation);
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
