import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WellDataService } from '../../services/well-data.service';
import { DrillProject, DrillStatus } from '../../models/well.model';

@Component({
  selector: 'app-pddp-tab',
  standalone: true,
  imports: [CommonModule],
  template: `
<div class="flex flex-col h-full overflow-y-auto bg-slate-950 p-5">
  <div class="max-w-6xl mx-auto w-full space-y-5">

    <!-- ═══ HEADER ROW ═══════════════════════════════════════════════════ -->
    <div class="flex items-start justify-between gap-4">
      <div>
        <h2 class="text-base font-bold text-slate-100">PDDP / 2PP Projects</h2>
        <p class="text-xs text-slate-500 mt-0.5">Project Drilling &amp; Development Program · Power to Produce Initiative</p>
      </div>
      <!-- Category Toggle -->
      <div class="flex gap-1 bg-slate-800 p-1 rounded-lg border border-slate-700/40">
        @for (cat of categories; track cat) {
          <button
            class="px-3 py-1.5 text-xs font-semibold rounded transition-colors"
            [ngClass]="activeCategory() === cat
              ? 'bg-amber-500 text-slate-900'
              : 'text-slate-400 hover:text-slate-300'"
            (click)="activeCategory.set(cat)">
            {{ cat }}
          </button>
        }
      </div>
    </div>

    <!-- ═══ KPI CARDS ════════════════════════════════════════════════════ -->
    <div class="grid grid-cols-2 lg:grid-cols-4 gap-3">
      @for (kpi of kpiCards(); track kpi.label) {
        <div class="bg-slate-900 rounded-xl border border-slate-700/40 p-4 relative overflow-hidden">
          <!-- Bg accent -->
          <div class="absolute top-0 right-0 w-16 h-16 rounded-full blur-2xl opacity-20"
               [ngClass]="kpi.glowColor" style="transform:translate(30%,-30%)"></div>
          <div class="text-[10px] text-slate-500 uppercase tracking-wide mb-1 flex items-center gap-1.5">
            <div class="w-1.5 h-1.5 rounded-full" [ngClass]="kpi.dotColor"></div>
            {{ kpi.label }}
          </div>
          <div class="text-xl font-bold font-mono" [ngClass]="kpi.valueColor">{{ kpi.value }}</div>
          <div class="text-[10px] text-slate-500 mt-0.5">{{ kpi.sub }}</div>
          @if (kpi.progress !== undefined) {
            <div class="mt-2 h-1 bg-slate-700 rounded-full">
              <div class="h-1 rounded-full transition-all duration-700" [ngClass]="kpi.barColor" [style.width.%]="kpi.progress"></div>
            </div>
            <div class="text-[9px] text-slate-600 mt-0.5 text-right">{{ kpi.progress | number:'1.0-0' }}%</div>
          }
        </div>
      }
    </div>

    <!-- ═══ PROJECT TABLE ════════════════════════════════════════════════ -->
    <div class="bg-slate-900 rounded-xl border border-slate-700/40 overflow-hidden">
      <div class="px-5 py-3 border-b border-slate-700/40 flex items-center justify-between">
        <h3 class="text-xs font-semibold text-slate-300 flex items-center gap-2">
          <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"><rect x="3" y="3" width="18" height="18" rx="2"/><line x1="3" y1="9" x2="21" y2="9"/><line x1="3" y1="15" x2="21" y2="15"/><line x1="9" y1="9" x2="9" y2="21"/></svg>
          {{ activeCategory() === 'ALL' ? 'All Projects' : activeCategory() + ' Projects' }}
        </h3>
        <span class="text-[10px] text-slate-500 font-mono bg-slate-800 px-2 py-0.5 rounded-full">{{ filteredProjects().length }} projects</span>
      </div>

      <!-- Table Header -->
      <div class="grid text-[9px] font-semibold text-slate-500 uppercase tracking-wider px-5 py-2 bg-slate-800/40"
           style="grid-template-columns:7rem 1fr 6rem 6rem 8rem 8rem 8rem 8rem">
        <div>Project ID</div>
        <div>Well · Field</div>
        <div>Category</div>
        <div>Type</div>
        <div>Status</div>
        <div class="text-right">Prod. Target</div>
        <div class="text-right">Budget/Spent</div>
        <div class="text-right">Completion</div>
      </div>

      <!-- Table Rows -->
      <div class="divide-y divide-slate-800/60">
        @for (proj of filteredProjects(); track proj.id) {
          <div
            class="grid items-center px-5 py-3 text-xs hover:bg-slate-800/30 transition-colors cursor-pointer"
            style="grid-template-columns:7rem 1fr 6rem 6rem 8rem 8rem 8rem 8rem"
            (click)="toggleExpanded(proj.id)">

            <!-- Project ID -->
            <div>
              <div class="font-mono font-bold text-amber-400 text-[10px] leading-tight">{{ proj.id }}</div>
              <div class="text-[9px] text-slate-600">{{ proj.startDate }} → {{ proj.endDate }}</div>
            </div>

            <!-- Well + Field -->
            <div>
              <div class="font-mono font-semibold text-slate-200">{{ proj.wellId }}</div>
              <div class="text-[10px] text-slate-500">{{ proj.field }} · {{ proj.depthFt | number:'1.0-0' }} ft TD</div>
            </div>

            <!-- Category -->
            <div>
              <span class="text-[9px] font-bold px-1.5 py-0.5 rounded"
                    [ngClass]="proj.category === 'PDDP' ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30' : 'bg-purple-500/20 text-purple-400 border border-purple-500/30'">
                {{ proj.category }}
              </span>
            </div>

            <!-- Type -->
            <div class="text-[10px] text-slate-400">{{ typeLabel(proj.projectType) }}</div>

            <!-- Status -->
            <div>
              <span class="text-[9px] font-bold px-2 py-0.5 rounded-full flex items-center gap-1 w-fit"
                    [ngClass]="statusClass(proj.status)">
                @if (proj.status === 'IN_PROGRESS') {
                  <span class="w-1.5 h-1.5 rounded-full bg-current animate-pulse inline-block"></span>
                }
                {{ statusLabel(proj.status) }}
              </span>
            </div>

            <!-- Production Target vs Actual -->
            <div class="text-right">
              <div class="font-mono text-slate-200">{{ proj.productionTargetBOPD | number:'1.0-0' }}</div>
              <div class="font-mono text-[10px]" [ngClass]="proj.actualProductionBOPD >= proj.productionTargetBOPD ? 'text-emerald-400' : 'text-amber-400'">
                {{ proj.actualProductionBOPD > 0 ? (proj.actualProductionBOPD | number:'1.0-0') : '–' }} BOPD
              </div>
            </div>

            <!-- Budget -->
            <div class="text-right">
              <div class="font-mono text-slate-300">\${{ proj.budgetMUSD | number:'1.1-1' }}M</div>
              <div class="font-mono text-[10px] text-amber-400">\${{ proj.spentMUSD | number:'1.1-1' }}M spent</div>
            </div>

            <!-- Completion -->
            <div class="text-right">
              <div class="font-mono font-bold" [ngClass]="completionColor(proj)">{{ completionPct(proj) | number:'1.0-0' }}%</div>
              <div class="mt-1 h-1 bg-slate-700 rounded-full">
                <div class="h-1 rounded-full transition-all duration-700" [ngClass]="completionBarColor(proj)" [style.width.%]="completionPct(proj)"></div>
              </div>
            </div>
          </div>

          <!-- Expanded Row Detail -->
          @if (expandedId() === proj.id) {
            <div class="px-5 py-4 bg-slate-800/30 border-t border-slate-700/40 animate-fade-in">
              <div class="grid grid-cols-3 md:grid-cols-6 gap-4 text-xs">
                <div>
                  <div class="text-slate-500 mb-0.5">Contractor</div>
                  <div class="text-slate-200 font-semibold">{{ proj.contractor }}</div>
                </div>
                <div>
                  <div class="text-slate-500 mb-0.5">TD Depth</div>
                  <div class="text-slate-200 font-mono">{{ proj.depthFt | number:'1.0-0' }} ft</div>
                </div>
                <div>
                  <div class="text-slate-500 mb-0.5">Prod. Efficiency</div>
                  <div class="font-mono font-bold" [ngClass]="proj.actualProductionBOPD > 0 ? 'text-emerald-400' : 'text-slate-500'">
                    {{ proj.actualProductionBOPD > 0 ? ((proj.actualProductionBOPD / proj.productionTargetBOPD * 100) | number:'1.0-0') + '%' : 'Pre-prod' }}
                  </div>
                </div>
                <div>
                  <div class="text-slate-500 mb-0.5">Budget Remaining</div>
                  <div class="text-amber-400 font-mono">\${{ (proj.budgetMUSD - proj.spentMUSD) | number:'1.1-1' }}M</div>
                </div>
                <div>
                  <div class="text-slate-500 mb-0.5">Start Date</div>
                  <div class="text-slate-200 font-mono">{{ proj.startDate }}</div>
                </div>
                <div>
                  <div class="text-slate-500 mb-0.5">End Date</div>
                  <div class="text-slate-200 font-mono">{{ proj.endDate }}</div>
                </div>
              </div>
            </div>
          }
        }
      </div>
    </div>

    <!-- ═══ PRODUCTION vs TARGET CHART ═══════════════════════════════════ -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">

      <!-- Production Comparison -->
      <div class="bg-slate-900 rounded-xl border border-slate-700/40 overflow-hidden">
        <div class="px-5 py-3 border-b border-slate-700/40">
          <h3 class="text-xs font-semibold text-slate-300">Production: Target vs Actual (BOPD)</h3>
        </div>
        <div class="p-4 space-y-3">
          @for (proj of filteredProjects().slice(0, 6); track proj.id) {
            <div>
              <div class="flex justify-between text-[10px] mb-1">
                <span class="text-slate-400 font-mono">{{ proj.wellId }}</span>
                <span class="text-slate-500">{{ proj.actualProductionBOPD > 0 ? (proj.actualProductionBOPD | number:'1.0-0') + ' / ' + (proj.productionTargetBOPD | number:'1.0-0') + ' BOPD' : 'Pre-Production' }}</span>
              </div>
              <!-- Target bar -->
              <div class="h-2 bg-slate-800 rounded-full relative overflow-hidden">
                <div class="h-2 rounded-full bg-slate-600/60 absolute inset-0" style="width:100%"></div>
                @if (proj.actualProductionBOPD > 0) {
                  <div class="h-2 rounded-full absolute inset-0 transition-all duration-700"
                       [ngClass]="proj.actualProductionBOPD >= proj.productionTargetBOPD ? 'bg-emerald-500' : 'bg-amber-500'"
                       [style.width.%]="(proj.actualProductionBOPD / proj.productionTargetBOPD) * 100 | number:'1.0-0'"></div>
                }
              </div>
            </div>
          }
        </div>
      </div>

      <!-- Budget Burn Chart -->
      <div class="bg-slate-900 rounded-xl border border-slate-700/40 overflow-hidden">
        <div class="px-5 py-3 border-b border-slate-700/40">
          <h3 class="text-xs font-semibold text-slate-300">Budget Utilization ($M)</h3>
        </div>
        <div class="p-4 space-y-3">
          @for (proj of filteredProjects().slice(0, 6); track proj.id) {
            <div>
              <div class="flex justify-between text-[10px] mb-1">
                <span class="text-slate-400 font-mono">{{ proj.id }}</span>
                <span class="text-slate-500">\${{ proj.spentMUSD | number:'1.1-1' }}M / \${{ proj.budgetMUSD | number:'1.1-1' }}M</span>
              </div>
              <div class="h-2 bg-slate-800 rounded-full overflow-hidden">
                <div class="h-2 rounded-full transition-all duration-700"
                     [ngClass]="(proj.spentMUSD / proj.budgetMUSD) > 0.9 ? 'bg-red-500' : (proj.spentMUSD / proj.budgetMUSD) > 0.7 ? 'bg-amber-500' : 'bg-emerald-500'"
                     [style.width.%]="(proj.spentMUSD / proj.budgetMUSD) * 100">
                </div>
              </div>
            </div>
          }
        </div>
      </div>
    </div>

  </div>
</div>
  `,
})
export class PddpTabComponent {
  readonly ds = inject(WellDataService);
  readonly activeCategory = signal<'ALL' | 'PDDP' | '2PP'>('ALL');
  readonly expandedId = signal<string | null>(null);

  readonly categories: Array<'ALL' | 'PDDP' | '2PP'> = ['ALL', 'PDDP', '2PP'];

  readonly filteredProjects = computed(() => {
    const cat = this.activeCategory();
    const projs = this.ds.drillProjects();
    if (cat === 'ALL') return projs;
    return projs.filter(p => p.category === cat);
  });

  readonly kpiCards = computed(() => {
    const projs = this.filteredProjects();
    const totalTarget  = projs.reduce((s, p) => s + p.productionTargetBOPD, 0);
    const totalActual  = projs.reduce((s, p) => s + p.actualProductionBOPD, 0);
    const totalBudget  = projs.reduce((s, p) => s + p.budgetMUSD, 0);
    const totalSpent   = projs.reduce((s, p) => s + p.spentMUSD, 0);
    const completed    = projs.filter(p => p.status === 'COMPLETED').length;
    const inProgress   = projs.filter(p => p.status === 'IN_PROGRESS').length;
    const prodPct = totalTarget > 0 ? (totalActual / totalTarget) * 100 : 0;
    const budgetPct = totalBudget > 0 ? (totalSpent / totalBudget) * 100 : 0;

    return [
      {
        label: 'Production Target', value: `${totalTarget.toLocaleString()} BOPD`,
        sub: 'Combined programme target', valueColor: 'text-slate-100',
        dotColor: 'bg-blue-500', glowColor: 'bg-blue-500', barColor: 'bg-blue-500',
        progress: undefined,
      },
      {
        label: 'Actual Production', value: `${totalActual.toLocaleString()} BOPD`,
        sub: `${prodPct.toFixed(0)}% of target achieved`, valueColor: prodPct >= 80 ? 'text-emerald-400' : 'text-amber-400',
        dotColor: prodPct >= 80 ? 'bg-emerald-500' : 'bg-amber-500',
        glowColor: prodPct >= 80 ? 'bg-emerald-500' : 'bg-amber-500',
        barColor: prodPct >= 80 ? 'bg-emerald-500' : 'bg-amber-500',
        progress: prodPct,
      },
      {
        label: 'Total Budget', value: `$${totalBudget.toFixed(1)}M`,
        sub: `$${totalSpent.toFixed(1)}M spent (${budgetPct.toFixed(0)}%)`, valueColor: 'text-amber-400',
        dotColor: 'bg-amber-500', glowColor: 'bg-amber-500',
        barColor: budgetPct > 90 ? 'bg-red-500' : budgetPct > 70 ? 'bg-amber-500' : 'bg-emerald-500',
        progress: budgetPct,
      },
      {
        label: 'Project Status', value: `${completed} / ${projs.length}`,
        sub: `${inProgress} in progress · ${projs.length - completed - inProgress} planning`,
        valueColor: 'text-purple-400', dotColor: 'bg-purple-500', glowColor: 'bg-purple-500',
        barColor: 'bg-purple-500',
        progress: projs.length > 0 ? (completed / projs.length) * 100 : 0,
      },
    ];
  });

  toggleExpanded(id: string) {
    this.expandedId.update(v => v === id ? null : id);
  }

  completionPct(proj: DrillProject): number {
    if (proj.status === 'COMPLETED') return 100;
    if (proj.status === 'PLANNING') return (proj.spentMUSD / proj.budgetMUSD) * 15;
    return proj.productionTargetBOPD > 0 && proj.actualProductionBOPD > 0
      ? Math.min(99, (proj.actualProductionBOPD / proj.productionTargetBOPD) * 100)
      : (proj.spentMUSD / proj.budgetMUSD) * 80;
  }

  completionColor(proj: DrillProject): string {
    const pct = this.completionPct(proj);
    if (pct >= 95) return 'text-emerald-400';
    if (pct >= 60) return 'text-amber-400';
    return 'text-red-400';
  }

  completionBarColor(proj: DrillProject): string {
    const pct = this.completionPct(proj);
    if (pct >= 95) return 'bg-emerald-500';
    if (pct >= 60) return 'bg-amber-500';
    return 'bg-red-500';
  }

  statusClass(s: DrillStatus): string {
    const map: Record<DrillStatus, string> = {
      PLANNING:    'bg-blue-500/20 text-blue-400 border border-blue-500/30',
      IN_PROGRESS: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
      COMPLETED:   'bg-emerald-500/20 text-emerald-400 border border-emerald-500/30',
    };
    return map[s];
  }

  statusLabel(s: DrillStatus): string {
    const map: Record<DrillStatus, string> = {
      PLANNING: 'Planning', IN_PROGRESS: 'In Progress', COMPLETED: 'Completed'
    };
    return map[s];
  }

  typeLabel(t: string): string {
    const map: Record<string, string> = {
      NEW_DRILL: 'New Drill', SIDETRACK: 'Sidetrack', RECOMPLETION: 'Recompletion'
    };
    return map[t] ?? t;
  }
}
