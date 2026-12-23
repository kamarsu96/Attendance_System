import { Component, OnInit } from '@angular/core';

@Component({
  selector: 'app-timesheets',
  templateUrl: './timesheets.component.html'
})
export class TimesheetsComponent implements OnInit {
  timesheets: any[] = [
    { id: 1, date: 'May 1, 2026', hours: 8, project: 'Project Apollo', status: 'Approved' },
    { id: 2, date: 'May 2, 2026', hours: 7.5, project: 'Zoho People Integration', status: 'Pending' }
  ];

  ngOnInit() {}
}
