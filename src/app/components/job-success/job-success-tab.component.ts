import {
  Component, signal, computed, inject, effect,
  AfterViewInit, OnDestroy, ViewChild, ElementRef,
  ChangeDetectionStrategy, ChangeDetectorRef, NgZone,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { StatisticsDataService } from '../../services/statistics-data.service';
import { JobRecord } from '../../models/well.model';
import { Chart, registerables } from 'chart.js';
Chart.register(...registerables);

@Component({
  selector: 'app-job-success-tab',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
<div class="flex flex-col h-full overflow-hidden bg-slate-950 text-slate-100">

  <!-- ══ SECTION 1: JOB HISTORY ═════════════════════════════════════════════ -->
  <section class="flex flex-col overflow-hidden" style="height:52%;">

    <!-- Header -->
    <div class="flex items-center justify-between px-4 py-2 border-b border-slate-700/40 shrink-0 bg-slate-900/60">
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
        <span class="text-xs font-bold uppercase tracking-wider text-slate-200">Job History</span>
        <span class="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-emerald-500/15 text-emerald-400 border border-emerald-500/25">
          {{ filteredJobs().length }} Jobs · {{ filteredWellCount() }} Wells
        </span>
      </div>
      <!-- Well filter tabs -->
      <div class="flex items-center gap-1.5 overflow-x-auto max-w-xl">
        <span class="text-[9px] text-slate-600 shrink-0 mr-1">FILTER:</span>
        <button class="px-2.5 py-1 rounded text-[10px] font-semibold border transition-all whitespace-nowrap"
                [class]="activeWell() === 'all' ? 'bg-blue-500/15 border-blue-500/40 text-sky-300' : 'border-slate-700 text-slate-500 hover:border-slate-500 hover:text-slate-300'"
                (click)="setWell('all')">All Wells</button>
        @for (w of wellList(); track w) {
          <button class="px-2.5 py-1 rounded text-[10px] font-semibold border transition-all whitespace-nowrap"
                  [class]="activeWell() === w ? 'bg-blue-500/15 border-blue-500/40 text-sky-300' : 'border-slate-700 text-slate-500 hover:border-slate-500 hover:text-slate-300'"
                  (click)="setWell(w)">{{ w }}</button>
        }
      </div>
      <button class="flex items-center gap-1 px-2.5 py-1 rounded text-[9px] font-semibold text-slate-400 border border-slate-700 bg-slate-900 hover:border-slate-500 hover:text-slate-200 transition-all">
        <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
        Export
      </button>
    </div>

    <!-- Body: timeline + detail -->
    <div class="flex flex-1 min-h-0 overflow-hidden">

      <!-- Timeline -->
      <div class="overflow-y-auto px-4 py-3 shrink-0" style="width:320px; border-right:1px solid rgba(30,41,59,0.6);">
        <div style="position:relative;">
          <div style="position:absolute;left:19px;top:0;bottom:0;width:2px;background:linear-gradient(to bottom,#1e3a5f,transparent);"></div>
          @for (job of filteredJobs(); track job.id; let i = $index) {
            <div style="position:relative;padding-left:44px;padding-bottom:14px;cursor:pointer;"
                 (click)="selectJob(job)">
              <div style="position:absolute;left:12px;top:4px;width:14px;height:14px;border-radius:50%;border:2px solid;display:flex;align-items:center;justify-content:center;background:#020817;z-index:2;"
                   [ngStyle]="{ 'border-color': jobBorderColor(job.status) }">
                <div class="w-2 h-2 rounded-full" [ngStyle]="{ background: jobDotColor(job.status) }"></div>
              </div>
              <div style="position:absolute;left:26px;top:11px;width:18px;height:1px;background:rgba(51,65,85,0.5);"></div>
              <div class="rounded-lg p-2.5 border transition-all"
                   [ngStyle]="jobCardStyle(job)"
                   [class]="selectedJob()?.id === job.id ? 'border-blue-500/50 bg-slate-800/60' : 'border-slate-800 bg-slate-900/40 hover:bg-slate-800/30'">
                <div class="flex items-start justify-between gap-2 mb-1">
                  <div>
                    <span class="font-mono text-[10px] font-bold text-sky-400">{{ job.id }}</span>
                    <span class="text-[8px] text-slate-500 ml-1.5">· {{ job.well }}</span>
                  </div>
                  <span class="text-[8px] px-1.5 py-0.5 rounded-full font-semibold border shrink-0"
                        [ngStyle]="statusBadgeStyle(job.status)">
                    {{ job.status === 'IN_PROGRESS' ? 'ACTIVE' : job.status }}
                  </span>
                </div>
                <div class="text-[10px] font-semibold text-slate-200 mb-1 leading-tight">{{ job.type }}</div>
                <div class="flex items-center gap-1.5 mb-1.5">
                  <span class="text-[8px] px-1.5 py-0.5 rounded font-semibold border"
                        [ngStyle]="regionBadgeStyle(job.region)">{{ job.region }}</span>
                  <span class="text-[8px] text-slate-500">{{ job.operatorType }} · {{ job.reservoir }}</span>
                </div>
                <div class="flex items-center gap-3 text-[8px] text-slate-500 mb-1.5">
                  <span>{{ formatDate(job.startDate) }}</span>
                  <span>→</span>
                  <span>{{ job.endDate ? formatDate(job.endDate) : 'Ongoing' }}</span>
                  @if (job.duration) { <span class="font-semibold text-slate-400">{{ job.duration }}d</span> }
                </div>
                <div class="flex items-center gap-2">
                  <span class="text-[8px] text-slate-500 shrink-0">Oil Δ</span>
                  <div class="flex-1 h-1.5 rounded-full bg-slate-800">
                    <div class="h-1.5 rounded-full" [ngStyle]="{ width: Math.min(100,job.deltaPct) + '%', background: jobDotColor(job.status) }"></div>
                  </div>
                  <span class="font-mono text-[9px] font-bold" [ngStyle]="{ color: jobDotColor(job.status) }">+{{ job.delta }} BOPD</span>
                </div>
              </div>
            </div>
          }
        </div>
      </div>

      <!-- Detail panel -->
      <div class="flex-1 overflow-auto px-5 py-4">
        @if (!selectedJob()) {
          <div class="flex flex-col items-center justify-center h-full gap-2 text-slate-600">
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
            <span class="text-xs">Select a job to view its stage-by-stage timeline</span>
          </div>
        } @else {
          <div>
            <!-- Job header -->
            <div class="flex items-start justify-between gap-3 mb-4">
              <div>
                <div class="flex items-center gap-2 mb-0.5">
                  <span class="font-mono text-sm font-black text-sky-400">{{ selectedJob()!.id }}</span>
                  <span class="text-[9px] px-1.5 py-0.5 rounded font-semibold border"
                        [ngStyle]="regionBadgeStyle(selectedJob()!.region)">
                    {{ selectedJob()!.region }} · {{ selectedJob()!.operatorType }}
                  </span>
                  <span class="text-[8px] px-2 py-0.5 rounded-full font-semibold border"
                        [ngStyle]="statusBadgeStyle(selectedJob()!.status)">
                    {{ selectedJob()!.status.replace('_',' ') }}
                  </span>
                </div>
                <div class="text-sm font-bold text-slate-100">{{ selectedJob()!.type }}</div>
                <div class="text-[10px] text-slate-400">{{ selectedJob()!.reservoir }} · Rig: {{ selectedJob()!.rig }}</div>
              </div>
            </div>

            <!-- 3 stat tiles -->
            <div class="grid grid-cols-3 gap-3 mb-4">
              <div class="rounded-lg p-3 border border-slate-800 bg-slate-900/40">
                <div class="text-[8px] text-slate-500 uppercase mb-1">Duration</div>
                <div class="font-mono text-lg font-black text-slate-200 leading-none">
                  {{ selectedJob()!.duration ?? '—' }}<span class="text-sm font-normal text-slate-500"> d</span>
                </div>
                <div class="text-[8px] text-slate-500 mt-0.5">
                  {{ formatDate(selectedJob()!.startDate) }} → {{ selectedJob()!.endDate ? formatDate(selectedJob()!.endDate!) : 'Ongoing' }}
                </div>
              </div>
              <div class="rounded-lg p-3 border bg-emerald-950/30" style="border-color:rgba(34,197,94,0.2);">
                <div class="text-[8px] text-emerald-600 uppercase mb-1">Oil Gain</div>
                <div class="font-mono text-lg font-black text-emerald-400 leading-none">
                  +{{ selectedJob()!.delta }}<span class="text-sm font-normal text-emerald-600"> BOPD</span>
                </div>
                <div class="text-[8px] text-emerald-600 mt-0.5">+{{ selectedJob()!.deltaPct }}% vs prev job</div>
              </div>
              <div class="rounded-lg p-3 border border-slate-800 bg-slate-900/40">
                <div class="text-[8px] text-slate-500 uppercase mb-1">Stage Progress</div>
                <div class="font-mono text-lg font-black text-slate-200 leading-none">
                  {{ selectedJob()!.stages.length }}<span class="text-sm font-normal text-slate-500">/{{ selectedJob()!.stages.length }}</span>
                </div>
                <div class="h-1.5 rounded-full mt-1.5 bg-slate-800">
                  <div class="h-1.5 rounded-full" [ngStyle]="stageProgressStyle(selectedJob()!)"></div>
                </div>
              </div>
            </div>

            <!-- Stage timeline -->
            <div class="text-[9px] font-semibold uppercase tracking-wider text-slate-500 mb-2">Stage-by-Stage Timeline</div>
            <div class="pl-1">
              @for (stage of selectedJob()!.stages; track stage.date; let si = $index; let slast = $last) {
                <div class="flex items-start gap-2 mb-2">
                  <div class="shrink-0 flex flex-col items-center" style="width:16px;">
                    <div class="w-3 h-3 rounded-full border-2 flex items-center justify-center"
                         style="margin-top:1px;"
                         [ngStyle]="stageNodeStyle(selectedJob()!.status, si, selectedJob()!.stages.length)">
                      <div class="w-1.5 h-1.5 rounded-full" [ngStyle]="stageInnerStyle(selectedJob()!.status, si, selectedJob()!.stages.length)"></div>
                    </div>
                    @if (!slast) {
                      <div class="w-px flex-1 mt-1" style="min-height:8px;" [ngStyle]="stageLineStyle(selectedJob()!.status, si, selectedJob()!.stages.length)"></div>
                    }
                  </div>
                  <div class="flex-1 pb-1">
                    <div class="flex items-baseline gap-2 flex-wrap">
                      <span class="text-[10px] font-semibold"
                            [ngStyle]="stageLabelStyle(selectedJob()!.status, si, selectedJob()!.stages.length)">
                        {{ stage.label }}
                      </span>
                      <span class="text-[8px] text-slate-500 font-mono">{{ formatDate(stage.date) }}</span>
                    </div>
                    <div class="text-[9px] text-slate-400 mt-0.5">{{ stage.note }}</div>
                  </div>
                </div>
              }
            </div>
          </div>
        }
      </div>
    </div>
  </section>

  <!-- ══ SECTION 2: OIL GAIN BAR CHART ═════════════════════════════════════ -->
  <section class="flex flex-col overflow-hidden" style="height:48%; border-top:1px solid rgba(51,65,85,0.5);">

    <!-- Header -->
    <div class="flex items-center justify-between px-4 py-2 border-b border-slate-700/40 shrink-0 bg-slate-900/60">
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-blue-400"></div>
        <span class="text-xs font-bold uppercase tracking-wider text-slate-200">Oil Gain Comparison</span>
        <span class="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-blue-500/15 text-blue-400 border border-blue-500/25">
          Current vs Previous Job · BOPD
        </span>
      </div>
      <div class="flex items-center gap-4 text-[9px] text-slate-500">
        <span class="flex items-center gap-1.5">
          <span class="inline-block w-3 h-3 rounded-sm" style="background:rgba(59,130,246,0.8);"></span>Current
        </span>
        <span class="flex items-center gap-1.5">
          <span class="inline-block w-3 h-3 rounded-sm" style="background:#1e3a5f;border:1px solid #334155;"></span>Previous
        </span>
        <span class="flex items-center gap-1.5">
          <span class="inline-block w-3 h-3 rounded-sm" style="background:rgba(34,197,94,0.3);border:1px solid rgba(34,197,94,0.5);"></span>Gain (Δ)
        </span>
      </div>
    </div>

    <!-- Chart + per-well stats -->
    <div class="flex-1 min-h-0 flex gap-4 px-4 py-3 overflow-hidden">
      <div class="flex-1 relative min-w-0">
        <canvas #oilChart></canvas>
      </div>
      <!-- Per-well mini stats -->
      <div class="shrink-0 overflow-y-auto" style="width:192px;">
        <div class="text-[9px] font-semibold uppercase tracking-wider text-slate-500 mb-2">Per-Well Summary</div>
        @for (entry of perWellStats(); track entry.well) {
          <div class="rounded-lg p-2.5 border border-slate-800 bg-slate-900/30 mb-2">
            <div class="flex items-center justify-between mb-1.5">
              <span class="font-mono text-[10px] font-bold text-sky-400">{{ entry.well }}</span>
              <span class="text-[8px] px-1.5 py-0.5 rounded-full bg-emerald-900/30 text-emerald-400 border border-emerald-800/40">+{{ entry.delta }} BOPD</span>
            </div>
            <div class="flex gap-3 text-[8px] text-slate-500 mb-1">
              <span>Prev: <span class="text-slate-300 font-semibold">{{ entry.prev }}</span></span>
              <span>Curr: <span class="text-emerald-400 font-semibold">{{ entry.curr }}</span></span>
            </div>
            <div class="h-1 rounded-full bg-slate-800">
              <div class="h-1 rounded-full bg-emerald-400" [style.width.%]="entry.deltaPct"></div>
            </div>
          </div>
        }
      </div>
    </div>
  </section>
</div>
  `,
})
export class JobSuccessTabComponent implements AfterViewInit, OnDestroy {
  @ViewChild('oilChart') chartRef!: ElementRef<HTMLCanvasElement>;

  readonly sds  = inject(StatisticsDataService);
  readonly cdr  = inject(ChangeDetectorRef);
  readonly zone = inject(NgZone);
  readonly Math = Math;

  private chart: Chart | null = null;

  readonly activeWell   = signal<string>('all');
  readonly selectedJob  = signal<JobRecord | null>(null);

  readonly wellList = computed(() =>
    [...new Set(this.sds.jobHistory().map(j => j.well))].sort());

  readonly filteredJobs = computed(() => {
    const all = this.sds.jobHistory();
    const w   = this.activeWell();
    const list = w === 'all' ? all : all.filter(j => j.well === w);
    return [...list].sort((a,b) => new Date(b.startDate).getTime() - new Date(a.startDate).getTime());
  });

  readonly filteredWellCount = computed(() =>
    new Set(this.filteredJobs().map(j => j.well)).size);

  readonly perWellStats = computed(() => {
    const byWell: Record<string, JobRecord> = {};
    for (const j of this.sds.jobHistory()) {
      if (!byWell[j.well] || new Date(j.startDate) > new Date(byWell[j.well].startDate)) {
        byWell[j.well] = j;
      }
    }
    return Object.values(byWell)
      .sort((a,b) => b.currOil - a.currOil)
      .map(j => ({
        well: j.well, prev: j.prevOil, curr: j.currOil,
        delta: j.delta, deltaPct: Math.min(100, Math.round(j.deltaPct)),
      }));
  });

  setWell(w: string) {
    this.activeWell.set(w);
    this.selectedJob.set(null);
    this.zone.runOutsideAngular(() => setTimeout(() => this.buildChart(), 0));
  }

  selectJob(job: JobRecord) {
    this.selectedJob.set(job);
    this.cdr.markForCheck();
  }

  ngAfterViewInit() {
    this.zone.runOutsideAngular(() => setTimeout(() => this.buildChart(), 50));
  }

  ngOnDestroy() {
    this.chart?.destroy();
  }

  private buildChart() {
    const canvas = this.chartRef?.nativeElement;
    if (!canvas) return;

    const all = this.sds.jobHistory();
    const w   = this.activeWell();
    const src = w === 'all' ? all : all.filter(j => j.well === w);

    const byWell: Record<string, JobRecord> = {};
    for (const j of src) {
      if (!byWell[j.well] || new Date(j.startDate) > new Date(byWell[j.well].startDate)) {
        byWell[j.well] = j;
      }
    }
    const entries = Object.values(byWell).sort((a,b) => b.currOil - a.currOil);
    const labels    = entries.map(e => e.well);
    const prevData  = entries.map(e => e.prevOil);
    const currData  = entries.map(e => e.currOil);
    const deltaData = entries.map(e => e.delta);

    this.chart?.destroy();
    this.chart = new Chart(canvas, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Previous Job (BOPD)', data: prevData,
            backgroundColor: 'rgba(30,58,95,0.85)', borderColor: '#334155',
            borderWidth: 1, borderRadius: 4,
          },
          {
            label: 'Current Job (BOPD)', data: currData,
            backgroundColor: 'rgba(59,130,246,0.75)', borderColor: '#3b82f6',
            borderWidth: 1, borderRadius: 4,
          },
          {
            label: 'Gain Δ (BOPD)', data: deltaData,
            backgroundColor: 'rgba(34,197,94,0.25)', borderColor: 'rgba(34,197,94,0.6)',
            borderWidth: 1.5, borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        interaction: { mode: 'index', intersect: false },
        plugins: {
          legend: { display: false },
          tooltip: {
            backgroundColor: '#0f172a',
            borderColor: '#334155', borderWidth: 1,
            titleColor: '#94a3b8', titleFont: { size: 10 },
            bodyColor: '#e2e8f0',  bodyFont: { size: 11, family: 'monospace' },
            padding: 10,
            callbacks: {
              label: (ctx) => {
                const names = ['Prev', 'Curr', 'Gain Δ'];
                return ` ${names[ctx.datasetIndex]}: ${ctx.parsed.y} BOPD`;
              },
            },
          },
        },
        scales: {
          x: {
            grid: { color: 'rgba(51,65,85,0.3)' },
            ticks: { color: '#64748b', font: { size: 10, family: 'monospace' }, padding: 4 },
            border: { display: false },
          },
          y: {
            grid: { color: 'rgba(51,65,85,0.3)' },
            ticks: { color: '#64748b', font: { size: 10, family: 'monospace' }, padding: 4 },
            border: { display: false },
            title: { display: true, text: 'BOPD', color: '#475569', font: { size: 9 } },
          },
        },
      },
    });
  }

  /* ── helpers ── */
  formatDate(d: string | null): string {
    if (!d) return '—';
    return new Date(d).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' });
  }

  jobDotColor(status: string): string {
    return status === 'COMPLETED' ? '#22c55e' : status === 'IN_PROGRESS' ? '#3b82f6' : '#f59e0b';
  }
  jobBorderColor(status: string): string {
    return status === 'COMPLETED' ? '#166534' : status === 'IN_PROGRESS' ? '#1d4ed8' : '#92400e';
  }

  statusBadgeStyle(status: string): Record<string, string> {
    const c = this.jobDotColor(status);
    return { background: c + '18', 'border-color': c + '50', color: c };
  }

  jobCardStyle(_job: JobRecord): Record<string, string> { return {}; }

  regionBadgeStyle(region: string): Record<string, string> {
    const map: Record<string, string> = {
      KW:'#38bdf8',UAE:'#34d399',IRQ:'#f87171',SA:'#a78bfa',
      QTR:'#c084fc',OMN:'#fb923c',ALG:'#fbbf24',EGY:'#94a3b8',
    };
    const c = map[region] ?? '#94a3b8';
    return { background: c + '18', 'border-color': c + '40', color: c };
  }

  stageProgressStyle(job: JobRecord): Record<string, string> {
    const pct = job.status === 'COMPLETED' ? 100 : Math.round((job.stages.length / (job.stages.length + 2)) * 100);
    return { width: pct + '%', background: this.jobDotColor(job.status) };
  }

  private isStageComplete(status: string, idx: number, total: number): boolean {
    if (status === 'COMPLETED') return true;
    if (status === 'IN_PROGRESS') return idx < total - 1;
    return false;
  }

  stageNodeStyle(status: string, idx: number, total: number): Record<string, string> {
    const done = this.isStageComplete(status, idx, total);
    const isActive = status === 'IN_PROGRESS' && idx === total - 1;
    const c = done ? '#22c55e' : isActive ? '#3b82f6' : '#475569';
    return { 'border-color': c };
  }

  stageInnerStyle(status: string, idx: number, total: number): Record<string, string> {
    const done = this.isStageComplete(status, idx, total);
    const isActive = status === 'IN_PROGRESS' && idx === total - 1;
    const c = done ? '#22c55e' : isActive ? '#3b82f6' : 'transparent';
    return { background: c };
  }

  stageLineStyle(status: string, idx: number, total: number): Record<string, string> {
    const done = this.isStageComplete(status, idx, total);
    return { background: done ? '#22c55e40' : '#33415540' };
  }

  stageLabelStyle(status: string, idx: number, total: number): Record<string, string> {
    const done = this.isStageComplete(status, idx, total);
    const isActive = status === 'IN_PROGRESS' && idx === total - 1;
    const c = done ? '#22c55e' : isActive ? '#3b82f6' : '#94a3b8';
    return { color: c };
  }
}
