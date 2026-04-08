import { Component, signal, computed, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WorkoverTabComponent } from './components/workover/workover-tab.component';
import { PddpTabComponent } from './components/pddp/pddp-tab.component';
import { OverviewTabComponent } from './components/overview/overview-tab.component';
import { StatisticsTabComponent } from './components/statistics/statistics-tab.component';
import { JobSuccessTabComponent } from './components/job-success/job-success-tab.component';
import { WellDataService } from './services/well-data.service';

type ActiveTab = 'overview' | 'workover' | 'pddp' | 'statistics' | 'job-success';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, WorkoverTabComponent, PddpTabComponent, OverviewTabComponent, StatisticsTabComponent, JobSuccessTabComponent],
  template: `
<div class="flex flex-col h-screen overflow-hidden transition-colors duration-300"
     [class]="lightMode() ? 'bg-slate-50 text-slate-900' : 'bg-slate-950 text-slate-100'"
     style="font-family:'Inter',sans-serif">

  <!-- ═══════════════════════ HEADER ════════════════════════════════════════ -->
  <header class="border-b px-4 py-2.5 flex items-center justify-between shrink-0 z-30 transition-colors duration-300"
          [class]="lightMode() ? 'bg-white border-slate-200 shadow-sm' : 'bg-slate-900 border-slate-700/60'">

    <!-- Logo -->
    <div class="flex items-center gap-3">
      <div class="w-9 h-9 rounded-lg bg-amber-500 flex items-center justify-center shrink-0"
           style="box-shadow:0 0 14px rgba(245,158,11,.25)">
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#0b1120" stroke-width="2.4"
             stroke-linecap="round" stroke-linejoin="round">
          <path d="M12 2v4M8 6l4-4 4 4M6 20h12M6 20l2-8h8l2 8M10 12h4M11 16h2"/>
          <line x1="12" y1="6" x2="12" y2="12"/>
        </svg>
      </div>
      <div>
        <div class="text-sm font-bold leading-tight" [class]="lightMode() ? 'text-slate-900' : 'text-white'">WorkorIQ</div>
        <div class="text-[10px] leading-tight font-medium text-amber-500">Integrated Well Management</div>
      </div>
    </div>

    <!-- Key Benefits Strip -->
    <div class="hidden md:flex items-center gap-5 rounded-xl px-5 py-1.5 border transition-colors duration-300"
         [class]="lightMode() ? 'bg-slate-100 border-slate-200' : 'bg-slate-800/50 border-slate-700/40'">
      @for (b of ds.keyBenefits; track b.label) {
        <div class="flex flex-col items-center">
          <span class="text-sm font-bold mono leading-tight" [class]="lightMode() ? 'text-amber-600' : 'text-amber-400'">{{ b.value }}</span>
          <span class="text-[9px] uppercase tracking-wide leading-tight" [class]="lightMode() ? 'text-slate-500' : 'text-slate-500'">{{ b.label }}</span>
        </div>
      }
    </div>

    <!-- Right: Night Mode + User -->
    <div class="flex items-center gap-3">
      <!-- Night mode toggle -->
      <button (click)="lightMode.set(!lightMode())"
              class="w-8 h-8 rounded-lg flex items-center justify-center border transition-all duration-200"
              [class]="lightMode()
                ? 'bg-slate-100 border-slate-200 hover:bg-slate-200'
                : 'bg-slate-800 border-slate-700/60 hover:bg-slate-700'"
              [title]="lightMode() ? 'Switch to dark mode' : 'Switch to light mode'">
        @if (!lightMode()) {
          <!-- Moon icon -->
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2"
               stroke-linecap="round" stroke-linejoin="round">
            <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>
          </svg>
        } @else {
          <!-- Sun icon -->
          <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#d97706" stroke-width="2"
               stroke-linecap="round" stroke-linejoin="round">
            <circle cx="12" cy="12" r="5"/>
            <line x1="12" y1="1" x2="12" y2="3"/><line x1="12" y1="21" x2="12" y2="23"/>
            <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"/><line x1="18.36" y1="18.36" x2="19.78" y2="19.78"/>
            <line x1="1" y1="12" x2="3" y2="12"/><line x1="21" y1="12" x2="23" y2="12"/>
            <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"/><line x1="18.36" y1="5.64" x2="19.78" y2="4.22"/>
          </svg>
        }
      </button>

      <!-- User info -->
      <div class="text-right hidden sm:block">
        <div class="text-xs font-semibold" [class]="lightMode() ? 'text-slate-800' : 'text-slate-200'">Halliburton Eng</div>
        <div class="text-[10px] font-medium text-amber-500">Senior Workover Engineer</div>
      </div>
      <div class="w-8 h-8 rounded-full bg-amber-600 flex items-center justify-center text-sm font-bold text-white shrink-0">H</div>
    </div>
  </header>

  <!-- ═══════════════════════ BODY ══════════════════════════════════════════ -->
  <div class="flex flex-1 overflow-hidden">

    <!-- ─── GLOBAL METRICS SIDEBAR ─────────────────────────────────────────── -->
    <aside class="border-r flex flex-col shrink-0 overflow-hidden transition-all duration-300"
           [style.width]="navOpen() ? '192px' : '0px'"
           [class]="lightMode() ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700/60'">

      <div class="px-3 pt-4 pb-3 border-b"
           [class]="lightMode() ? 'border-slate-200' : 'border-slate-700/60'">
        <h2 class="text-[9px] font-semibold uppercase tracking-widest mb-3"
            [class]="lightMode() ? 'text-slate-400' : 'text-slate-400'">Global Metrics</h2>

        <!-- Oil Gain -->
        <div class="mb-3 p-2.5 rounded-xl border"
             [class]="lightMode() ? 'bg-emerald-50 border-emerald-200' : 'bg-slate-800/70 border-slate-700/40'">
          <div class="text-[10px] mb-0.5" [class]="lightMode() ? 'text-slate-500' : 'text-slate-400'">Est. Oil Gain</div>
          <div class="text-2xl font-bold mono" [class]="lightMode() ? 'text-emerald-700' : 'text-emerald-400'">
            {{ ds.totalEstimatedGain() | number:'1.0-0' }}
          </div>
          <div class="text-[10px]" [class]="lightMode() ? 'text-slate-500' : 'text-slate-500'">BOPD · All Regions</div>
          <div class="mt-1.5 h-1 rounded-full" [class]="lightMode() ? 'bg-emerald-200' : 'bg-slate-700'">
            <div class="h-1 rounded-full bg-gradient-to-r from-emerald-600 to-emerald-400" style="width:68%"></div>
          </div>
        </div>

        <!-- Stats grid -->
        <div class="grid grid-cols-2 gap-1.5">
          <div class="rounded-lg p-2 border"
               [class]="lightMode() ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/60 border-slate-700/40'">
            <div class="text-xl font-bold mono" [class]="lightMode() ? 'text-amber-600' : 'text-amber-400'">{{ ds.activeRigs() }}</div>
            <div class="text-[9px] mt-0.5" [class]="lightMode() ? 'text-slate-500' : 'text-slate-400'">Active Rigs</div>
          </div>
          <div class="rounded-lg p-2 border"
               [class]="lightMode() ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/60 border-slate-700/40'">
            <div class="text-xl font-bold mono" [class]="lightMode() ? 'text-blue-600' : 'text-blue-400'">{{ ds.pendingApprovals() }}</div>
            <div class="text-[9px] mt-0.5" [class]="lightMode() ? 'text-slate-500' : 'text-slate-400'">Pending Appr.</div>
          </div>
          <div class="rounded-lg p-2 border"
               [class]="lightMode() ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/60 border-slate-700/40'">
            <div class="text-xl font-bold mono" [class]="lightMode() ? 'text-red-600' : 'text-red-400'">{{ ds.criticalWells() }}</div>
            <div class="text-[9px] mt-0.5" [class]="lightMode() ? 'text-slate-500' : 'text-slate-400'">Critical Wells</div>
          </div>
          <div class="rounded-lg p-2 border"
               [class]="lightMode() ? 'bg-slate-50 border-slate-200' : 'bg-slate-800/60 border-slate-700/40'">
            <div class="text-xl font-bold mono" [class]="lightMode() ? 'text-purple-600' : 'text-purple-400'">{{ ds.scheduledJobs() }}</div>
            <div class="text-[9px] mt-0.5" [class]="lightMode() ? 'text-slate-500' : 'text-slate-400'">Scheduled</div>
          </div>
        </div>
      </div>

      <!-- Status Distribution -->
      <div class="px-3 py-3 flex-1">
        <h2 class="text-[9px] font-semibold uppercase tracking-widest mb-3"
            [class]="lightMode() ? 'text-slate-400' : 'text-slate-400'">Status Distribution</h2>
        <div class="space-y-2">
          @for (s of ds.statusDistribution(); track s.label) {
            <div>
              <div class="flex justify-between text-[9px] mb-0.5">
                <span [class]="lightMode() ? 'text-slate-500' : 'text-slate-400'">{{ s.label }}</span>
                <span class="mono font-medium" [class]="lightMode() ? 'text-slate-700' : 'text-slate-300'">{{ s.count }}</span>
              </div>
              <div class="h-1 rounded-full" [class]="lightMode() ? 'bg-slate-200' : 'bg-slate-700/60'">
                <div class="h-1 rounded-full transition-all duration-500" [ngClass]="s.color" [style.width.%]="s.pct"></div>
              </div>
            </div>
          }
        </div>
      </div>

      <!-- Footer -->
      <div class="px-3 py-3 border-t"
           [class]="lightMode() ? 'border-slate-200' : 'border-slate-700/60'">
        <div class="text-[9px]" [class]="lightMode() ? 'text-slate-500' : 'text-slate-500'">
          <div class="flex items-center gap-1.5 mb-1">
            <div class="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></div>
            <span class="text-emerald-500">System Online</span>
          </div>
          <div>WorkorIQ v1.0.0 · Production</div>
          <div class="mt-0.5" [class]="lightMode() ? 'text-slate-400' : 'text-slate-600'">Last sync: Just now</div>
        </div>
      </div>
    </aside>

    <!-- ─── LEFT NAV PANE (collapsible) ─────────────────────────────────────── -->
    <div class="flex flex-col border-r shrink-0 overflow-hidden transition-all duration-300"
         [style.width]="navOpen() ? '168px' : '48px'"
         [class]="lightMode() ? 'bg-white border-slate-200' : 'bg-slate-900 border-slate-700/60'">

      <!-- Nav pane header with collapse toggle -->
      <div class="flex items-center justify-between px-3 py-2.5 border-b shrink-0"
           [class]="lightMode() ? 'border-slate-200' : 'border-slate-700/40'">
        <span class="text-[10px] font-semibold uppercase tracking-widest transition-opacity duration-200 whitespace-nowrap"
              [class]="(navOpen() ? 'opacity-100' : 'opacity-0 pointer-events-none') + (lightMode() ? ' text-slate-500' : ' text-slate-400')">
          Navigation
        </span>
        <button (click)="navOpen.set(!navOpen())"
                class="w-6 h-6 rounded-md flex items-center justify-center shrink-0 transition-colors"
                [class]="lightMode() ? 'bg-slate-100 border border-slate-200 hover:bg-slate-200' : 'bg-slate-800 border border-slate-700/50 hover:bg-slate-700'"
                [title]="navOpen() ? 'Collapse navigation' : 'Expand navigation'">
          <svg [style.transform]="navOpen() ? 'rotate(0deg)' : 'rotate(180deg)'"
               style="transition:transform 0.25s"
               width="12" height="12" viewBox="0 0 24 24" fill="none"
               [attr.stroke]="lightMode() ? '#64748b' : '#94a3b8'"
               stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round">
            <polyline points="15 18 9 12 15 6"/>
          </svg>
        </button>
      </div>

      <!-- Nav items -->
      <nav class="flex flex-col gap-0.5 px-2 py-2">
        @for (tab of tabs; track tab.id) {
          <button (click)="setTab(tab.id)"
                  class="w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-all duration-150 whitespace-nowrap overflow-hidden"
                  [class]="activeTab() === tab.id
                    ? (lightMode() ? 'text-amber-600 bg-amber-50 border border-amber-200' : 'text-amber-400 bg-amber-500/10 border border-amber-500/20')
                    : (lightMode() ? 'text-slate-500 hover:text-slate-700 hover:bg-slate-100' : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60')">
            <!-- icon -->
            <span class="shrink-0" [innerHTML]="tab.icon"></span>
            <!-- label (hidden when collapsed) -->
            <span class="text-sm font-medium transition-opacity duration-200 whitespace-nowrap"
                  [class]="navOpen() ? 'opacity-100' : 'opacity-0'">
              {{ tab.label }}
            </span>
          </button>
        }
      </nav>

      <!-- Divider -->
      <div class="mx-3 border-t my-1" [class]="lightMode() ? 'border-slate-200' : 'border-slate-700/40'"></div>

      <!-- Region pills (visible when expanded) -->
      <div class="px-2 pb-2 overflow-hidden transition-opacity duration-200"
           [class]="navOpen() ? 'opacity-100' : 'opacity-0 pointer-events-none'">
        <div class="text-[9px] uppercase tracking-widest px-2 mb-1.5"
             [class]="lightMode() ? 'text-slate-400' : 'text-slate-500'">Regions Active</div>
        <div class="flex flex-wrap gap-1 px-1">
          @for (r of regions; track r.code) {
            <span class="text-[9px] px-1.5 py-0.5 rounded-full border font-medium" [class]="r.cls">{{ r.code }}</span>
          }
        </div>
      </div>

      <div class="flex-1"></div>

      <!-- Nav footer -->
      <div class="px-3 py-2 border-t transition-opacity duration-200"
           [class]="(navOpen() ? 'opacity-100' : 'opacity-0') + (lightMode() ? ' border-slate-200' : ' border-slate-700/40')">
        <div class="text-[9px]" [class]="lightMode() ? 'text-slate-400' : 'text-slate-600'">WorkorIQ v1.0.0</div>
      </div>
    </div>

    <!-- ─── MAIN CONTENT ─────────────────────────────────────────────────────── -->
    <main class="flex-1 flex flex-col overflow-hidden">
      @if (activeTab() === 'overview') {
        <app-overview-tab class="block h-full" [light]="lightMode()"/>
      } @else if (activeTab() === 'workover') {
        <app-workover-tab class="block h-full animate-fade-in"/>
      } @else if (activeTab() === 'pddp') {
        <app-pddp-tab class="block h-full animate-fade-in"/>
      } @else if (activeTab() === 'statistics') {
        <app-statistics-tab class="block h-full animate-fade-in"/>
      } @else {
        <app-job-success-tab class="block h-full animate-fade-in"/>
      }
    </main>
  </div>
</div>
  `,
})
export class AppComponent {
  readonly ds = inject(WellDataService);

  readonly activeTab  = signal<ActiveTab>('overview');
  readonly navOpen    = signal(true);
  readonly lightMode  = signal(false);

  setTab(tab: ActiveTab) { this.activeTab.set(tab); }

  readonly tabs = [
    {
      id: 'overview' as ActiveTab,
      label: 'Overview',
      icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
               <rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/>
               <rect x="3" y="14" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/>
             </svg>`,
    },
    {
      id: 'workover' as ActiveTab,
      label: 'Workover Program',
      icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
               <rect x="3" y="3" width="18" height="18" rx="2"/>
               <path d="M9 9h6M9 13h6M9 17h4"/>
             </svg>`,
    },
    {
      id: 'pddp' as ActiveTab,
      label: 'PDDP / 2PP',
      icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
               <path d="M3 3v18h18"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/>
             </svg>`,
    },
    {
      id: 'statistics' as ActiveTab,
      label: 'Statistics',
      icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
               <line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/>
               <line x1="6" y1="20" x2="6" y2="14"/><line x1="3" y1="20" x2="21" y2="20"/>
             </svg>`,
    },
    {
      id: 'job-success' as ActiveTab,
      label: 'Job Success',
      icon: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
               <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/>
               <polyline points="22 4 12 14.01 9 11.01"/>
             </svg>`,
    },
  ];

  readonly regions = [
    { code:'KW',  cls:'bg-blue-500/15 text-blue-400 border-blue-500/25'    },
    { code:'IRQ', cls:'bg-amber-500/15 text-amber-400 border-amber-500/25'  },
    { code:'SA',  cls:'bg-emerald-500/15 text-emerald-400 border-emerald-500/25' },
    { code:'UAE', cls:'bg-purple-500/15 text-purple-400 border-purple-500/25' },
    { code:'QTR', cls:'bg-rose-500/15 text-rose-400 border-rose-500/25'    },
    { code:'OMN', cls:'bg-cyan-500/15 text-cyan-400 border-cyan-500/25'    },
    { code:'ALG', cls:'bg-orange-500/15 text-orange-400 border-orange-500/25' },
    { code:'EGY', cls:'bg-teal-500/15 text-teal-400 border-teal-500/25'    },
  ];
}
