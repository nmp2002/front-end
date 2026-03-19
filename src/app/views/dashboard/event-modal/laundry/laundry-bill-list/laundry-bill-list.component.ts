import { Component, OnInit,ViewChild, ElementRef } from '@angular/core';

@Component({
  selector: 'app-laundry-bill-list',
  templateUrl: './laundry-bill-list.component.html',
  styleUrls: ['./laundry-bill-list.component.scss']
})
export class LaundryBillListComponent implements OnInit {

  constructor() { }
  
  filter = {
     nguoiTaoPhieu: '',
   }
  manager = []
  options = ["Danh sách phiếu", "Danh sách hủy", "Tất cả"];
  selectedOption = "Danh sách phiếu"; // giá trị mặc định
  
  
  
   ngOnInit(): void {
  }
  
   
   
@ViewChild('alertBox') alertBox!: ElementRef<HTMLDivElement>;
  showAlert(message: string): void {
    if (this.alertBox) {
      this.alertBox.nativeElement.innerHTML = "✅ Cập nhật thành công: " + message;
    }
}



}
