import {
  Component,
  Input,
  Output,
  EventEmitter,
  ViewEncapsulation,
} from '@angular/core';

import { ResItemService } from 'src/app/_services/resItem.service';

@Component({
  selector: 'app-mini-bar',
  templateUrl: './mini-bar.component.html',
  styleUrls: ['./mini-bar.component.scss'],
  encapsulation: ViewEncapsulation.Emulated,
})
export class MiniBarComponent {
  @Input() isMiniBarPopupVisible: boolean = false;
  resItemTypeKind: any[];
  resItemType: any[];
  productData: any[];
  @Output() isMiniBarPopupVisibleChange = new EventEmitter<boolean>();
  constructor(private resItemService : ResItemService) {}
  
  ngOnInit(): void {
    this.loadResItemTypeKind();
  }
  loadResItemTypeKind() {
    this.resItemService.getResItemTypeKind().subscribe((data => {
      this.resItemTypeKind = data;
    }));
  }

  loadResItemType() {
    this.resItemService.getResitemType().subscribe((data => {
      this.resItemType = data;
    }));
  }

  onClose() {
    // emit/close popup
    this.isMiniBarPopupVisible = false;
    this.isMiniBarPopupVisibleChange.emit(this.isMiniBarPopupVisible);
  }

}
