import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuardService } from '../../_services/auth-guard.service';


const routes: Routes = [
  {
    path: '',
    data: {
      title: $localize`Trang chủ`,
    },
    children: [



    ],
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule],
})
export class SalesRoutingModule {}
