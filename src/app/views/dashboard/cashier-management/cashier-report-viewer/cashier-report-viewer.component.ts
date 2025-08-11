import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-cashier-report-viewer',
  templateUrl: './cashier-report-viewer.component.html',
  styleUrls: ['./cashier-report-viewer.component.scss']
})
export class CashierReportViewerComponent {
  @Input() reportUrl: string = '';
  @Input() visible: boolean = false;
  close() {
    this.visible = false;
  }
}
