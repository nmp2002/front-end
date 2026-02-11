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
import { DevExtremeModule, DxTemplateModule } from 'devextreme-angular';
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

import { DashboardRoutingModule } from './dashboard-routing.module';
import { HomepageComponent } from './homepage/homepage.component';
import { RackRateComponent } from './reservation/rackRate/rackrate.component';
import { WidgetsModule } from '../widgets/widgets.module';
import { ReservationComponent } from './reservation/Reservation.component';
import { ScheduleModule } from '@syncfusion/ej2-angular-schedule';
import { DxSchedulerModule } from 'devextreme-angular';
import { EventModalComponent } from './event-modal/event-modal.component';

import { FindCustomerModalComponent } from './reservation/find-customer-modal/find-customer-modal.component';
import { DepositModalComponent } from './reservation/deposit-modal/deposit-modal.component';
import { HourlySchedulerComponent } from './homepage/hourscheduler/hourscheduler.component';
import { CdkDrag } from '@angular/cdk/drag-drop';
import {
  DxDataGridModule,
  DxButtonModule,
  DxNumberBoxModule,
  DxDateBoxModule,
  DxTextAreaModule,
  DxTabPanelModule,
} from 'devextreme-angular';
import {
  DxTextBoxModule,
  DxCheckBoxModule,
  DxDropDownBoxModule,
  DxRadioGroupModule,
  DxListModule,
  DxPopupModule,
} from 'devextreme-angular';
import { DxSelectBoxModule } from 'devextreme-angular/ui/select-box';
import { DxFormModule } from 'devextreme-angular/ui/form';
import { DxTreeViewModule } from 'devextreme-angular';
import { DayPilotModule } from '@daypilot/daypilot-lite-angular';
import { GroupReservationComponent } from './GroupReservation/groupReservation.component';
import { SelectRoomComponent } from './GroupReservation/selectRoom/selectRoom.component';
import { GroupMemberComponent } from './GroupReservation/selectRoom/groupMember/groupMember.component';
import { MenuBarComponent } from './homepage/menu-bar/menu-bar.component';
import { ServiceComponent } from './event-modal/packages/packages.component';
import { PackagesHistoryComponent } from './event-modal/packages-history/packages-history.component';
import { FolioHistoryComponent } from './event-modal/folio-history/folio-history.component';
import { AccountPaymentComponent } from './event-modal/account-payment/acount-payment.component';
import { ChangeRoomPriceComponent } from './GroupReservation/changeRoomPrice/changeRoomPrice.component';
import { InvoicePrintComponent } from './event-modal/account-payment/invoice-print/invoice-print.component';
import { CashierManagementComponent } from './cashier-management/cashier-management.component';
import { PaymentExtensionComponent } from './event-modal/account-payment/payment-extension/payment-extension.component';
import { InvoicePrintGroupedComponent } from './event-modal/account-payment/invoice-print/invoice-print-grouped.component';
import { ResDetailComponent } from './homepage/res-detail/res-detail.component';
import { MenuCashierComponent } from './cashier-management/menu-cashier/menu-cashier.component';
import { CashierReportViewerComponent } from './cashier-management/cashier-report-viewer/cashier-report-viewer.component';
import { SafeUrlPipe } from './cashier-management/cashier-report-viewer/safe-url.pipe';
import { BreakfastPopupComponent } from './cashier-management/breakfast-popup/breakfast-popup.component';
import { DepositPaymentListPageComponent } from './cashier-management/deposit-payment-list/deposit-payment-list-page.component';
import { GuestFolioHistoryComponent } from './event-modal/guest-folio-history/guest-folio-history.component';
import { UserManagerComponent } from 'src/app/views/dashboard/user-manager/user-manager.component';
import { FindGroupModalComponent } from './GroupReservation/findGroupModal/findGroupModel.component';
import { MiniBarComponent } from './homepage/mini-bar/mini-bar.component';
import { LaundryBillComponent } from './event-modal/laundry/laundry-bill-history/laundry-bill-history.component';
import { LaudryBillListComponent } from './event-modal/laudry-bill-list/laudry-bill-list.component';
import { InvoicePrintPageComponent } from './event-modal/account-payment/invoice-print-page.component';
import { MiniBarListComponent } from './homepage/mini-bar/mini-bar-list/mini-bar-list.component';
import { DamageBillListComponent } from './homepage/damage-bill/damage-bill-list/damage-bill-list.component';
import { DamageBillComponent } from './homepage/damage-bill/damage-bill-create/damage-bill.component';
import { MoveRoomComponent } from './homepage/move-room/move-room.component';
import { InhouseGuestListComponent } from './reports/inhouse-guest-list/inhouse-guest-list.component';
import { ReportShellComponent } from './reports/_shared/report-shell/report-shell.component';
import { CheckoutGuestListComponent } from './reports/checkout-guest-list/checkout-guest-list.component';
import { RoomStatusReportComponent } from './reports/room-status-report/room-status-report.component';
import { DailyRevenueReportComponent } from './reports/daily-revenue-report/daily-revenue-report.component';
import { MonthlyRevenueReportComponent } from './reports/monthly-revenue-report/monthly-revenue-report.component';
import { ProjectedRevenueReportComponent } from './reports/projected-revenue-report/projected-revenue-report.component';

@NgModule({
  imports: [
    DashboardRoutingModule,
    CardModule,
    NavModule,
    IconModule,
    TabsModule,
    CommonModule,
    DxTemplateModule,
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
    DxButtonModule,
    DxNumberBoxModule,
    DxDateBoxModule,
    DxTextBoxModule,
    DxSelectBoxModule,
    DxCheckBoxModule,
    DxDropDownBoxModule,
    DxListModule,
    DxRadioGroupModule,
    DxTextAreaModule,
    DxFormModule,
  ],
  declarations: [
    HomepageComponent,
    InvoicePrintComponent,
    CashierManagementComponent,
    AccountPaymentComponent,
    MenuBarComponent,
    HourlySchedulerComponent,
    GroupMemberComponent,
    SelectRoomComponent,
    RackRateComponent,
    ReservationComponent,
    EventModalComponent,
    FindCustomerModalComponent,
    DepositModalComponent,
    GroupReservationComponent,
    ServiceComponent,
    PackagesHistoryComponent,
    FolioHistoryComponent,
    ChangeRoomPriceComponent,
    PaymentExtensionComponent,
    InvoicePrintGroupedComponent,
    ResDetailComponent,
    MenuCashierComponent,
    CashierReportViewerComponent,
    SafeUrlPipe,
    BreakfastPopupComponent,
    DepositPaymentListPageComponent,
    GuestFolioHistoryComponent,
    UserManagerComponent,
    FindGroupModalComponent,
    MiniBarComponent,
    LaundryBillComponent,
    LaudryBillListComponent,
    InvoicePrintPageComponent,
    MiniBarListComponent,
    DamageBillListComponent,
    DamageBillComponent,
    MoveRoomComponent,
    InhouseGuestListComponent,
    CheckoutGuestListComponent,
    RoomStatusReportComponent,
    DailyRevenueReportComponent,
    MonthlyRevenueReportComponent,
    ProjectedRevenueReportComponent,
    ReportShellComponent
  ],
})
export class DashboardModule { }