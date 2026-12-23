import { Component } from '@angular/core';

@Component({
  selector: 'app-support',
  templateUrl: './support.component.html',
  styleUrls: []
})
export class SupportComponent {
  faqItems = [
    { 
      q: 'How do I check in and check out for attendance?', 
      a: 'Navigate to the Attendance menu. Click "Check In" to record your check-in timestamp and "Check Out" to record your check-out. Your location is fetched to ensure compliance with organization boundaries.' 
    },
    { 
      q: 'How do I submit a leave request?', 
      a: 'Go to the Leaves menu, select the date range and the leave type (Sick Leave, Annual Leave, etc.), write a comment or reason, and submit it for approval.' 
    },
    { 
      q: 'Where can I see my monthly payslip?', 
      a: 'Navigate to the Payroll section, then click "Payslips" to view or download generated payslips for each month.' 
    }
  ];
}
