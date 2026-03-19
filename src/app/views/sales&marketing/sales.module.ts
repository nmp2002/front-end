import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ReactiveFormsModule } from '@angular/forms';
import { FormsModule } from '@angular/forms';
import { MatDialogModule } from '@angular/material/dialog';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatButtonModule } from '@angular/material/button';
import { MatTableModule } from '@angular/material/table';
import { MatDatepickerModule } from '@angular/material/datepicker';
import { MatTabsModule } from '@angular/material/tabs';
import { MatGridListModule } from '@angular/material/grid-list';
import { MatRadioModule } from '@angular/material/radio';
import { DragDropModule } from '@angular/cdk/drag-drop'; // Import DragDropModule
import { DevExtremeModule } from 'devextreme-angular'
import { ChangeDetectorRef } from '@angular/core';
import {
  AvatarModule,
  ButtonGroupModule,
  ButtonModule,
  CardModule,
  FormModule,
  GridModule,
  NavModule,
  ProgressModule,
  TableModule,
  TabsModule,

} from '@coreui/angular';
import { IconModule } from '@coreui/icons-angular';
import { ChartjsModule } from '@coreui/angular-chartjs';
import { ScheduleModule } from '@syncfusion/ej2-angular-schedule'
import { DxSchedulerModule } from 'devextreme-angular';

import { CdkDrag } from '@angular/cdk/drag-drop';
import { DxDataGridModule, DxButtonModule, DxNumberBoxModule, DxDateBoxModule, DxTextAreaModule, DxTabPanelModule } from 'devextreme-angular';
import { DxTextBoxModule, DxCheckBoxModule, DxDropDownBoxModule, DxRadioGroupModule, DxListModule, DxPopupModule } from 'devextreme-angular';
import { DxSelectBoxModule } from "devextreme-angular/ui/select-box";
import { DxFormModule } from "devextreme-angular/ui/form";
import { DxTreeViewModule } from 'devextreme-angular';
import { DayPilotModule } from '@daypilot/daypilot-lite-angular';
import { SalesRoutingModule } from './sales-routing.module';

@NgModule({
  imports: [
    SalesRoutingModule,
    CardModule,
    NavModule,
    IconModule,
    TabsModule,
    CommonModule,
    GridModule,
    ProgressModule,
    ReactiveFormsModule,
    ButtonModule,
    FormModule,
    ButtonModule,
    ButtonGroupModule,
    ChartjsModule,
    AvatarModule,
    TableModule,
    FormsModule,
    ScheduleModule,
    DxSchedulerModule,
    MatDialogModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatButtonModule,
    MatTableModule,
    MatDatepickerModule,
    MatTabsModule,
    MatGridListModule,
    MatRadioModule,
    DragDropModule,
    DxDataGridModule,
    DxPopupModule,
    DxTreeViewModule,
    DayPilotModule,
    DxTabPanelModule,
    DevExtremeModule,
    DxButtonModule, DxNumberBoxModule, DxDateBoxModule,
    DxTextBoxModule, DxSelectBoxModule, DxCheckBoxModule, DxDropDownBoxModule, DxListModule, DxRadioGroupModule, DxTextAreaModule, DxFormModule

  ],
  declarations: []
})
export class SalesModule {
}
