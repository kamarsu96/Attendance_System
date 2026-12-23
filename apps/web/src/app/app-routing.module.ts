import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { LoginComponent } from './features/auth/login.component';
import { DashboardComponent } from './features/dashboard/dashboard.component';
import { LayoutComponent } from './core/components/layout/layout.component';
import { EmployeesComponent } from './features/employees/employees.component';
import { AttendanceComponent } from './features/attendance/attendance.component';
import { PayrollComponent } from './features/payroll/payroll.component';
import { ShiftsComponent } from './features/shifts/shifts.component';
import { ReportsComponent } from './features/reports/reports.component';
import { SettingsComponent } from './features/settings/settings.component';
import { NotificationsComponent } from './features/notifications/notifications.component';
import { LeavesComponent } from './features/leaves/leaves.component';
import { ProfileComponent } from './features/profile/profile.component';
import { SupportComponent } from './features/support/support.component';
import { AuthGuard } from './core/guards/auth.guard';

import { ZohoFeatureComponent } from './features/zoho-feature/zoho-feature.component';
import { CreateEmployeeComponent } from './features/employees/create-employee/create-employee.component';

const routes: Routes = [
  {
    path: '',
    component: LayoutComponent,
    canActivate: [AuthGuard],
    children: [
      { path: '', component: DashboardComponent },
      { path: 'employees', component: EmployeesComponent },
      { path: 'employees/create', component: CreateEmployeeComponent },
      { path: 'employees/edit/:id', component: CreateEmployeeComponent },
      { path: 'attendance', component: AttendanceComponent },
      { path: 'leaves', component: LeavesComponent },
      { path: 'payroll', component: PayrollComponent },
      { path: 'shifts', component: ShiftsComponent },
      { path: 'timesheets', component: ZohoFeatureComponent },
      { path: 'performance', component: ZohoFeatureComponent },
      { path: 'learning', component: ZohoFeatureComponent },
      { path: 'cases', component: ZohoFeatureComponent },
      { path: 'reports', component: ReportsComponent },
      { path: 'settings', component: SettingsComponent },
      { path: 'notifications', component: NotificationsComponent },
      { path: 'profile', component: ProfileComponent },
      { path: 'support', component: SupportComponent },
    ]
  },
  { path: 'login', component: LoginComponent },
  { path: '**', redirectTo: '' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
