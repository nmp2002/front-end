import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-breakfast-popup',
  templateUrl: './breakfast-popup.component.html',
  styleUrls: ['./breakfast-popup.component.scss']
})
export class BreakfastPopupComponent {
  @Input() visible: boolean = false;
  @Input() data: any;

  search = {
    fromDate: '',
    toDate: '',
    all: false
  };

  close() {
    this.visible = false;
  }
}
