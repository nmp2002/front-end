import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuardService } from '../../_services/auth-guard.service';

import { HomepageComponent } from './homepage/homepage.component';
import { ReservationComponent } from './reservation/Reservation.component';
import { GroupReservationComponent } from './GroupReservation/groupReservation.component';
import { PackagesHistoryComponent } from './event-modal/packages-history/packages-history.component';
import { FolioHistoryComponent } from './event-modal/folio-history/folio-history.component';
import { AccountPaymentComponent } from './event-modal/account-payment/acount-payment.component';
import { InvoicePrintPageComponent } from './event-modal/account-payment/invoice-print-page.component';
import { CashierManagementComponent } from './cashier-management/cashier-management.component';
import { DepositPaymentListPageComponent } from './cashier-management/deposit-payment-list/deposit-payment-list-page.component';
import { GuestFolioHistoryComponent } from './event-modal/guest-folio-history/guest-folio-history.component';
import { LaundryBillComponent } from './event-modal/laundry/laundry-bill-history/laundry-bill-history.component';
import { LaudryBillListComponent } from './event-modal/laudry-bill-list/laudry-bill-list.component';
import { InhouseGuestListComponent } from './reports/inhouse-guest-list/inhouse-guest-list.component';
import { CheckoutGuestListComponent } from './reports/checkout-guest-list/checkout-guest-list.component';
import { RoomStatusReportComponent } from './reports/room-status-report/room-status-report.component';
import { DailyRevenueReportComponent } from './reports/daily-revenue-report/daily-revenue-report.component';
import { MonthlyRevenueReportComponent } from './reports/monthly-revenue-report/monthly-revenue-report.component';
import { ProjectedRevenueReportComponent } from './reports/projected-revenue-report/projected-revenue-report.component';


const routes: Routes = [
  {
    path: '',
    data: {
      title: $localize`Trang chủ`,
    },
    children: [
      {
        path: '',
        component: HomepageComponent,
        canActivate: [AuthGuardService],
      },

      // Single-token payload route (Base64URL of JSON: {resCode, arrival, departure, roomId?})
      {
        path: 'reservation/:payload',
        component: ReservationComponent,
        canActivate: [AuthGuardService],
        data: { title: 'Thông tin phòng' },
      },

      {
        path: 'reservation/:resCode/:arrival/:departure/:roomId',
        component: ReservationComponent,
        canActivate: [AuthGuardService],
        data: { title: 'Thông tin phòng' },
      },
      {
        path: 'reservation/:resCode/:arrival/:departure',
        component: ReservationComponent,
        canActivate: [AuthGuardService],
        data: { title: 'Thông tin phòng' },
      },
      {
        path: 'reservation/:resCode',
        component: ReservationComponent,
        canActivate: [AuthGuardService],
        data: {
          title: 'Thông tin phòng',
        },
      },
      {
        path: 'reservation',
        component: ReservationComponent,
        canActivate: [AuthGuardService],
        data: {
          title: 'Thông tin phòng',
        },
      },
      {
        path: 'groupReservation',
        component: GroupReservationComponent,
         canActivate: [AuthGuardService],
        data: {
          title: 'Thông tin sân',
        },
      },
      {
        path: 'packages-history',
        component: PackagesHistoryComponent,
        canActivate: [AuthGuardService],
        data: {
          title: 'Lịch sử dịch vụ',
        },
      },
      {
        path: 'folio-history',
        component: FolioHistoryComponent,
        canActivate: [AuthGuardService],
        data: {
          title: 'Lịch sử dịch vụ',
        },
      },
      {
        path: 'account-payment/:guestResId',
        component: AccountPaymentComponent,
        canActivate: [AuthGuardService],
        data: {
          title: 'Lịch sử dịch vụ',
        },

      },
      {
        path: 'account-payment/print/:res',
        component: InvoicePrintPageComponent,
        canActivate: [AuthGuardService],
        data: { title: 'In hóa đơn' }
      },
      {
        path: 'cashier-management',
        component: CashierManagementComponent,
        canActivate: [AuthGuardService],
        data: {
          title: 'Lịch sử dịch vụ',
        },
      },
      {
        path: 'cashier-management/deposit-payment',
        component: DepositPaymentListPageComponent,
        canActivate: [AuthGuardService],
        data: {
          title: 'Lịch sử dịch vụ',
        },
      },
        {
        path: 'guest-folio-history',
        component: GuestFolioHistoryComponent,
        canActivate: [AuthGuardService],
        data: {
          title: 'Lịch sử dịch vụ',
        },
      },
       {
        path: 'laundry-bill',
        component: LaundryBillComponent,
        data: {
          title: 'Lịch sử dịch vụ',
        },
      },
      {
        path: 'laundry-bill-list',
        component: LaudryBillListComponent,
        data: {
          title: 'In bill Lịch sử dịch vụ',
        },
      },

      {
        path: 'reports/inhouse-guest-list',
        component: InhouseGuestListComponent,
        canActivate: [AuthGuardService],
        data: { title: 'Danh sách khách lưu trú' },
      },

      {
        path: 'reports/checkout-guest-list',
        component: CheckoutGuestListComponent,
        canActivate: [AuthGuardService],
        data: { title: 'Danh sách khách trả phòng trong ngày' },
      },

      {
        path: 'reports/room-status-report',
        component: RoomStatusReportComponent,
        canActivate: [AuthGuardService],
        data: { title: 'Báo cáo tình trạng phòng' },
      },

      {
        path: 'reports/daily-revenue-report',
        component: DailyRevenueReportComponent,
        canActivate: [AuthGuardService],
        data: { title: 'Báo cáo doanh thu hàng ngày' },
      },

      {
        path: 'reports/monthly-revenue-report',
        component: MonthlyRevenueReportComponent,
        canActivate: [AuthGuardService],
        data: { title: 'Báo cáo doanh thu tháng' },
      },

      {
        path: 'reports/projected-revenue-report',
        component: ProjectedRevenueReportComponent,
        canActivate: [AuthGuardService],
        data: { title: 'Báo cáo doanh thu dự kiến' },
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DashboardRoutingModule { }
