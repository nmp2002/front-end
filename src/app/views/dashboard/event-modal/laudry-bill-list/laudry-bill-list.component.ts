import { Component, OnInit,ViewChild, ElementRef } from '@angular/core';

@Component({
  selector: 'app-laudry-bill-list',
  templateUrl: './laundry-bill-list.component.html',
  styleUrls: ['./laudry-bill-list.component.scss']
})
export class LaudryBillListComponent implements OnInit {

  constructor() { }

  ngOnInit(): void {
  }
  @ViewChild('alertBox') alertBox!: ElementRef<HTMLDivElement>;
  showAlert(message: string): void {
    if (this.alertBox) {
      this.alertBox.nativeElement.innerHTML = "✅ Cập nhật thành công: " + message;
    }
}
options = ["Danh sách phiếu", "Danh sách hủy", "Tất cả"];
selectedOption = "Danh sách phiếu"; // giá trị mặc định

}
