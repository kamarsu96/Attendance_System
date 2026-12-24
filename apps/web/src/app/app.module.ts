import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { HttpClientModule } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';

import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';

import { AngularFireModule } from '@angular/fire/compat';
import { AngularFireAuthModule } from '@angular/fire/compat/auth';
import { AngularFirestoreModule } from '@angular/fire/compat/firestore';
import { AngularFireStorageModule } from '@angular/fire/compat/storage';
import { AngularFireMessagingModule } from '@angular/fire/compat/messaging';
import { environment } from '../environments/environment';

import { LoginComponent } from './features/auth/login.component';
import { LoginBrandComponent } from './features/auth/login-brand.component';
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
import { CreateEmployeeComponent } from './features/employees/create-employee/create-employee.component';
import { ZohoFeatureComponent } from './features/zoho-feature/zoho-feature.component';

@NgModule({
  declarations: [
    AppComponent,
    LoginComponent,
    LoginBrandComponent,
    DashboardComponent,
    LayoutComponent,
    EmployeesComponent,
    CreateEmployeeComponent,
    AttendanceComponent,
    PayrollComponent,
    ShiftsComponent,
    ReportsComponent,
    SettingsComponent,
    NotificationsComponent,
    LeavesComponent,
    ProfileComponent,
    SupportComponent,
    ZohoFeatureComponent
  ],
  imports: [
    BrowserModule,
    AppRoutingModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    AngularFireModule.initializeApp(environment.firebase),
    AngularFireAuthModule,
    AngularFirestoreModule,
    AngularFireStorageModule,
    AngularFireMessagingModule
  ],
  providers: [],
  bootstrap: [AppComponent]
})
export class AppModule { }
