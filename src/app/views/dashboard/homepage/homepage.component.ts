import { Component, AfterViewInit } from '@angular/core';
import { DayPilot } from 'daypilot-pro-angular';
import { MatDialog } from '@angular/material/dialog';
import { EventModalComponent } from '../event-modal/event-modal.component';
import { BookingModalComponent } from '../booking-modal/booking-modal.component';
import { RackRateComponent } from '../search-field-result/rackrate.component'
import { ReservationsService } from '../../../_services/reservations.service';
import { RoomsService } from '../../../_services/rooms.service';
import { Router } from '@angular/router';
import { SmallFieldComponent } from '../SmallField/smallField.component';
import { forkJoin } from 'rxjs';
@Component({
  selector: 'app-homepage',
  templateUrl: './homepage.component.html',
  styleUrls: ['./homepage.component.scss'],
})
export class HomepageComponent implements AfterViewInit {
  dp: DayPilot.Scheduler;
  selectedEventId: string | null = null;

  constructor(private dialog: MatDialog,private reservationsService: ReservationsService,private roomsService :RoomsService,private router: Router) {}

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
        { groupBy: "Cell",format:" " }
      ],

      cellDuration:720,
      treeEnabled: true,
      scrollDelayCells: 100,
      height: 500,
      eventMovingStartEndEnabled: true,
      eventClickHandling: "Select",
      rectangleSelectMode: "Free",
      rectangleSelectHandling: "EventSelect",
      rowHeaderColumns: [
        { title: "Room", width: 30 },   // Cột đầu tiên: Tên phòng
        { title: "Type", width: 30, display: "type"  },   // Cột thứ hai: Số giường
        { title: "Status", width: 40,display: "status"  }   // Cột thứ ba: Trạng thái phòng (icon)
    ],
      contextMenu: new DayPilot.Menu({
        items: [
          { text: "Edit", onClick: args => this.openEditEventDialog(args.source) },
          { text: "Delete", onClick: args => this.dp.events.remove(args.source) },
          { text: "Click", onClick: args => this.dp.events.add(args.source) },
          {
            text: "Submenu", items: [
                {
                    text: "Edit", onClick: args => this.dp.events.edit(args.source)
                },
                {
                    text: "Delete", onClick: args => this.dp.events.remove(args.source)
                },
            ]
        },
        ],

      }),
     onEventClicked: (args) => this.onEventClicked(args.e.data), // Gọi hàm xử lý sự kiện nhấp chuột trái
      onTimeRangeSelected: (args) => this.openNewEvent(args),
    });

    this.dp.init();
    this.dp.scrollTo(today);
    this.loadSchedulerData();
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



openNewEventDialog(args: DayPilot.SchedulerTimeRangeSelectedArgs): void {
  const selectedRoomId = args.resource;
  this.reservationsService.getMaxResCode().subscribe(maxResCode => {
    // Tăng giá trị resCode nếu có, nếu không bắt đầu từ 1
    const nextResCode = maxResCode ? maxResCode + 1 : 1;

    const dialogRef = this.dialog.open(BookingModalComponent, {
      data: {
        resCode: nextResCode, // Sử dụng giá trị resCode
        arrivalDate: args.start,
        departureDate: args.end,
        roomId: selectedRoomId
      }
    });

    dialogRef.afterClosed().subscribe(result => {
      if (result) {
        this.dp.events.add({
          start: args.start,
          end: args.end,
          id: result.resCode,
          text: result.resCode,
          resource: selectedRoomId
        });
        this.dp.message("Created Booking Success");
      }
      this.dp.clearSelection();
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
    this.router.navigate(['/dashboard/smallFields'], {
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


openEditEventDialog(event: DayPilot.Event): void {
  // Kiểm tra xem event.data.start có phải là đối tượng Date hay không
  const startDate = new Date(event.data.start);  // Chuyển đổi thành đối tượng Date nếu cần
  const endDate = new Date(event.data.end);      // Chuyển đổi thành đối tượng Date nếu cần

  // Kiểm tra lại sau khi chuyển đổi
  console.log('Start Date:', startDate);
  console.log('End Date:', endDate);
  console.log("rescode",event.data.resCode);
  // Điều hướng tới trang với query params
  this.router.navigate(['/dashboard/smallFields'], {
    queryParams: {
      resCode: event.data.id,  // Lấy resCode từ event.data thay vì id
      arrivalDate: startDate.toISOString(),  // Chuyển start date thành ISO string
      departureDate: endDate.toISOString(),  // Chuyển end date thành ISO string
      roomId: event.data.roomId  // roomId
    }
  });
}



  onEventClicked(event: DayPilot.Event): void {
    // Đổi màu sự kiện khi nhấp chuột trái
    this.dp.events.list.forEach(e => {
      if (e.id.toString() === event.id.toString()) {
        e.cssClass = "selected-event";  // Thêm lớp CSS để thay đổi màu sắc
        this.selectedEventId = e.id.toString();
      } else {
        e.cssClass = "";  // Xóa lớp CSS cho các sự kiện khác
      }
    });
    this.dp.update({ events: this.dp.events.list });
  }

  onEventRightClick(event: DayPilot.Event): void {
    // Đổi màu sự kiện khi nhấp chuột phải
    this.dp.events.list.forEach(e => {
      if (e.id.toString() === event.id.toString()) {
        e.cssClass = "selected-event";
      }
    });
    this.dp.update({ events: this.dp.events.list });
  }
}
