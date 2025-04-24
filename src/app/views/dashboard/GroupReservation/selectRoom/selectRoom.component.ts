import { Component, EventEmitter, Input, Output } from '@angular/core';

@Component({
  selector: 'app-select-room',
  templateUrl: './selectRoom.component.html',
  styleUrls: ['./selectRoom.component.scss'],
})
export class SelectRoomComponent {
  @Input() isOpenSelectRoom = false;
  @Input() arrivalDate!: Date | null;
  @Input() departureDate!: Date | null;
  @Output() close = new EventEmitter<void>();
  // Data for the grid
  roomData = [
    {
      roomType: 'Executive',
      available: 7,
      selected: 0,
      remaining: 7,
      childRooms: [
        { roomNumber: '303', roomType: 'DBL', status: 'Available', selected: false },
        { roomNumber: '306', roomType: 'DBL', status: 'Available', selected: false },
        { roomNumber: '308', roomType: 'DBL', status: 'Available', selected: false },
      ],
    },
    {
      roomType: 'Deluxe',
      available: 5,
      selected: 0,
      remaining: 5,
      childRooms: [
        { roomNumber: '403', roomType: 'DBL', status: 'Available', selected: false },
        { roomNumber: '406', roomType: 'DBL', status: 'Available', selected: false },
        { roomNumber: '408', roomType: 'DBL', status: 'Available', selected: false },
      ],
    },
  ];


  // Options for the area dropdown
  areaOptions = ['ALL', 'North', 'South', 'East', 'West'];
  selectedArea = 'ALL';

  // Total rooms selected
  totalRooms = 0;

  // Event handlers for buttons
  onBack() {
    console.log('Back button clicked');
  }

  onNext() {
    console.log('Next button clicked');
  }


   // Hàm đóng dialog
   closeDialog() {
    this.close.emit();
  }
}
