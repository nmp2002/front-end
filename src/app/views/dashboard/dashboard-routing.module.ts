import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuardService } from '../../_services/auth-guard.service';

import { HomepageComponent } from './homepage/homepage.component';
import { ReservationComponent } from './reservation/Reservation.component';
import { GroupReservationComponent } from './GroupReservation/groupReservation.component';
import { PackagesHistoryComponent } from './event-modal/packages-history/packages-history.component';
import { FolioHistoryComponent } from './event-modal/folio-history/folio-history.component';
import { AccountPaymentComponent } from './event-modal/account-payment/acount-payment.component';
import { CashierManagementComponent } from './cashier-management/cashier-management.component';
import { DepositPaymentListPageComponent } from './cashier-management/deposit-payment-list/deposit-payment-list-page.component';
import { GuestFolioHistoryComponent } from './event-modal/guest-folio-history/guest-folio-history.component';
import { LaundryBillComponent } from './event-modal/laundry/laundry-bill-history/laundry-bill-history.component';
import { LaudryBillListComponent } from './event-modal/laudry-bill-list/laudry-bill-list.component';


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

      {
        path: 'reservation',
        component: ReservationComponent,
        data: {
          title: 'Thông tin sân',
        },
      },
      {
        path: 'groupReservation',
        component: GroupReservationComponent,
        data: {
          title: 'Thông tin sân',
        },
      },
      {
        path: 'packages-history',
        component: PackagesHistoryComponent,
        data: {
          title: 'Lịch sử dịch vụ',
        },
      },
      {
        path: 'folio-history',
        component: FolioHistoryComponent,
        data: {
          title: 'Lịch sử dịch vụ',
        },
      },
      {
        path: 'account-payment/:guestResId',
        component: AccountPaymentComponent,
        data: {
          title: 'Lịch sử dịch vụ',
        },

      },
      {
        path: 'cashier-management',
        component: CashierManagementComponent,
        data: {
          title: 'Lịch sử dịch vụ',
        },
      },
      {
        path: 'cashier-management/deposit-payment',
        component: DepositPaymentListPageComponent,
        data: {
          title: 'Lịch sử dịch vụ',
        },
      },
        {
        path: 'guest-folio-history',
        component: GuestFolioHistoryComponent,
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
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DashboardRoutingModule { }
