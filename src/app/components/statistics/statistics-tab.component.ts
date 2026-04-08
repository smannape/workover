import { Component, signal, computed, inject, ChangeDetectionStrategy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { StatisticsDataService } from '../../services/statistics-data.service';
import { WorkflowStep, PendingApprovalWell } from '../../models/well.model';

@Component({
  selector: 'app-statistics-tab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
<div class="flex flex-col h-full overflow-hidden bg-slate-950 text-slate-100">

  <!-- ══ SECTION 1: PENDING APPROVALS ══════════════════════════════════════ -->
  <section class="flex flex-col overflow-hidden" style="height:52%;">

    <!-- Header -->
    <div class="flex items-center justify-between px-4 py-2 border-b border-slate-700/40 shrink-0 bg-slate-900/60">
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></div>
        <span class="text-xs font-bold uppercase tracking-wider text-slate-200">Pending Approvals</span>
        <span class="text-[10px] px-2 py-0.5 rounded-full font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/25">
          {{ sds.pendingApprovals().length }} Wells
        </span>
      </div>
      <div class="flex items-center gap-2">
        <button class="flex items-center gap-1 px-2.5 py-1 rounded text-[9px] font-semibold text-slate-400 border border-slate-700 bg-slate-900 hover:border-slate-500 hover:text-slate-200 transition-all">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
          Export
        </button>
      </div>
    </div>

    <!-- KPI tiles -->
    <div class="flex gap-3 px-4 py-2.5 shrink-0 border-b border-slate-800/40">
      <div class="flex-1 rounded-xl p-2.5 border bg-slate-900/50" style="border-color:rgba(239,68,68,0.25);">
        <div class="flex items-start justify-between mb-1.5">
          <div class="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Awaiting Approval</div>
          <div class="w-5 h-5 rounded flex items-center justify-center bg-red-500/10">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
          </div>
        </div>
        <div class="text-2xl font-black text-red-400 leading-none font-mono">{{ sds.pendingApprovals().length }}</div>
        <div class="text-[8px] text-slate-500 mt-0.5">Wells pending action</div>
        <div class="mt-1.5 flex gap-1 flex-wrap">
          <span class="text-[8px] px-1.5 py-0.5 rounded-full bg-red-900/30 text-red-400 border border-red-800/40">{{ highPriorityCount() }} High</span>
          <span class="text-[8px] px-1.5 py-0.5 rounded-full bg-orange-900/30 text-orange-400 border border-orange-800/40">{{ medPriorityCount() }} Medium</span>
        </div>
      </div>
      <div class="flex-1 rounded-xl p-2.5 border bg-slate-900/50" style="border-color:rgba(34,197,94,0.25);">
        <div class="flex items-start justify-between mb-1.5">
          <div class="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Jobs Completed</div>
          <div class="w-5 h-5 rounded flex items-center justify-center bg-emerald-500/10">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.5"><polyline points="20 6 9 17 4 12"/></svg>
          </div>
        </div>
        <div class="text-2xl font-black text-emerald-400 leading-none font-mono">23</div>
        <div class="text-[8px] text-slate-500 mt-0.5">YTD completions · 2024</div>
        <div class="mt-1.5">
          <div class="flex justify-between text-[8px] text-slate-500 mb-0.5"><span>Rate</span><span class="text-emerald-400 font-bold">92%</span></div>
          <div class="h-1 rounded-full bg-slate-800"><div class="h-1 rounded-full bg-emerald-400" style="width:92%"></div></div>
        </div>
      </div>
      <div class="flex-1 rounded-xl p-2.5 border bg-slate-900/50" style="border-color:rgba(59,130,246,0.25);">
        <div class="flex items-start justify-between mb-1.5">
          <div class="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Total Oil Gain</div>
          <div class="w-5 h-5 rounded flex items-center justify-center bg-blue-500/10">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#3b82f6" stroke-width="2.5"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/></svg>
          </div>
        </div>
        <div class="text-2xl font-black text-blue-400 leading-none font-mono">5,650</div>
        <div class="text-[8px] text-slate-500 mt-0.5">BOPD · All active projects</div>
        <div class="mt-1.5 flex items-center gap-1">
          <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.5"><polyline points="18 15 12 9 6 15"/></svg>
          <span class="text-[9px] text-emerald-400 font-semibold">+12.4%</span>
          <span class="text-[8px] text-slate-500">vs last quarter</span>
        </div>
      </div>
      <div class="flex-1 rounded-xl p-2.5 border bg-slate-900/50" style="border-color:rgba(168,85,247,0.25);">
        <div class="flex items-start justify-between mb-1.5">
          <div class="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Avg Cycle Time</div>
          <div class="w-5 h-5 rounded flex items-center justify-center bg-violet-500/10">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#a855f7" stroke-width="2.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          </div>
        </div>
        <div class="text-2xl font-black text-violet-400 leading-none font-mono">4.2</div>
        <div class="text-[8px] text-slate-500 mt-0.5">Days avg. approval time</div>
        <div class="mt-1.5 flex items-center gap-1">
          <svg width="8" height="8" viewBox="0 0 24 24" fill="none" stroke="#22c55e" stroke-width="2.5"><polyline points="18 15 12 9 6 15"/></svg>
          <span class="text-[9px] text-emerald-400 font-semibold">-1.8 days</span>
          <span class="text-[8px] text-slate-500">vs last quarter</span>
        </div>
      </div>
      <div class="flex-1 rounded-xl p-2.5 border bg-slate-900/50" style="border-color:rgba(245,158,11,0.25);">
        <div class="flex items-start justify-between mb-1.5">
          <div class="text-[9px] font-semibold uppercase tracking-wider text-slate-500">Rejected / Rework</div>
          <div class="w-5 h-5 rounded flex items-center justify-center bg-amber-500/10">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.5"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.65"/></svg>
          </div>
        </div>
        <div class="text-2xl font-black text-amber-400 leading-none font-mono">3</div>
        <div class="text-[8px] text-slate-500 mt-0.5">Sent back for revision</div>
        <div class="mt-1.5">
          <span class="text-[8px] px-1.5 py-0.5 rounded-full bg-amber-900/30 text-amber-400 border border-amber-800/40">13% rework rate</span>
        </div>
      </div>
    </div>

    <!-- Approval queue table -->
    <div class="flex-1 overflow-auto">
      <table class="w-full border-collapse text-xs" style="min-width:900px;">
        <thead>
          <tr class="sticky top-0 z-10 bg-slate-900/95">
            <th class="text-left py-2 px-3 text-[9px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-800 w-24">Well ID</th>
            <th class="text-left py-2 px-3 text-[9px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-800 w-28">Region</th>
            <th class="text-left py-2 px-3 text-[9px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-800">Current Stage</th>
            <th class="text-left py-2 px-3 text-[9px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-800 w-36">Assigned To</th>
            <th class="text-center py-2 px-3 text-[9px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-800 w-20">Days</th>
            <th class="text-center py-2 px-3 text-[9px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-800 w-20">Priority</th>
            <th class="text-left py-2 px-3 text-[9px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-800 w-28">Oil Target</th>
            <th class="text-center py-2 px-3 text-[9px] font-semibold uppercase tracking-wider text-slate-500 border-b border-slate-800 w-20">Action</th>
          </tr>
        </thead>
        <tbody>
          @for (w of sds.pendingApprovals(); track w.wellId) {
            <tr class="border-b border-slate-800/50 hover:bg-slate-800/20 transition-colors">
              <td class="py-2 px-3">
                <div class="font-mono text-[10px] font-bold text-sky-400">{{ w.wellId }}</div>
                <div class="text-[8px] text-slate-500 mt-0.5">{{ w.ticketId }}</div>
              </td>
              <td class="py-2 px-3">
                <div class="flex items-center gap-1">
                  <span class="text-[9px] px-1.5 py-0.5 rounded font-semibold"
                        [ngStyle]="regionBadgeStyle(w.region)">{{ w.region }}</span>
                  <span class="text-[9px] text-slate-400">{{ w.operatorType }}</span>
                </div>
                <div class="text-[8px] text-slate-500 mt-0.5">{{ w.reservoir }}</div>
              </td>
              <td class="py-2 px-3">
                <span class="inline-flex items-center gap-1.5 px-2 py-1 rounded-full text-[9px] font-semibold border"
                      [ngStyle]="stagePillStyle(w.currentStage)">
                  <span class="w-1.5 h-1.5 rounded-full inline-block" [ngStyle]="{background: stageColor(w.currentStage)}"></span>
                  {{ w.currentStage }}
                </span>
              </td>
              <td class="py-2 px-3 text-[10px] text-slate-300">{{ w.assignedTo }}</td>
              <td class="py-2 px-3 text-center">
                <span class="font-mono text-[11px] font-bold" [class]="w.daysInStage >= 5 ? 'text-red-400' : w.daysInStage >= 3 ? 'text-amber-400' : 'text-slate-300'">
                  {{ w.daysInStage }}
                </span>
                <span class="text-[8px] text-slate-500 ml-0.5">d</span>
              </td>
              <td class="py-2 px-3 text-center">
                <span class="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[8px] font-bold border"
                      [class]="priorityClass(w.priority)">{{ w.priority === 'MEDIUM' ? 'MED' : w.priority }}</span>
              </td>
              <td class="py-2 px-3">
                <div class="flex items-center gap-1.5">
                  <span class="font-mono text-[11px] font-bold text-emerald-400">+{{ w.oilGainTarget }}</span>
                  <span class="text-[9px] text-slate-500">BOPD</span>
                </div>
                <div class="h-1 rounded-full mt-1 bg-slate-800 w-16">
                  <div class="h-1 rounded-full bg-emerald-500" [style.width.%]="Math.min(100, w.oilGainTarget / 7)"></div>
                </div>
              </td>
              <td class="py-2 px-3 text-center">
                <button class="text-[8px] px-2 py-1 rounded font-semibold border transition-colors"
                        [class]="actionBtnClass(w.currentStage)">
                  {{ actionLabel(w.currentStage) }}
                </button>
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  </section>

  <!-- ══ SECTION 2: APPROVAL WORKFLOW ══════════════════════════════════════ -->
  <section class="flex flex-col overflow-hidden" style="height:48%; border-top:1px solid rgba(51,65,85,0.5);">

    <!-- Header -->
    <div class="flex items-center justify-between px-4 py-2 border-b border-slate-700/40 shrink-0 bg-slate-900/60">
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-violet-400"></div>
        <span class="text-xs font-bold uppercase tracking-wider text-slate-200">Approval Workflow Process</span>
        @if (editMode()) {
          <span class="text-[9px] px-2 py-0.5 rounded-full font-semibold bg-amber-500/15 text-amber-400 border border-amber-500/25">Edit Mode</span>
        }
      </div>
      <div class="flex items-center gap-2">
        <span class="text-[9px] text-slate-600">Click node to rename · + to insert step</span>
        <button (click)="toggleEditMode()"
                class="flex items-center gap-1.5 px-3 py-1 rounded text-[9px] font-semibold border transition-all"
                [class]="editMode() ? 'border-amber-600 text-amber-400 bg-amber-900/20' : 'border-slate-700 text-slate-400 bg-slate-900'">
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
          {{ editMode() ? 'Done Editing' : 'Edit Workflow' }}
        </button>
        @if (editMode()) {
          <button (click)="addStep()" class="flex items-center gap-1 px-2.5 py-1 rounded text-[9px] font-semibold border border-blue-700 text-blue-400 bg-blue-900/20 hover:bg-blue-900/30 transition-all">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
            Add Step
          </button>
        }
      </div>
    </div>

    <!-- Workflow canvas -->
    <div class="flex-1 overflow-auto px-5 py-4">

      <!-- Main flow -->
      <div class="flex items-start gap-0 flex-wrap">
        @for (step of sds.workflowSteps(); track step.id; let i = $index; let last = $last) {

          <!-- Node -->
          <div class="flex flex-col items-center shrink-0" style="min-width:110px; max-width:130px;">
            <div class="w-full px-2 py-2 rounded-lg text-center border transition-all cursor-pointer relative"
                 [class]="nodeBoxClass(step.nodeType)"
                 style="min-height:54px;"
                 (click)="editMode() && openEditModal(step)">
              <div class="text-[8px] font-bold uppercase tracking-wide opacity-70 mb-0.5">{{ nodeTypeLabel(step.nodeType) }}</div>
              <div class="text-[10px] font-semibold leading-tight">{{ step.label }}</div>
              @if (step.isGate) {
                <div class="flex justify-center gap-1 mt-1">
                  <span class="text-[7px] px-1 py-0.5 rounded border border-red-500/40 text-red-400 bg-red-900/10">✗ Reject</span>
                  <span class="text-[7px] px-1 py-0.5 rounded border border-emerald-500/40 text-emerald-400 bg-emerald-900/10">✓ OK</span>
                </div>
              }
              @if (editMode()) {
                <button (click)="$event.stopPropagation(); removeStep(step.id)"
                        class="absolute -top-2 -right-2 w-4 h-4 rounded-full bg-slate-800 border border-red-700/60 flex items-center justify-center text-[8px] text-red-400 hover:bg-red-900/30 transition-colors">✕</button>
              }
            </div>
            <div class="text-[8px] text-slate-500 mt-1 text-center leading-tight" style="max-width:110px; overflow:hidden; text-overflow:ellipsis; white-space:nowrap;">{{ step.role }}</div>
          </div>

          <!-- Arrow (not after last) -->
          @if (!last) {
            <div class="flex items-center shrink-0 mt-3">
              <svg width="28" height="16" viewBox="0 0 28 16">
                <line x1="0" y1="8" x2="22" y2="8" stroke="#475569" stroke-width="1.5"/>
                <polyline points="16,4 22,8 16,12" stroke="#475569" stroke-width="1.5" fill="none"/>
              </svg>
            </div>
          }
        }
      </div>

      <!-- Rejection arc -->
      <div class="mt-3 ml-2">
        <div class="flex items-center gap-3">
          <div class="h-px bg-red-800/40 flex-shrink-0" style="width:252px; border-top:1.5px dashed rgba(239,68,68,0.3);"></div>
          <div class="flex items-center gap-2 px-3 py-1.5 rounded-lg border flex-shrink-0"
               style="background:rgba(127,29,29,0.15); border-color:rgba(239,68,68,0.3);">
            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2"><polyline points="1 4 1 10 7 10"/><path d="M3.51 15a9 9 0 1 0 .49-3.65"/></svg>
            <span class="text-[9px] text-red-400 font-bold uppercase tracking-wider">FDO Rejects</span>
            <span class="text-[8px] text-slate-500">→ Returns to FD Engineer: Create WO Program</span>
          </div>
          <div class="h-px flex-1" style="border-top:1.5px dashed rgba(239,68,68,0.3);"></div>
        </div>
      </div>

      <!-- Wells in each stage -->
      <div class="mt-4 pt-3 border-t border-slate-800/40">
        <div class="text-[9px] font-semibold uppercase tracking-wider text-slate-500 mb-2">Wells Currently in Each Stage</div>
        <div class="flex items-center gap-2 flex-wrap">
          @for (entry of stageWells(); track entry.stage) {
            <div class="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-slate-700/40 bg-slate-900/40">
              <span class="text-[9px] font-semibold text-slate-300 uppercase">{{ entry.stage }}</span>
              @for (wid of entry.wells; track wid) {
                <span class="font-mono text-[9px] font-bold text-sky-300 px-1.5 py-0.5 rounded bg-slate-800">{{ wid }}</span>
              }
            </div>
          }
        </div>
      </div>
    </div>
  </section>
</div>

<!-- Edit step modal -->
@if (editingStep()) {
  <div class="fixed inset-0 z-50 flex items-center justify-center bg-black/60" (click)="closeEditModal()">
    <div class="bg-slate-900 border border-slate-700 rounded-xl p-5 w-80" (click)="$event.stopPropagation()">
      <div class="text-sm font-bold text-slate-200 mb-3">Edit Step</div>
      <div class="mb-3">
        <label class="text-[10px] text-slate-400 mb-1 block">Step Name</label>
        <input [(ngModel)]="editLabel" type="text" class="w-full px-3 py-2 rounded-lg text-sm text-slate-200 border border-slate-700 bg-slate-950 outline-none focus:border-blue-500"/>
      </div>
      <div class="mb-4">
        <label class="text-[10px] text-slate-400 mb-1 block">Role</label>
        <input [(ngModel)]="editRole" type="text" class="w-full px-3 py-2 rounded-lg text-[11px] text-slate-400 border border-slate-700 bg-slate-950 outline-none focus:border-blue-500"/>
      </div>
      <div class="flex gap-2 justify-end">
        <button (click)="closeEditModal()" class="px-3 py-1.5 rounded text-xs font-semibold text-slate-400 border border-slate-700 hover:bg-slate-800 transition-colors">Cancel</button>
        <button (click)="applyEdit()" class="px-3 py-1.5 rounded text-xs font-semibold text-white border border-blue-700 bg-blue-900/20 hover:bg-blue-900/30 transition-colors">Apply</button>
      </div>
    </div>
  </div>
}
  `,
})
export class StatisticsTabComponent {
  readonly sds = inject(StatisticsDataService);
  readonly Math = Math;

  readonly editMode     = signal(false);
  readonly editingStep  = signal<WorkflowStep | null>(null);
  editLabel = '';
  editRole  = '';

  readonly highPriorityCount = computed(() =>
    this.sds.pendingApprovals().filter(w => w.priority === 'HIGH').length);
  readonly medPriorityCount = computed(() =>
    this.sds.pendingApprovals().filter(w => w.priority === 'MEDIUM').length);

  toggleEditMode() { this.editMode.update(v => !v); }

  openEditModal(step: WorkflowStep) {
    this.editingStep.set(step);
    this.editLabel = step.label;
    this.editRole  = step.role;
  }
  closeEditModal() { this.editingStep.set(null); }
  applyEdit() {
    const step = this.editingStep();
    if (!step) return;
    this.sds.workflowSteps.update(steps =>
      steps.map(s => s.id === step.id ? { ...s, label: this.editLabel, role: this.editRole } : s)
    );
    this.closeEditModal();
  }

  removeStep(id: string) {
    this.sds.workflowSteps.update(steps => steps.filter(s => s.id !== id));
  }

  addStep() {
    const newStep: WorkflowStep = {
      id: 'custom-' + Date.now(),
      label: 'New Step',
      role: 'Custom Role',
      nodeType: 'engineer',
    };
    this.sds.workflowSteps.update(steps => {
      const idx = steps.findIndex(s => s.nodeType === 'complete');
      if (idx < 0) return [...steps, newStep];
      const copy = [...steps];
      copy.splice(idx, 0, newStep);
      return copy;
    });
  }

  readonly stageWells = computed(() => {
    const stageMap: Record<string, string[]> = {
      'Ticket Start':           ['KW-1103'],
      'WO Calibration':         ['KW-1245'],
      'Create WO Program':      ['KW-1189'],
      'FDO Review':             ['KW-1156', 'KW-1323'],
      'WO Eng Approval':        ['KW-1212'],
    };
    return Object.entries(stageMap).map(([stage, wells]) => ({ stage, wells }));
  });

  regionBadgeStyle(region: string): Record<string, string> {
    const map: Record<string, {bg:string,border:string,color:string}> = {
      KW:  {bg:'rgba(56,189,248,0.1)',  border:'rgba(56,189,248,0.3)',  color:'#38bdf8'},
      UAE: {bg:'rgba(52,211,153,0.1)',  border:'rgba(52,211,153,0.3)',  color:'#34d399'},
      IRQ: {bg:'rgba(248,113,113,0.1)', border:'rgba(248,113,113,0.3)', color:'#f87171'},
      SA:  {bg:'rgba(167,139,250,0.1)', border:'rgba(167,139,250,0.3)', color:'#a78bfa'},
      QTR: {bg:'rgba(192,132,252,0.1)', border:'rgba(192,132,252,0.3)', color:'#c084fc'},
      OMN: {bg:'rgba(251,146,60,0.1)',  border:'rgba(251,146,60,0.3)',  color:'#fb923c'},
      ALG: {bg:'rgba(251,191,36,0.1)',  border:'rgba(251,191,36,0.3)',  color:'#fbbf24'},
      EGY: {bg:'rgba(148,163,184,0.1)', border:'rgba(148,163,184,0.3)', color:'#94a3b8'},
    };
    const s = map[region] ?? map['EGY'];
    return { background: s.bg, 'border-width': '1px', 'border-style': 'solid', 'border-color': s.border, color: s.color };
  }

  stageColor(stage: string): string {
    if (stage.startsWith('FDO'))          return '#a855f7';
    if (stage.startsWith('WO Engineer'))  return '#22c55e';
    if (stage.startsWith('FD Engineer'))  return '#3b82f6';
    if (stage.startsWith('Ticket'))       return '#f59e0b';
    return '#64748b';
  }

  stagePillStyle(stage: string): Record<string, string> {
    const c = this.stageColor(stage);
    return {
      background: c + '18',
      'border-color': c + '50',
      color: c,
    };
  }

  priorityClass(p: string): string {
    if (p === 'HIGH')   return 'bg-red-900/20 border-red-700/40 text-red-400';
    if (p === 'MEDIUM') return 'bg-amber-900/20 border-amber-700/40 text-amber-400';
    return 'bg-slate-800/40 border-slate-600/40 text-slate-400';
  }

  actionLabel(stage: string): string {
    if (stage.includes('WO Engineer')) return 'Approve';
    if (stage.includes('FDO'))         return 'Review';
    if (stage.includes('Ticket'))      return 'Assign';
    return 'Follow Up';
  }

  actionBtnClass(stage: string): string {
    if (stage.includes('WO Engineer')) return 'border-emerald-700/50 text-emerald-400 hover:bg-emerald-900/20';
    if (stage.includes('FDO'))         return 'border-blue-700/50 text-blue-400 hover:bg-blue-900/20';
    if (stage.includes('Ticket'))      return 'border-slate-600 text-slate-400 hover:bg-slate-700/30';
    return 'border-amber-700/50 text-amber-400 hover:bg-amber-900/20';
  }

  nodeBoxClass(type: string): string {
    const base = 'hover:-translate-y-px ';
    switch (type) {
      case 'start':    return base + 'bg-emerald-950/60 border-emerald-700/60 text-emerald-200';
      case 'engineer': return base + 'bg-blue-950/60 border-blue-700/60 text-blue-200';
      case 'fdo':      return base + 'bg-purple-950/60 border-purple-700/60 text-purple-200';
      case 'wo-eng':   return base + 'bg-emerald-950/50 border-emerald-600/50 text-emerald-200';
      case 'report':   return base + 'bg-amber-950/50 border-amber-700/50 text-amber-200';
      case 'complete': return base + 'bg-emerald-950/60 border-emerald-600/60 text-emerald-200';
      default:         return base + 'bg-slate-800/60 border-slate-600/60 text-slate-200';
    }
  }

  nodeTypeLabel(type: string): string {
    switch (type) {
      case 'start':    return 'INIT';
      case 'engineer': return 'FD ENG';
      case 'fdo':      return 'FDO';
      case 'wo-eng':   return 'WO ENG';
      case 'report':   return 'DOCS';
      case 'complete': return '✓ DONE';
      default:         return 'STEP';
    }
  }
}
