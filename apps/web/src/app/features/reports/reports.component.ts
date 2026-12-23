import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-reports',
  templateUrl: './reports.component.html',
  styleUrls: ['./reports.component.scss']
})
export class ReportsComponent implements OnInit {
  kpis: any[] = [];
  categories: any[] = [];
  recentExports: any[] = [];
  loading = true;

  constructor(private apiService: ApiService) {}

  ngOnInit() {
    this.loadReports();
  }

  loadReports() {
    this.loading = true;
    this.apiService.get('/reports').subscribe({
      next: (res) => {
        if (res && res.success) {
          this.kpis = res.data.kpis;
          this.categories = res.data.categories;
          this.recentExports = res.data.recentExports;
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching reports', err);
        this.loading = false;
      }
    });
  }
}
