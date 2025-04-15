import { AfterViewInit, Component, ViewChild } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { MatDialogRef } from '@angular/material/dialog';
import { DayPilot, DayPilotModule, DayPilotSchedulerComponent } from 'daypilot-pro-angular';
import { DataService, ExtendedEventData } from './data.service';

@Component({
  selector: 'app-update-modal',
  standalone: true,
  imports: [DayPilotModule, FormsModule],
  providers: [DataService],
  template: `
    <div class="toolbar">
      <input type="text" placeholder="Filename" [(ngModel)]="filename" />
      <button (click)="exportToExcel()">Export</button>
    </div>
    <daypilot-scheduler [config]="config" [events]="events" #scheduler></daypilot-scheduler>
  `,
  styles: [`
    .toolbar {
      display: flex;
      align-items: center;
      padding: 8px;
      margin-bottom: 15px;
      background-color: #f8f9fa;
      border: 1px solid #ddd;
      border-radius: 4px;
    }

    .toolbar input[type="text"] {
      margin-right: 8px;
      padding: 6px 10px;
      border: 1px solid #ccc;
      border-radius: 4px;
      font-size: 14px;
      width: 200px;
    }

    .toolbar button {
      padding: 6px 12px;
      background-color: #6c757d;
      color: #ffffff;
      border: none;
      border-radius: 4px;
      font-size: 14px;
      cursor: pointer;
      transition: background-color 0.3s ease;
    }

    .toolbar button:hover {
      background-color: #5a6268;
    }
  `]
})
export class UpdateModalComponent  implements AfterViewInit {

  filename: string = "scheduler.xlsx";

  @ViewChild('scheduler')
  scheduler!: DayPilotSchedulerComponent;

  events: DayPilot.EventData[] = [];

  config: DayPilot.SchedulerConfig = {
    timeHeaders: [{"groupBy":"Month"},{"groupBy":"Day","format":"d"}],
    scale: "Day",
    days: 365,
    startDate: new DayPilot.Date(new Date()),
    durationBarVisible: false,
    onTimeRangeSelected: async (args) => {
      const scheduler = args.control;
      const modal = await DayPilot.Modal.prompt("Create a new event:", "Event 1");
      scheduler.clearSelection();
      if (modal.canceled) { return; }
      scheduler.events.add({
        start: args.start,
        end: args.end,
        id: DayPilot.guid(),
        resource: args.resource,
        text: modal.result
      });
    },
    treeEnabled: true,

    onBeforeRowHeaderRender: args => {
      if (args.row.id === "summary") {
        args.row.backColor = "#cadffb";
      }
    },
    onBeforeCellRender: args => {
      if (args.cell.resource === "summary") {
        const total = args.control.events.forRange(args.cell.start, args.cell.end);
        args.cell.properties.text = total.length > 0 ? `${total.length}` : "";

        // Sử dụng CSS thay vì đặt trực tiếp
        args.cell.properties.cssClass = "cell-center";

        args.cell.properties.backColor = "#d5e2fa";
      }
    },

    onBeforeEventRender: args => {
      const data = <ExtendedEventData>args.data;
      args.data.backColor = data.color;
      args.data.borderColor = data.color;
      args.data.fontColor = "#ffffff";
    }
  };

  constructor(private ds: DataService) {
  }

  ngAfterViewInit(): void {
    this.ds.getResources().subscribe(result => this.config.resources = result);

    // this.scheduler.control.scrollTo("2025-10-01");

    const from = this.scheduler.control.visibleStart();
    const to = this.scheduler.control.visibleEnd();
    this.ds.getEvents(from, to).subscribe(result => {
      this.events = result;
    });
  }

  exportToExcel(): void {
    const options = {
      area: "full"
    };

  }

}
