import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuardService } from '../../_services/auth-guard.service';

import { HomepageComponent } from './homepage/homepage.component';
import { SmallFieldComponent } from './SmallField/smallField.component';
import { GroupReservationComponent } from './GroupReservation/groupReservation.component';
import { UpdateModalComponent } from './update-modal/update-modal.component';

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
        path: 'smallFields',
        component: SmallFieldComponent,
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
        path: 'update',
        component: UpdateModalComponent,
        data: {
          title: 'Thông tin sân',
        },
      },
    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class DashboardRoutingModule {}
