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

  constructor(private dialog: MatDialog, private reservationsService: ReservationsService, private roomsService: RoomsService, private router: Router,private reservationStateService: ReservationStateService) { }

  ngAfterViewInit(): void {
    this.initializeScheduler();
  }

  initializeScheduler(): void {
    const today = DayPilot.Date.today();
    this.dp = new DayPilot.Scheduler('dp', {
      startDate: today,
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
        { title: "Room", width: 30 },   // Cột đầu tiên: Tên phòng
        { title: "Type", width: 30, display: "type" },   // Cột thứ hai: Số giường
        { title: "Status", width: 40, display: "status" }   // Cột thứ ba: Trạng thái phòng (icon)
      ],
      // Vô hiệu hóa menu chuột phải mặc định của event
      onEventRightClick: (args) => this.onTimeRangeRightClick(args), // Gọi lại logic onTimeRangeRightClick
      onTimeRangeRightClick: (args) => this.onTimeRangeRightClick(args), // Xử lý chuột phải trên khoảng thời gian
      onTimeRangeSelected: (args) => this.onTimeRangeRightClick(args),
      onRectangleSelect: (args) => {
        console.log("Rectangle selection started:", args);
        this.dp.multiselect.clear(); // Xóa tất cả các sự kiện đang được chọn
      },
    });

    this.dp.init();
    this.dp.scrollTo(today);
    this.loadSchedulerData();

  }
  onTimeRangeRightClick(args: any): void {
    const menu = new DayPilot.Menu({
      items: [
        {
          text: "Tạo mới",
          items: [
            {
              text: "Tạo phiếu khách lẻ",
              onClick: () => this.openNewEvent(args)
            },
            {
              text: "Tạo phiếu khách đoàn",
              onClick: () => this.openNewGroupReservation(args)
            },
          ]
        },

        {
          text: "Xem thông tin",
          onClick: () => this.openEditEventDialog(args.e)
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

  loadSchedulerData(): void {
    this.roomsService.getRooms().subscribe((rooms: any[]) => {
      if (!rooms || rooms.length === 0) return;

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
            resource: reservation.roomId.toString()
          };
        });

        console.log("allEvents", allEvents);
        this.dp.update({ resources, events: allEvents });
      });
    });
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

    this.reservationStateService.setState({
      arrivalDate: arrivalDate.toISOString(),
      departureDate: departureDate.toISOString(),
    });
    console.log("arrivalDate", arrivalDate.toISOString());
    console.log("departureDate", departureDate.toISOString());
    this.router.navigate(['/dashboard/groupReservation']);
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

}
