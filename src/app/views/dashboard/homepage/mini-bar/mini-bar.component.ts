import {
  Component,
  Input,
  Output,
  EventEmitter,
  ViewEncapsulation,
} from '@angular/core';

@Component({
  selector: 'app-mini-bar',
  templateUrl: './mini-bar.component.html',
  styleUrls: ['./mini-bar.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
})
export class MiniBarComponent {
  @Input() isMiniBarPopupVisible: boolean = false;
  serviceTypes: any[];
  productTypeData: any[];
  productData: any[];
  @Output() isMiniBarPopupVisibleChange = new EventEmitter<boolean>();
  constructor() {}
  
  ngOnInit(): void {
  }

  

  onClose() {
    // emit/close popup
    this.isMiniBarPopupVisible = false;
    this.isMiniBarPopupVisibleChange.emit(this.isMiniBarPopupVisible);
  }

}
