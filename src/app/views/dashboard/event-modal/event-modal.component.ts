import { Component, Inject } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { MatDialogRef, MAT_DIALOG_DATA } from '@angular/material/dialog';

@Component({
  selector: 'app-event-modal',
  templateUrl: './event-modal.component.html',
  styleUrls: ['./event-modal.component.scss']
})
export class EventModalComponent {
  form: FormGroup;

  constructor(
    private fb: FormBuilder,
    public dialogRef: MatDialogRef<EventModalComponent>,
    @Inject(MAT_DIALOG_DATA) public data: any
  ) {
    this.form = this.fb.group({
      blockId: [data.blockId],
      bbName: [data.bbName],
      status: [data.status],
      startDate: [data.startDate],
      endDate: [data.endDate],
      owner: [data.owner],
      accountType: [data.accountType],
      blockedNights: [data.blockedNights],
      pickedUpNights: [data.pickedUpNights],
      availableNights: [data.availableNights],
      netRateNights: [data.netRateNights],
      blockedRevenue: [data.blockedRevenue],
      pickedUpRevenue: [data.pickedUpRevenue],
      availableRevenue: [data.availableRevenue],
      netRateRevenue: [data.netRateRevenue],
      blockedCatering: [data.blockedCatering],
      pickedUpCatering: [data.pickedUpCatering],
      availableCatering: [data.availableCatering],
      netRateCatering: [data.netRateCatering],
      comments: [data.comments]
    });
  }

  onCancel(): void {
    this.dialogRef.close();
  }

  onSubmit(): void {
    if (this.form.valid) {
      this.dialogRef.close(this.form.value);
    }
  }
}
