import { Component, OnInit } from '@angular/core';
import { ApiService } from '../../core/services/api.service';

@Component({
  selector: 'app-payroll',
  templateUrl: './payroll.component.html',
  styleUrls: ['./payroll.component.scss']
})
export class PayrollComponent implements OnInit {
  payrollRecords: any[] = [];
  filteredRecords: any[] = [];
  summaryStats: any[] = [];
  disbursement: any = null;
  activity: any[] = [];
  loading = true;
  searchTerm = '';

  currentMonth = new Date().getMonth() + 1;
  currentYear = new Date().getFullYear();

  months = [
    { id: 1, name: 'January' }, { id: 2, name: 'February' }, { id: 3, name: 'March' },
    { id: 4, name: 'April' }, { id: 5, name: 'May' }, { id: 6, name: 'June' },
    { id: 7, name: 'July' }, { id: 8, name: 'August' }, { id: 9, name: 'September' },
    { id: 10, name: 'October' }, { id: 11, name: 'November' }, { id: 12, name: 'December' }
  ];

  years = [2023, 2024, 2025, 2026];

  constructor(private apiService: ApiService) { }

  ngOnInit() {
    this.loadPayrollData();
  }

  loadPayrollData() {
    this.loading = true;
    const params = {
      month: this.currentMonth,
      year: this.currentYear
    };

    this.apiService.get('/payroll', params).subscribe({
      next: (res) => {
        if (res && res.success) {
          this.payrollRecords = res.data.payrollRecords;
          this.summaryStats = res.data.summaryStats;
          this.disbursement = res.data.disbursement;
          this.activity = res.data.activity;
          this.applyFilter();
        }
        this.loading = false;
      },
      error: (err) => {
        console.error('Error fetching payroll', err);
        this.loading = false;
      }
    });
  }

  applyFilter() {
    this.filteredRecords = this.payrollRecords.filter(r => {
      const matchSearch = !this.searchTerm ||
        r.name.toLowerCase().includes(this.searchTerm.toLowerCase()) ||
        r.role.toLowerCase().includes(this.searchTerm.toLowerCase());
      return matchSearch;
    });
  }

  runPayroll() {
    this.loadPayrollData();
  }

  async manageSalary(record: any) {
    const Swal = (await import('sweetalert2')).default;

    this.apiService.get(`/employees/salary/${record.id}`).subscribe({
      next: async (res) => {
        const structure = res.data || { basic_salary: 0, overtime_rate_per_hour: 250, salary_type: 'monthly', currency: 'INR', components: [] };
        let components = (structure.components && structure.components.length > 0) ? structure.components : [
          { name: 'House Rent Allowance (HRA)', type: 'earning', amount: 0 },
          { name: 'Conveyance Allowance', type: 'earning', amount: 0 },
          { name: 'Medical Allowance', type: 'earning', amount: 0 },
          { name: 'Provident Fund (PF)', type: 'deduction', amount: 0 },
          { name: 'Professional Tax', type: 'deduction', amount: 0 }
        ];

        await Swal.fire({
          title: `<div class="text-2xl font-black text-slate-800 tracking-tight">Salary Builder: ${record.name}</div>`,
          width: '850px',
          html: `
            <div class="text-left space-y-6 py-4">
              <div class="grid grid-cols-2 gap-4">
                <div>
                  <label class="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Payment Basis</label>
                  <select id="swal-type" class="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm font-bold outline-none focus:ring-4 focus:ring-primary/10 transition-all">
                    <option value="monthly" ${structure.salary_type === 'monthly' ? 'selected' : ''}>Monthly Salaried</option>
                    <option value="daily" ${structure.salary_type === 'daily' ? 'selected' : ''}>Daily Wages</option>
                  </select>
                </div>
                <div>
                  <label class="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-2 block">Base Salary / Rate</label>
                  <div class="relative">
                    <span class="absolute left-4 top-1/2 -translate-y-1/2 font-bold text-slate-400">₹</span>
                    <input id="swal-basic" type="text" class="w-full bg-slate-50 border border-slate-200 rounded-xl pl-8 pr-4 py-3 text-sm font-black outline-none focus:ring-4 focus:ring-primary/10 transition-all" value="${structure.basic_salary}">
                  </div>
                </div>
              </div>

              <div class="bg-slate-900 rounded-2xl p-6 text-white shadow-xl">
                 <div class="flex justify-between items-start mb-6">
                    <div>
                      <p class="text-[10px] font-black uppercase tracking-widest text-slate-400 mb-1">Calculated Full Month Pay</p>
                      <h3 id="summary-net" class="text-3xl font-black italic">₹0.00</h3>
                    </div>
                    <div class="text-right">
                      <p id="summary-basis" class="text-[10px] font-black uppercase tracking-widest text-slate-400">Monthly Full-Time</p>
                      <p id="summary-count" class="text-[10px] font-bold text-primary/80 uppercase tracking-tighter">0 Components</p>
                    </div>
                 </div>
                 <div class="pt-4 border-t border-white/10 flex justify-between items-center">
                    <div>
                      <p class="text-[9px] font-black uppercase tracking-widest text-primary/60">Actual Payout (Prorated)</p>
                      <p id="summary-prorated" class="text-lg font-black text-emerald-400 mt-0.5">₹0.00</p>
                    </div>
                    <div class="text-right">
                      <p class="text-[9px] font-black uppercase tracking-widest text-slate-500">Attendance Factor</p>
                      <p class="text-[10px] font-bold text-white uppercase">${record.attendance}</p>
                    </div>
                 </div>
              </div>

              <div class="flex justify-between items-center mb-3">
                <label class="text-[10px] font-black uppercase tracking-widest text-slate-400">Allowances & Deductions</label>
                <button type="button" id="add-component" class="text-[10px] font-black text-primary hover:bg-primary/5 px-2 py-1 rounded-lg transition-all flex items-center gap-1">
                  <span class="material-symbols-outlined text-sm">add_circle</span>
                  ADD COMPONENT
                </button>
              </div>
              <div id="components-list" class="space-y-3 max-h-60 overflow-y-auto pr-2"></div>
            </div>
          `,
          showCancelButton: true,
          confirmButtonText: 'Save Salary Structure',
          customClass: {
            actions: 'w-full flex justify-end gap-3 px-8 pb-6',
            confirmButton: 'min-w-[180px] bg-primary text-white px-8 py-3 rounded-xl font-black shadow-lg shadow-primary/30 order-2',
            cancelButton: 'min-w-[100px] bg-slate-100 text-slate-500 px-6 py-3 rounded-xl font-bold order-1'
          },
          buttonsStyling: false,
          didOpen: () => {
            const list = document.getElementById('components-list');
            const renderComponents = (shouldUpdateSummary = true) => {
              if (!list) return;
              list.innerHTML = components.map((c: any, i: number) => `
                    <div class="flex items-center gap-3 bg-slate-50 p-3 rounded-xl border border-slate-100 group">
                        <select onchange="window.updateComp(${i}, 'type', this.value)" class="bg-transparent border-none text-[10px] font-black uppercase tracking-widest ${c.type === 'earning' ? 'text-green-600' : 'text-red-500'} outline-none">
                            <option value="earning" ${c.type === 'earning' ? 'selected' : ''}>Earning</option>
                            <option value="deduction" ${c.type === 'deduction' ? 'selected' : ''}>Deduction</option>
                        </select>
                        <input type="text" value="${c.name}" oninput="window.updateComp(${i}, 'name', this.value)" class="flex-1 bg-white border border-slate-200 rounded-lg px-3 py-1.5 text-xs font-bold outline-none">
                        <div class="relative w-24">
                            <span class="absolute left-2 top-1/2 -translate-y-1/2 text-[10px] font-bold text-slate-400">₹</span>
                            <input type="text" value="${c.amount}" oninput="window.updateComp(${i}, 'amount', this.value)" class="w-full bg-white border border-slate-200 rounded-lg pl-5 pr-2 py-1.5 text-xs font-black outline-none">
                        </div>
                        <button type="button" onclick="window.removeComp(${i})" class="text-slate-300 hover:text-red-500">
                            <span class="material-symbols-outlined text-lg">delete</span>
                        </button>
                    </div>
                `).join('');
              if (shouldUpdateSummary) updateSummary(false);
            };

            const updateSummary = (shouldRender = true) => {
              const basicInput = document.getElementById('swal-basic') as HTMLInputElement;
              const typeSelect = document.getElementById('swal-type') as HTMLSelectElement;
              if (!basicInput || !typeSelect) return;

              const basic = Number(basicInput.value) || 0;
              const type = typeSelect.value;

              if (shouldRender) renderComponents(false);

              const attMatch = record.attendance.match(/(\d+)\s*\/\s*(\d+)/);
              const present = attMatch ? parseInt(attMatch[1]) : 0;
              const totalWorking = attMatch ? parseInt(attMatch[2]) : 22;
              const factor = totalWorking > 0 ? (present / totalWorking) : 0;

              let fullEarnings = basic;
              let actualEarnings = type === 'daily' ? (basic * present) : (basic * factor);

              let compFullE = 0, compFullD = 0;
              components.forEach((c: any) => {
                if (c.type === 'earning') compFullE += Number(c.amount);
                else compFullD += Number(c.amount);
              });

              const fullNet = fullEarnings + compFullE - compFullD;
              const actualNet = actualEarnings + (compFullE * factor) - (compFullD * factor);

              const sNet = document.getElementById('summary-net'); if (sNet) sNet.innerText = fullNet.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
              const sPr = document.getElementById('summary-prorated'); if (sPr) sPr.innerText = actualNet.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
              const sBs = document.getElementById('summary-basis'); if (sBs) sBs.innerText = type === 'monthly' ? 'Monthly' : 'Daily';
              const sCt = document.getElementById('summary-count'); if (sCt) sCt.innerText = `${components.length} Components`;
            };

            (window as any).updateComp = (i: number, k: string, v: any) => { components[i][k] = v; updateSummary(); };
            (window as any).removeComp = (i: number) => { components.splice(i, 1); renderComponents(); };
            document.getElementById('add-component')?.addEventListener('click', () => { components.push({ name: '', type: 'earning', amount: 0 }); renderComponents(); });
            document.getElementById('swal-basic')?.addEventListener('input', () => updateSummary());
            document.getElementById('swal-type')?.addEventListener('change', () => updateSummary());
            renderComponents();
          },
          preConfirm: () => {
            return {
              employee_id: record.id,
              basic_salary: (document.getElementById('swal-basic') as HTMLInputElement).value,
              salary_type: (document.getElementById('swal-type') as HTMLSelectElement).value,
              components: components.filter((c: any) => c.name.trim() !== '')
            }
          }
        }).then((result) => {
          if (result.isConfirmed) {
            this.apiService.post('/payroll/salary-structure', result.value).subscribe({
              next: () => {
                Swal.fire({ icon: 'success', title: 'Saved!', timer: 1500, showConfirmButton: false });
                this.loadPayrollData();
              }
            });
          }
        });
      }
    });
  }

  async viewHistory(record: any) {
    const Swal = (await import('sweetalert2')).default;
    const { value: formValues } = await Swal.fire({
      title: 'Payslip History',
      html: `
        <div class="p-4 space-y-4">
          <select id="hist-month" class="w-full p-2 border rounded">
            ${this.months.map(m => `<option value="${m.id}" ${m.id === this.currentMonth ? 'selected' : ''}>${m.name}</option>`).join('')}
          </select>
          <select id="hist-year" class="w-full p-2 border rounded">
            ${this.years.map(y => `<option value="${y}" ${y === this.currentYear ? 'selected' : ''}>${y}</option>`).join('')}
          </select>
        </div>
      `,
      showCancelButton: true,
      confirmButtonText: 'Generate',
      preConfirm: () => {
        return {
          month: (document.getElementById('hist-month') as HTMLSelectElement).value,
          year: (document.getElementById('hist-year') as HTMLSelectElement).value
        }
      }
    });

    if (formValues) {
      const oldM = this.currentMonth, oldY = this.currentYear;
      this.currentMonth = parseInt(formValues.month);
      this.currentYear = parseInt(formValues.year);
      await this.generatePayslip(record);
      this.currentMonth = oldM; this.currentYear = oldY;
    }
  }

  async generatePayslip(record: any) {
    const Swal = (await import('sweetalert2')).default;
    Swal.fire({ title: 'Loading...', didOpen: () => Swal.showLoading() });

    return new Promise<void>((resolve) => {
      this.apiService.get(`/payroll/payslip/${record.id}?month=${this.currentMonth}&year=${this.currentYear}`).subscribe({
        next: async (res) => {
          const ps = res.data;
          const fmt = (v: number) => v.toLocaleString('en-IN', { style: 'currency', currency: 'INR' });
          await Swal.fire({
            title: `<div class="text-xl font-black text-slate-800">Payslip Preview: ${ps.period}</div>`,
            width: '950px',
            html: `
              <div id="payslip-render" class="text-left bg-white border border-slate-100 p-12 rounded shadow-sm mt-4 font-sans leading-tight" style="width: 100%; color: #334155; font-size: 11px;">
                <!-- Header -->
                <div class="flex justify-between items-start mb-10 pb-6 border-b border-slate-200">
                  <div class="flex items-center gap-4">
                    ${ps.company.logo ? `<img src="${ps.company.logo}" class="size-14 object-contain rounded">` : `<div class="size-14 bg-slate-900 flex items-center justify-center text-white font-black text-xl rounded">Finsol</div>`}
                    <div>
                      <h1 class="text-xl font-bold text-slate-900">${ps.company.name}</h1>
                      <p class="text-[9px] text-slate-400 w-64 leading-normal">${ps.company.address}</p>
                    </div>
                  </div>
                  <div class="text-right">
                    <p class="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Payslip For the Month</p>
                    <p class="text-sm font-black text-slate-900">${ps.period}</p>
                  </div>
                </div>

                <!-- Employee Summary & Net Pay Highlight -->
                <div class="grid grid-cols-12 gap-8 mb-8">
                  <div class="col-span-7">
                    <p class="text-[9px] font-black text-slate-900 uppercase border-b border-slate-100 pb-2 mb-3 tracking-widest">Employee Summary</p>
                    <div class="grid grid-cols-2 gap-y-2">
                      <p class="text-slate-500 font-medium">Employee Name</p><p class="text-slate-900 font-bold">: ${ps.employee.name}</p>
                      <p class="text-slate-500 font-medium">Designation</p><p class="text-slate-900 font-bold">: ${ps.employee.designation}</p>
                      <p class="text-slate-500 font-medium">Employee ID</p><p class="text-slate-900 font-bold">: ${ps.employee.code}</p>
                      <p class="text-slate-500 font-medium">Date of Joining</p><p class="text-slate-900 font-bold">: ${ps.employee.doj}</p>
                      <p class="text-slate-500 font-medium">Pay Period</p><p class="text-slate-900 font-bold">: ${ps.period}</p>
                    </div>
                  </div>
                  <div class="col-span-5">
                    <div class="bg-emerald-50/50 border border-emerald-100 rounded-xl p-5 mb-4">
                      <p class="text-[20px] font-black text-emerald-700 leading-none">${fmt(ps.summary.netPay)}</p>
                      <p class="text-[10px] font-bold text-emerald-600/70 uppercase tracking-widest mt-1">Total Net Pay</p>
                    </div>
                    <div class="grid grid-cols-2 text-[10px] px-2">
                       <p class="text-slate-400 font-bold">Paid Days</p><p class="text-slate-900 font-black text-right">: ${ps.attendance.present}</p>
                       <p class="text-slate-400 font-bold">LOP Days</p><p class="text-slate-900 font-black text-right">: ${ps.attendance.absent}</p>
                    </div>
                  </div>
                </div>

                <!-- Account Info -->
                <div class="grid grid-cols-3 gap-4 py-3 border-y border-dashed border-slate-200 mb-8 text-[10px]">
                  <p><span class="text-slate-400 font-bold">PF A/C Number :</span> <span class="text-slate-900 font-bold">${ps.employee.pan || 'N/A'}</span></p>
                  <p><span class="text-slate-400 font-bold">UAN :</span> <span class="text-slate-900 font-bold">${ps.employee.uan || 'N/A'}</span></p>
                  <p><span class="text-slate-400 font-bold">Bank Account No :</span> <span class="text-slate-900 font-bold">${ps.employee.account}</span></p>
                </div>

                <!-- Earnings & Deductions Table -->
                <table class="w-full mb-8 border-collapse">
                  <thead>
                    <tr class="text-[9px] font-black text-slate-400 uppercase tracking-widest border-b border-slate-100">
                      <th class="py-2 text-left">Earnings</th>
                      <th class="py-2 text-right">Amount</th>
                      <th class="py-2 text-right pr-4">YTD</th>
                      <th class="py-2 text-left border-l border-slate-100 pl-4">Deductions</th>
                      <th class="py-2 text-right">Amount</th>
                      <th class="py-2 text-right">YTD</th>
                    </tr>
                  </thead>
                  <tbody class="text-[10px]">
                    ${ps.earnings.map((e: any, i: number) => {
              const d = ps.deductions[i] || null;
              return `
                        <tr class="border-b border-dashed border-slate-100">
                          <td class="py-2.5 font-bold text-slate-700">${e.label}</td>
                          <td class="py-2.5 text-right font-black text-slate-900">${fmt(e.amount)}</td>
                          <td class="py-2.5 text-right font-medium text-slate-400 pr-4">${fmt(e.amount)}</td>
                          <td class="py-2.5 pl-4 border-l border-slate-100 font-bold text-slate-700">${d ? d.label : ''}</td>
                          <td class="py-2.5 text-right font-black text-slate-900">${d ? fmt(d.amount) : ''}</td>
                          <td class="py-2.5 text-right font-medium text-slate-400">${d ? fmt(d.amount) : ''}</td>
                        </tr>
                      `;
            }).join('')}
                    <tr class="bg-slate-50/50 font-black">
                      <td class="py-3 text-slate-900">Gross Earnings</td>
                      <td class="py-3 text-right text-slate-900">${fmt(ps.summary.totalEarnings)}</td>
                      <td class="py-3 text-right text-slate-400 pr-4">${fmt(ps.summary.totalEarnings)}</td>
                      <td class="py-3 pl-4 border-l border-slate-100 text-slate-900">Total Deductions</td>
                      <td class="py-3 text-right text-slate-900">${fmt(ps.summary.totalDeductions)}</td>
                      <td class="py-3 text-right text-slate-400">${fmt(ps.summary.totalDeductions)}</td>
                    </tr>
                  </tbody>
                </table>

                <!-- Final Net Payable -->
                <div class="border border-slate-200 rounded-lg p-4 flex justify-between items-center mb-6">
                  <div>
                    <p class="text-[10px] font-black text-slate-900 uppercase">Total Net Payable</p>
                    <p class="text-[8px] text-slate-400 font-bold mt-0.5">Gross Earnings - Total Deductions</p>
                  </div>
                  <p class="text-xl font-black text-slate-900">${fmt(ps.summary.netPay)}</p>
                </div>

                <!-- Word Summary -->
                <p class="text-[9px] text-right font-bold text-slate-400 italic mb-10">Amount In Words : <span class="text-slate-800 font-black">Indian Rupee ${this.numberToWords(Math.round(ps.summary.netPay))} Only</span></p>

                <!-- Footer -->
                <div class="text-center pt-8 border-t border-slate-100">
                  <p class="text-[8px] font-bold text-slate-300 italic tracking-widest uppercase">- This is a system generated document. -</p>
                </div>
              </div>
            `,
            showCancelButton: true,
            confirmButtonText: '<span class="flex items-center gap-2"><span class="material-symbols-outlined text-sm">print</span> Print</span>',
            showDenyButton: true,
            denyButtonText: '<span class="flex items-center gap-2"><span class="material-symbols-outlined text-sm">download</span> Download PDF</span>',
            cancelButtonText: 'Close',
            customClass: {
              confirmButton: 'bg-slate-900 text-white px-8 py-3 rounded-xl font-black shadow-lg hover:bg-black transition-all mr-2',
              denyButton: 'bg-primary text-white px-8 py-3 rounded-xl font-black shadow-lg hover:bg-primary/90 transition-all mr-2',
              cancelButton: 'bg-slate-100 text-slate-500 px-8 py-3 rounded-xl font-bold'
            },
            buttonsStyling: false,
            preConfirm: () => {
              const content = document.getElementById('payslip-render')?.innerHTML;
              const win = window.open('', '', 'height=900,width=900');
              win?.document.write(`<html><head><title>Payslip</title><script src="https://cdn.tailwindcss.com"></script></head><body class="p-12 font-sans">${content}<script>setTimeout(() => { window.print(); window.close(); }, 500);</script></body></html>`);
              win?.document.close();
              return false;
            },
            preDeny: () => {
              this.apiService.downloadFile(`/payroll/download-pdf/${record.id}`, { month: this.currentMonth, year: this.currentYear }).subscribe({
                next: (blob) => {
                  const url = window.URL.createObjectURL(blob);
                  const a = document.createElement('a'); a.href = url;
                  a.download = `Payslip_${record.name}_${ps.period.replace(' ', '_')}.pdf`;
                  a.click(); window.URL.revokeObjectURL(url);
                }
              });
              return false;
            }
          });
          resolve();
        },
        error: () => { Swal.fire('Error', 'Failed to load', 'error'); resolve(); }
      });
    });
  }

  numberToWords(num: number): string {
    const a = ['', 'one ', 'two ', 'three ', 'four ', 'five ', 'six ', 'seven ', 'eight ', 'nine ', 'ten ', 'eleven ', 'twelve ', 'thirteen ', 'fourteen ', 'fifteen ', 'sixteen ', 'seventeen ', 'eighteen ', 'nineteen '];
    const b = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
    let nStr = num.toString();
    if (nStr.length > 9) return 'overflow';
    let n: any = ('000000000' + nStr).substr(-9).match(/^(\d{2})(\d{2})(\d{2})(\d{1})(\d{2})$/);
    if (!n) return '';
    let str = '';
    str += (n[1] != 0) ? (a[Number(n[1])] || b[n[1][0]] + ' ' + a[n[1][1]]) + 'crore ' : '';
    str += (n[2] != 0) ? (a[Number(n[2])] || b[n[2][0]] + ' ' + a[n[2][1]]) + 'lakh ' : '';
    str += (n[3] != 0) ? (a[Number(n[3])] || b[n[3][0]] + ' ' + a[n[3][1]]) + 'thousand ' : '';
    str += (n[4] != 0) ? (a[Number(n[4])] || b[n[4][0]] + ' ' + a[n[4][1]]) + 'hundred ' : '';
    str += (n[5] != 0) ? ((str != '') ? 'and ' : '') + (a[Number(n[5])] || b[n[5][0]] + ' ' + a[n[5][1]]) + 'rupees ' : '';
    return str;
  }
}
