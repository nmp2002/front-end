import { Component, EventEmitter, Input, Output, OnInit } from '@angular/core';

@Component({
  selector: 'app-group-member',
  templateUrl: './groupMember.component.html',
  styleUrls: ['./groupMember.component.scss']
})
export class GroupMemberComponent implements OnInit {
  @Input() isGroupFormVisible = false;
  @Input() selectedRooms: any[] = [];
  @Output() close = new EventEmitter<void>();
  rooms: any[] = [];
  dataSource: any[] = [];
  guestTypes: string[] = ['Người lớn', 'Trẻ em'];
  currencies: string[] = ['VND', 'USD', 'EUR'];

  constructor() {}

  ngOnInit(): void {
    console.log('GroupMemberComponent initialized, selectedRooms:', this.selectedRooms);

    this.dataSource = this.selectedRooms.map(r => ({
      representative: false,
      guestType: 'Người lớn',
      roomCode: r.roomCode,
      roomTypeCode: r.roomTypeCode ,
      guestName: '',
      adults: 1,
      children: 0,
      breakfast: 1,
      price: 0,
      currency: 'VND',
      note: ''
    }));

    this.dataSource = this.dataSource;
  }

  cancel() {
    this.close.emit();
    this.isGroupFormVisible = false;
  }
  onRowDblClick(e: any) {
    const clickedRowData = e.data;
    const clickedIndex = e.rowIndex;

    // Clone object
    const newRow = { ...clickedRowData };

    // Chèn vào ngay sau dòng hiện tại
    const newData = [...this.dataSource];
    newData.splice(clickedIndex + 1, 0, newRow); // chèn vào sau

    this.dataSource = newData;
  }


}
