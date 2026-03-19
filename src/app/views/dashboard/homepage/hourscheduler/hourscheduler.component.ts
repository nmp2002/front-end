import { AfterViewInit, Component, Input, OnInit } from '@angular/core';
import { DayPilot } from '@daypilot/daypilot-lite-angular';

@Component({
  selector: 'app-hourscheduler',
  templateUrl: './hourscheduler.component.html',
  styleUrls: ['./hourscheduler.component.scss'],
})
export class HourlySchedulerComponent implements AfterViewInit {
  @Input() roomsList: any[] = [];
  dp: DayPilot.Scheduler;
  selectedRoomId: string | null = null; // Nếu bạn muốn làm nổi bật phòng

  ngAfterViewInit(): void {
    this.initializeScheduler();
  }

  initializeScheduler(): void {
    const today = DayPilot.Date.today();
    this.dp = new DayPilot.Scheduler('dp-hour', {
      startDate: today,
      days: 3,
      scale: "Hour",
      cellDuration: 60, // mỗi giờ một ô
      timeHeaders: [
        { groupBy: "Day", format: "dd/MM/yyyy" },
        { groupBy: "Hour", format: "h tt" } // hoặc "HH:mm"
      ],
      height: 500,
      // treeEnabled: true,
      scrollDelayCells: 100,
      // eventClickHandling: "Select",
      // rectangleSelectMode: "Free",
      // rectangleSelectHandling: "EventSelect",
      // eventMovingStartEndEnabled: true,
      // rowHeaderColumns: [
      //   { title: "Room", width: 30 },
      //   { title: "Type", width: 30, display: "type" },
      //   { title: "Status", width: 40, display: "status" }
      // ],
      onEventRightClick: (args) => this.onTimeRangeRightClick(args),
      // onTimeRangeRightClick: (args) => this.onTimeRangeRightClick(args),
      onTimeRangeSelected: (args) => this.onTimeRangeRightClick(args),
      // onRectangleSelect: (args) => {
      //   console.log("Rectangle selection started:", args);
      //   this.dp.multiselect.clear();
      // },
      onBeforeTimeHeaderRender: (args) => this.onBeforeTimeHeaderRender(args),
      onEventClick: (args) => this.onReservationClick(args),
      onBeforeEventRender: (args) => {
        // const status = args.data['reservationData']?.status;
        // switch (status) {
        //   case 1:
        //     args.data.backColor = "#ffffff";
        //     args.data.fontColor = "#000000";
        //     break;
        //   case 2:
        //     args.data.backColor = "#ffcccc";
        //     break;
        //   case 3:
        //     args.data.backColor = "#ccffcc";
        //     break;
        //   default:
        //     args.data.backColor = "#e0e0e0";
        //     break;
        // }
        // args.data.barHidden = true;
      }
    });



    this.dp.init();

    this.loadRoomResources();
  }

  loadRoomResources(): void {
    const resources = this.roomsList.map(room => ({
      id: room.id.toString(),
      name: room.roomNo,
      type: room.roomTypeName || '',
      status: room.roomStatusName || ''
    }));

    this.dp.update({
      resources: resources,
      events: [] // sơ đồ theo giờ không cần reservation
    });
  }

  onTimeRangeRightClick(args: any) {
    console.log("Right click on time range:", args);
  }

  onBeforeTimeHeaderRender(args: any) {
    // Tuỳ chọn thêm logic xử lý thời gian ở đây
  }

  onReservationClick(args: any) {
    // Xử lý click sự kiện nếu có
  }
}
