import { Component, inject, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WellDataService } from '../../services/well-data.service';
import { CandidateWell, WellStatus } from '../../models/well.model';

type PriorityFilter = 'ALL' | 'HIGH' | 'MEDIUM' | 'LOW';

const WORKFLOW_STEPS = [
  { id: 1, label: 'Well ID',   desc: 'Automated Identification',   statuses: ['CANDIDATE'] as WellStatus[] },
  { id: 2, label: 'Initiation', desc: 'Ticket Creation',           statuses: ['TICKET_CREATED'] as WellStatus[] },
  { id: 3, label: 'Validation', desc: 'Data Validation',           statuses: ['VALIDATED'] as WellStatus[] },
  { id: 4, label: 'Approval',   desc: 'Multi-level Sign-off',      statuses: ['PENDING_APPROVAL', 'APPROVED'] as WellStatus[] },
  { id: 5, label: 'Scheduling', desc: 'Rig Scheduling',            statuses: ['SCHEDULED'] as WellStatus[] },
];

@Component({
  selector: 'app-workover-tab',
  standalone: true,
  imports: [CommonModule],
  template: `
<div class="flex flex-col h-full overflow-hidden">

  <!-- ═══════ WORKFLOW TRACKER ════════════════════════════════════════════ -->
  <div class="bg-slate-900 border-b border-slate-700/60 px-6 py-3 shrink-0">
    <div class="flex items-center">
      @for (step of steps; track step.id; let last = $last) {
        <div class="flex items-center" [class.flex-1]="!last">

          <!-- Step Node -->
          <div class="flex flex-col items-center relative group cursor-default">
            <div
              class="w-9 h-9 rounded-full flex items-center justify-center text-xs font-bold border-2 transition-all duration-300 relative z-10"
              [ngClass]="getStepNodeClass(step.id)">
              @if (getStepState(step.id) === 'done') {
                <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round">
                  <polyline points="20 6 9 17 4 12"/>
                </svg>
              } @else {
                {{ step.id }}
              }
            </div>
            <div class="mt-1 text-center">
              <div class="text-[10px] font-semibold" [ngClass]="getStepState(step.id) === 'done' ? 'text-emerald-400' : getStepState(step.id) === 'active' ? 'text-amber-400' : 'text-slate-500'">
                {{ step.label }}
              </div>
            </div>
          </div>

          <!-- Connector -->
          @if (!last) {
            <div class="flex-1 h-px mx-2 mb-4 transition-all duration-500"
                 [ngClass]="getStepState(step.id) === 'done' ? 'bg-emerald-500/70' : 'bg-slate-700'"></div>
          }
        </div>
      }
    </div>
  </div>

  <!-- ═══════ MAIN SPLIT VIEW ══════════════════════════════════════════════ -->
  <div class="flex flex-1 overflow-hidden">

    <!-- ─── LEFT: CANDIDATE WELLS LIST ─────────────────────────────────── -->
    <div class="w-72 flex flex-col border-r border-slate-700/60 shrink-0 bg-slate-950">

      <!-- Header + Filters -->
      <div class="px-3 pt-3 pb-2 border-b border-slate-700/60 shrink-0">
        <div class="flex items-center justify-between mb-2">
          <h3 class="text-xs font-semibold text-slate-300">Candidate Wells</h3>
          <span class="text-[10px] text-slate-500 bg-slate-800 px-2 py-0.5 rounded-full font-mono">{{ filteredWells().length }}/{{ ds.wells().length }}</span>
        </div>
        <!-- Priority Filter -->
        <div class="flex gap-1">
          @for (f of priorityFilters; track f) {
            <button
              class="px-2 py-1 text-[10px] font-medium rounded transition-colors"
              [ngClass]="activeFilter() === f
                ? 'bg-amber-500/20 text-amber-400 border border-amber-500/40'
                : 'text-slate-500 border border-slate-700/60 hover:text-slate-300'"
              (click)="setFilter(f)">{{ f }}</button>
          }
        </div>
      </div>

      <!-- Well Cards -->
      <div class="flex-1 overflow-y-auto">
        @for (well of filteredWells(); track well.id) {
          <div
            class="px-3 py-2.5 border-b border-slate-800/80 cursor-pointer transition-all duration-150 group"
            [ngClass]="ds.selectedWell()?.id === well.id
              ? 'bg-slate-800 border-l-2 border-l-amber-500'
              : 'hover:bg-slate-900/80 border-l-2 border-l-transparent'"
            (click)="ds.selectWell(well.id)">

            <!-- Row 1: Well ID + Priority -->
            <div class="flex items-center justify-between mb-1">
              <span class="text-xs font-bold text-amber-400 font-mono">{{ well.wellId }}</span>
              <span class="text-[9px] font-bold px-1.5 py-0.5 rounded"
                    [ngClass]="getPriorityChip(well.priority)">{{ well.priority }}</span>
            </div>

            <!-- Row 2: Field + Pump -->
            <div class="text-[10px] text-slate-400 mb-1.5">{{ well.field }} · {{ well.pumpType }} · {{ well.depth | number:'1.0-0' }} ft</div>

            <!-- Row 3: Gain -->
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-1">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
                <span class="text-[10px] text-emerald-400 font-mono font-semibold">+{{ well.estimatedGain }} BOPD</span>
              </div>
              <span class="text-[9px] px-1.5 py-0.5 rounded-full"
                    [ngClass]="getStatusPill(well.status)">{{ statusLabel(well.status) }}</span>
            </div>
          </div>
        }
      </div>
    </div>

    <!-- ─── RIGHT: TICKET DETAIL ─────────────────────────────────────────── -->
    <div class="flex-1 overflow-y-auto bg-slate-950 p-5">

      @if (!ds.selectedWell()) {
        <!-- Empty State -->
        <div class="flex flex-col items-center justify-center h-full text-center">
          <div class="w-20 h-20 rounded-full bg-slate-800/60 flex items-center justify-center mb-4">
            <svg width="36" height="36" viewBox="0 0 24 24" fill="none" stroke="#475569" stroke-width="1.5" stroke-linecap="round">
              <path d="M12 2v4M8 6l4-4 4 4M6 20h12M6 20l2-8h8l2 8M10 12h4M11 16h2"/>
              <line x1="12" y1="6" x2="12" y2="12"/>
            </svg>
          </div>
          <h3 class="text-sm font-semibold text-slate-400 mb-1">Select a Candidate Well</h3>
          <p class="text-xs text-slate-600 max-w-xs">Click any well from the list to view ticket details, run oil gain analysis, and manage approvals.</p>
        </div>
      } @else {

        <div class="space-y-4 max-w-3xl animate-fade-in">

          <!-- ── WELL HEADER + ACTION BUTTON ─────────────────────────── -->
          <div class="flex items-start justify-between gap-4">
            <div>
              <div class="flex items-center gap-2 mb-1">
                <h2 class="text-xl font-bold text-amber-400 font-mono">{{ ds.selectedWell()!.wellId }}</h2>
                <span class="text-xs px-2 py-0.5 rounded font-bold" [ngClass]="getPriorityChip(ds.selectedWell()!.priority)">
                  {{ ds.selectedWell()!.priority }} PRIORITY
                </span>
              </div>
              <p class="text-xs text-slate-400">{{ ds.selectedWell()!.field }} Field · {{ ds.selectedWell()!.formationType }} · {{ ds.selectedWell()!.pumpType }} System</p>
              <p class="text-[10px] text-red-400/80 mt-0.5 flex items-center gap-1">
                <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/></svg>
                {{ ds.selectedWell()!.flaggedReason }}
              </p>
            </div>

            <!-- Action Button -->
            <div class="shrink-0">
              @switch (ds.selectedWell()!.status) {
                @case ('CANDIDATE') {
                  <button
                    class="px-4 py-2 bg-amber-500 hover:bg-amber-400 text-slate-900 text-xs font-bold rounded-lg transition-colors flex items-center gap-2 shadow-lg shadow-amber-500/20"
                    (click)="createTicket()">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
                    Create Ticket
                  </button>
                }
                @case ('TICKET_CREATED') {
                  <button
                    class="px-4 py-2 bg-blue-600 hover:bg-blue-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2"
                    (click)="validateTicket()">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>
                    Validate Data
                  </button>
                }
                @case ('VALIDATED') {
                  <button
                    class="px-4 py-2 bg-purple-600 hover:bg-purple-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2"
                    (click)="submitForApproval()">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M22 2L11 13"/><path d="M22 2L15 22 11 13 2 9l20-7z"/></svg>
                    Submit for Approval
                  </button>
                }
                @case ('APPROVED') {
                  <button
                    class="px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold rounded-lg transition-colors flex items-center gap-2"
                    (click)="scheduleRig()">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                    Schedule Rig
                  </button>
                }
                @case ('SCHEDULED') {
                  <span class="px-4 py-2 bg-slate-700 text-slate-300 text-xs font-bold rounded-lg flex items-center gap-2">
                    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2.5" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>
                    Rig Scheduled
                  </span>
                }
              }
            </div>
          </div>

          <!-- ── QUICK STATS ─────────────────────────────────────────── -->
          <div class="grid grid-cols-2 sm:grid-cols-4 gap-3">
            <div class="bg-slate-900 rounded-xl p-3 border border-slate-700/40">
              <div class="text-[10px] text-slate-500 mb-0.5">Current Rate</div>
              <div class="text-lg font-bold text-slate-100 font-mono">{{ ds.selectedWell()!.currentRate }}</div>
              <div class="text-[10px] text-slate-500">BOPD</div>
            </div>
            <div class="bg-slate-900 rounded-xl p-3 border border-slate-700/40">
              <div class="text-[10px] text-slate-500 mb-0.5">Est. Post-WO Rate</div>
              <div class="text-lg font-bold text-emerald-400 font-mono">{{ ds.selectedWell()!.estimatedGain }}</div>
              <div class="text-[10px] text-slate-500">BOPD</div>
            </div>
            <div class="bg-slate-900 rounded-xl p-3 border border-slate-700/40">
              <div class="text-[10px] text-slate-500 mb-0.5">Water Cut</div>
              <div class="text-lg font-bold text-amber-400 font-mono">{{ ds.selectedWell()!.waterCut }}%</div>
              <div class="text-[10px] text-slate-500">BS&W</div>
            </div>
            <div class="bg-slate-900 rounded-xl p-3 border border-slate-700/40">
              <div class="text-[10px] text-slate-500 mb-0.5">Depth</div>
              <div class="text-lg font-bold text-slate-100 font-mono">{{ ds.selectedWell()!.depth | number:'1.0-0' }}</div>
              <div class="text-[10px] text-slate-500">ft TVD</div>
            </div>
          </div>

          <!-- ── TICKET FORM (TICKET_CREATED+) ──────────────────────── -->
          @if (ds.selectedWell()!.status !== 'CANDIDATE') {
            <div class="bg-slate-900 rounded-xl border border-slate-700/40 overflow-hidden">
              <div class="px-4 py-3 border-b border-slate-700/40 flex items-center justify-between">
                <h3 class="text-xs font-semibold text-slate-300 flex items-center gap-2">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"/><polyline points="14 2 14 8 20 8"/></svg>
                  Ticket Details
                </h3>
                <span class="text-[10px] font-mono text-amber-400 bg-amber-500/10 px-2 py-0.5 rounded border border-amber-500/20">
                  {{ ds.selectedTicket()?.ticketId ?? 'WO-PENDING' }}
                </span>
              </div>
              <div class="p-4 grid grid-cols-2 gap-x-6 gap-y-3 text-xs">
                <div>
                  <div class="text-slate-500 mb-0.5">Workover Type</div>
                  <div class="text-slate-200 font-medium">{{ ds.selectedTicket()?.workoverType }}</div>
                </div>
                <div>
                  <div class="text-slate-500 mb-0.5">Created By</div>
                  <div class="text-slate-200">{{ ds.selectedTicket()?.createdBy }}</div>
                </div>
                <div>
                  <div class="text-slate-500 mb-0.5">Estimated Duration</div>
                  <div class="text-slate-200 font-mono font-medium">{{ ds.selectedTicket()?.estimatedDurationDays }} days</div>
                </div>
                <div>
                  <div class="text-slate-500 mb-0.5">Estimated Cost</div>
                  <div class="text-slate-200 font-mono font-medium">{{ ds.selectedTicket()?.estimatedCostUSD | currency:'USD':'symbol':'1.0-0' }}</div>
                </div>
                <div>
                  <div class="text-slate-500 mb-0.5">Assigned Rig</div>
                  <div class="text-amber-400 font-medium">{{ ds.selectedTicket()?.assignedRig }}</div>
                </div>
                <div>
                  <div class="text-slate-500 mb-0.5">Mob. Distance</div>
                  <div class="text-slate-200 font-mono">{{ ds.selectedTicket()?.mobilizationDistanceKm }} km</div>
                </div>
                <div>
                  <div class="text-slate-500 mb-0.5">Formation</div>
                  <div class="text-slate-200">{{ ds.selectedWell()!.formationType }}</div>
                </div>
                <div>
                  <div class="text-slate-500 mb-0.5">Last Workover</div>
                  <div class="text-slate-200 font-mono">{{ ds.selectedWell()!.lastWorkover }}</div>
                </div>
              </div>
            </div>
          }

          <!-- ── VALIDATION BADGES (VALIDATED+) ─────────────────────── -->
          @if (['VALIDATED','PENDING_APPROVAL','APPROVED','SCHEDULED'].includes(ds.selectedWell()!.status)) {
            <div class="bg-slate-900 rounded-xl border border-slate-700/40 overflow-hidden">
              <div class="px-4 py-3 border-b border-slate-700/40">
                <h3 class="text-xs font-semibold text-slate-300 flex items-center gap-2">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#06b6d4" stroke-width="2" stroke-linecap="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>
                  Data Validation Report
                </h3>
              </div>
              <div class="p-4 grid grid-cols-2 gap-2">
                @for (badge of ds.selectedTicket()?.validationBadges ?? []; track badge.field) {
                  <div class="flex items-start gap-2 p-2 rounded-lg bg-slate-800/50">
                    @if (badge.status === 'VALIDATED') {
                      <svg class="shrink-0 mt-0.5" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>
                    } @else if (badge.status === 'WARNING') {
                      <svg class="shrink-0 mt-0.5" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2.5" stroke-linecap="round"><path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z"/><line x1="12" y1="9" x2="12" y2="13"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>
                    } @else {
                      <svg class="shrink-0 mt-0.5" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="2.5" stroke-linecap="round"><circle cx="12" cy="12" r="10"/><line x1="15" y1="9" x2="9" y2="15"/><line x1="9" y1="9" x2="15" y2="15"/></svg>
                    }
                    <div>
                      <div class="text-[10px] font-semibold" [ngClass]="badge.status === 'VALIDATED' ? 'text-emerald-400' : badge.status === 'WARNING' ? 'text-amber-400' : 'text-red-400'">
                        {{ badge.field }}
                      </div>
                      <div class="text-[9px] text-slate-500 mt-0.5">{{ badge.value }}</div>
                    </div>
                  </div>
                }
              </div>
            </div>
          }

          <!-- ── APPROVAL TIMELINE (PENDING_APPROVAL+) ──────────────── -->
          @if (['PENDING_APPROVAL','APPROVED','SCHEDULED'].includes(ds.selectedWell()!.status)) {
            <div class="bg-slate-900 rounded-xl border border-slate-700/40 overflow-hidden">
              <div class="px-4 py-3 border-b border-slate-700/40">
                <h3 class="text-xs font-semibold text-slate-300 flex items-center gap-2">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2" stroke-linecap="round"><path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/></svg>
                  Multi-level Approval Chain
                </h3>
              </div>
              <div class="p-4 space-y-3">
                @for (entry of approvalEntries(); track entry.key) {
                  <div class="flex items-center gap-3">
                    <!-- Status Icon -->
                    <div class="w-8 h-8 rounded-full flex items-center justify-center shrink-0"
                         [ngClass]="entry.approval.status === 'APPROVED' ? 'bg-emerald-500/20 border border-emerald-500/40' : entry.approval.status === 'REJECTED' ? 'bg-red-500/20 border border-red-500/40' : 'bg-slate-700 border border-slate-600'">
                      @if (entry.approval.status === 'APPROVED') {
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="3" stroke-linecap="round"><polyline points="20 6 9 17 4 12"/></svg>
                      } @else if (entry.approval.status === 'REJECTED') {
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#ef4444" stroke-width="3" stroke-linecap="round"><line x1="18" y1="6" x2="6" y2="18"/><line x1="6" y1="6" x2="18" y2="18"/></svg>
                      } @else {
                        <div class="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></div>
                      }
                    </div>
                    <!-- Details -->
                    <div class="flex-1">
                      <div class="flex items-center justify-between">
                        <div>
                          <div class="text-xs font-semibold text-slate-200">{{ entry.approval.approver }}</div>
                          <div class="text-[10px] text-slate-500">{{ entry.approval.role }}</div>
                        </div>
                        <div class="text-right">
                          <div class="text-[10px] font-bold px-2 py-0.5 rounded"
                               [ngClass]="entry.approval.status === 'APPROVED' ? 'bg-emerald-500/20 text-emerald-400' : entry.approval.status === 'REJECTED' ? 'bg-red-500/20 text-red-400' : 'bg-amber-500/20 text-amber-400'">
                            {{ entry.approval.status }}
                          </div>
                          @if (entry.approval.timestamp) {
                            <div class="text-[9px] text-slate-600 mt-0.5 font-mono">{{ formatDate(entry.approval.timestamp) }}</div>
                          }
                        </div>
                      </div>
                      @if (entry.approval.comments) {
                        <div class="text-[10px] text-slate-500 mt-1 italic">"{{ entry.approval.comments }}"</div>
                      }
                    </div>
                    <!-- Approve Button (only for PENDING) -->
                    @if (entry.approval.status === 'PENDING' && ds.selectedWell()!.status === 'PENDING_APPROVAL') {
                      <button
                        class="px-2 py-1 text-[10px] font-bold bg-emerald-600/30 hover:bg-emerald-600/60 text-emerald-400 border border-emerald-600/40 rounded transition-colors shrink-0"
                        (click)="approveLevel(entry.key)">
                        Approve
                      </button>
                    }
                  </div>
                }
              </div>
            </div>
          }

          <!-- ── OIL GAIN CALCULATION (TICKET_CREATED+) ─────────────── -->
          @if (ds.selectedWell()!.status !== 'CANDIDATE' && ds.selectedTicket()?.oilGainCalc) {
            <div class="bg-slate-900 rounded-xl border border-slate-700/40 overflow-hidden">
              <div class="px-4 py-3 border-b border-slate-700/40 flex items-center justify-between">
                <h3 class="text-xs font-semibold text-slate-300 flex items-center gap-2">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2" stroke-linecap="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/><polyline points="17 6 23 6 23 12"/></svg>
                  Incremental Oil Gain Analysis
                </h3>
                <span class="text-[10px] text-slate-500">60-Month Projection &#183; \${{ ds.selectedTicket()!.oilGainCalc.oilPrice }}/bbl</span>
              </div>
              <div class="p-4">

                <!-- Rate comparison bars -->
                <div class="mb-4 space-y-2.5">
                  <div>
                    <div class="flex justify-between text-[10px] mb-1">
                      <span class="text-slate-400">Current Production Rate</span>
                      <span class="text-slate-300 font-mono font-bold">{{ ds.selectedTicket()!.oilGainCalc.currentRate }} BOPD</span>
                    </div>
                    <div class="h-3 bg-slate-800 rounded-full overflow-hidden">
                      <div class="h-3 bg-slate-500 rounded-full transition-all duration-700"
                           [style.width.%]="(ds.selectedTicket()!.oilGainCalc.currentRate / ds.selectedTicket()!.oilGainCalc.expectedRate) * 100">
                      </div>
                    </div>
                  </div>
                  <div>
                    <div class="flex justify-between text-[10px] mb-1">
                      <span class="text-emerald-400 font-medium">Expected Post-WO Rate</span>
                      <span class="text-emerald-400 font-mono font-bold">{{ ds.selectedTicket()!.oilGainCalc.expectedRate }} BOPD</span>
                    </div>
                    <div class="h-3 bg-slate-800 rounded-full overflow-hidden">
                      <div class="h-3 bg-gradient-to-r from-emerald-700 to-emerald-400 rounded-full" style="width:100%"></div>
                    </div>
                  </div>
                  <div class="flex items-center gap-2 pt-1">
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="#10b981" stroke-width="2.5" stroke-linecap="round"><polyline points="23 6 13.5 15.5 8.5 10.5 1 18"/></svg>
                    <span class="text-xs font-bold text-emerald-400">Net Gain: +{{ ds.selectedTicket()!.oilGainCalc.netGain }} BOPD</span>
                  </div>
                </div>

                <!-- Economic Metrics -->
                <div class="grid grid-cols-2 gap-3">
                  <div class="bg-slate-800/60 rounded-lg p-3">
                    <div class="text-[10px] text-slate-400 mb-0.5">Total Incremental Volume</div>
                    <div class="text-sm font-bold text-slate-100 font-mono">{{ ds.selectedTicket()!.oilGainCalc.totalGainBbl | number:'1.0-0' }} BBL</div>
                    <div class="text-[9px] text-slate-500">Over {{ ds.selectedTicket()!.oilGainCalc.durationMonths }} months</div>
                  </div>
                  <div class="bg-slate-800/60 rounded-lg p-3">
                    <div class="text-[10px] text-slate-400 mb-0.5">Gross Revenue</div>
                    <div class="text-sm font-bold text-emerald-400 font-mono">{{ ds.selectedTicket()!.oilGainCalc.revenueUSD | currency:'USD':'symbol':'1.0-0' }}</div>
                    <div class="text-[9px] text-slate-500">at \${{ ds.selectedTicket()!.oilGainCalc.oilPrice }}/bbl</div>
                  </div>
                  <div class="bg-slate-800/60 rounded-lg p-3">
                    <div class="text-[10px] text-slate-400 mb-0.5">Job Cost</div>
                    <div class="text-sm font-bold text-slate-300 font-mono">{{ ds.selectedTicket()!.oilGainCalc.jobCostUSD | currency:'USD':'symbol':'1.0-0' }}</div>
                  </div>
                  <div class="bg-emerald-900/30 border border-emerald-700/30 rounded-lg p-3">
                    <div class="text-[10px] text-slate-400 mb-0.5">NPV (10% disc.)</div>
                    <div class="text-sm font-bold text-emerald-300 font-mono">{{ ds.selectedTicket()!.oilGainCalc.npvUSD | currency:'USD':'symbol':'1.0-0' }}</div>
                  </div>
                  <div class="bg-slate-800/60 rounded-lg p-3">
                    <div class="text-[10px] text-slate-400 mb-0.5">Payback Period</div>
                    <div class="text-sm font-bold text-amber-400 font-mono">{{ ds.selectedTicket()!.oilGainCalc.paybackMonths | number:'1.1-1' }} months</div>
                  </div>
                  <div class="bg-amber-900/20 border border-amber-700/30 rounded-lg p-3">
                    <div class="text-[10px] text-slate-400 mb-0.5">ROI</div>
                    <div class="text-sm font-bold text-amber-300 font-mono">{{ ds.selectedTicket()!.oilGainCalc.roiPercent | number:'1.0-0' }}%</div>
                  </div>
                </div>
              </div>
            </div>
          }

          <!-- ── RIG SCHEDULING (APPROVED or SCHEDULED) ─────────────── -->
          @if (['APPROVED','SCHEDULED'].includes(ds.selectedWell()!.status)) {
            <div class="bg-slate-900 rounded-xl border border-slate-700/40 overflow-hidden">
              <div class="px-4 py-3 border-b border-slate-700/40 flex items-center justify-between">
                <h3 class="text-xs font-semibold text-slate-300 flex items-center gap-2">
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a78bfa" stroke-width="2" stroke-linecap="round"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                  Rig Scheduling Queue
                </h3>
                <span class="text-[10px] text-slate-500">Drag to reorder priority</span>
              </div>
              <!-- Column Headers -->
              <div class="px-4 py-1.5 bg-slate-800/40 grid text-[9px] font-semibold text-slate-500 uppercase tracking-wide"
                   style="grid-template-columns:2rem 1fr 5rem 5rem 6rem 5rem">
                <div></div>
                <div>Well / Rig</div>
                <div class="text-right">Est. Gain</div>
                <div class="text-right">Duration</div>
                <div class="text-right">Mob. Dist.</div>
                <div class="text-right">Status</div>
              </div>
              <div class="divide-y divide-slate-800/80">
                @for (item of ds.scheduleItems(); track item.wellId; let i = $index) {
                  <div
                    class="px-4 py-2.5 grid items-center text-xs transition-all duration-150 cursor-grab active:cursor-grabbing"
                    style="grid-template-columns:2rem 1fr 5rem 5rem 6rem 5rem"
                    [ngClass]="dragOverIndex() === i ? 'ring-1 ring-amber-500/60 bg-amber-500/5' : 'hover:bg-slate-800/40'"
                    [class.opacity-40]="draggedIndex() === i"
                    draggable="true"
                    (dragstart)="onDragStart($event, i)"
                    (dragover)="onDragOver($event, i)"
                    (drop)="onDrop($event, i)"
                    (dragend)="onDragEnd()">
                    <!-- Drag Handle -->
                    <div class="text-slate-600 hover:text-slate-400">
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><line x1="8" y1="6" x2="21" y2="6"/><line x1="8" y1="12" x2="21" y2="12"/><line x1="8" y1="18" x2="21" y2="18"/><line x1="3" y1="6" x2="3.01" y2="6"/><line x1="3" y1="12" x2="3.01" y2="12"/><line x1="3" y1="18" x2="3.01" y2="18"/></svg>
                    </div>
                    <!-- Well + Rig -->
                    <div>
                      <div class="font-mono font-bold text-amber-400 text-xs">{{ item.wellId }}</div>
                      <div class="text-[10px] text-slate-500">{{ item.assignedRig }} · {{ item.field }}</div>
                    </div>
                    <!-- Gain -->
                    <div class="text-right font-mono text-emerald-400 font-semibold">+{{ item.estimatedGain }}</div>
                    <!-- Duration -->
                    <div class="text-right font-mono text-slate-300">{{ item.durationDays }}d</div>
                    <!-- Mob Distance -->
                    <div class="text-right font-mono text-slate-400">{{ item.mobilizationKm }} km</div>
                    <!-- Status -->
                    <div class="text-right">
                      <span class="text-[9px] font-bold px-1.5 py-0.5 rounded"
                            [ngClass]="item.status === 'SCHEDULED' ? 'bg-purple-500/20 text-purple-400' : 'bg-emerald-500/20 text-emerald-400'">
                        {{ item.status === 'SCHEDULED' ? 'SCHED' : 'APPRVD' }}
                      </span>
                    </div>
                  </div>
                }
              </div>
            </div>
          }

        </div> <!-- end animate-fade-in -->
      }
    </div>
  </div>
</div>
  `,
})
export class WorkoverTabComponent {
  readonly ds = inject(WellDataService);
  readonly activeFilter = signal<PriorityFilter>('ALL');
  readonly draggedIndex = signal<number | null>(null);
  readonly dragOverIndex = signal<number | null>(null);

  readonly steps = WORKFLOW_STEPS;
  readonly priorityFilters: PriorityFilter[] = ['ALL', 'HIGH', 'MEDIUM', 'LOW'];

  readonly filteredWells = computed(() => {
    const filter = this.activeFilter();
    return this.ds.wells().filter(w => filter === 'ALL' || w.priority === filter);
  });

  readonly approvalEntries = computed(() => {
    const ticket = this.ds.selectedTicket();
    if (!ticket) return [];
    return [
      { key: 'technical'  as const, approval: ticket.approvals.technical },
      { key: 'financial'  as const, approval: ticket.approvals.financial },
      { key: 'operations' as const, approval: ticket.approvals.operations },
    ];
  });

  setFilter(f: PriorityFilter) { this.activeFilter.set(f); }

  // ── Workflow step helpers ────────────────────────────────────────────────
  getStepForStatus(status: WellStatus): number {
    const map: Record<WellStatus, number> = {
      CANDIDATE: 1, TICKET_CREATED: 2, VALIDATED: 3,
      PENDING_APPROVAL: 4, APPROVED: 4, SCHEDULED: 5
    };
    return map[status] ?? 1;
  }

  getStepState(stepId: number): 'done' | 'active' | 'idle' {
    const well = this.ds.selectedWell();
    if (!well) return 'idle';
    const current = this.getStepForStatus(well.status);
    if (stepId < current) return 'done';
    if (stepId === current) return 'active';
    return 'idle';
  }

  getStepNodeClass(stepId: number): string {
    const state = this.getStepState(stepId);
    if (state === 'done')   return 'bg-emerald-500/20 border-emerald-500 text-emerald-400';
    if (state === 'active') return 'bg-amber-500/20 border-amber-500 text-amber-400 shadow-lg shadow-amber-500/20';
    return 'bg-slate-800 border-slate-600 text-slate-500';
  }

  // ── Chip / Pill helpers ──────────────────────────────────────────────────
  getPriorityChip(p: string): string {
    const map: Record<string, string> = {
      HIGH:   'bg-red-500/20 text-red-400 border border-red-500/30',
      MEDIUM: 'bg-amber-500/20 text-amber-400 border border-amber-500/30',
      LOW:    'bg-slate-600/50 text-slate-400 border border-slate-600',
    };
    return map[p] ?? '';
  }

  getStatusPill(s: WellStatus): string {
    const map: Record<WellStatus, string> = {
      CANDIDATE:        'bg-slate-700 text-slate-300',
      TICKET_CREATED:   'bg-blue-500/20 text-blue-400',
      VALIDATED:        'bg-cyan-500/20 text-cyan-400',
      PENDING_APPROVAL: 'bg-amber-500/20 text-amber-400',
      APPROVED:         'bg-emerald-500/20 text-emerald-400',
      SCHEDULED:        'bg-purple-500/20 text-purple-400',
    };
    return map[s] ?? '';
  }

  statusLabel(s: WellStatus): string {
    const map: Record<WellStatus, string> = {
      CANDIDATE:        'Candidate',
      TICKET_CREATED:   'Ticket Created',
      VALIDATED:        'Validated',
      PENDING_APPROVAL: 'Pending Appr.',
      APPROVED:         'Approved',
      SCHEDULED:        'Scheduled',
    };
    return map[s] ?? s;
  }

  formatDate(iso: string): string {
    return new Date(iso).toLocaleDateString('en-GB', { day:'2-digit', month:'short', year:'numeric' });
  }

  // ── Actions ──────────────────────────────────────────────────────────────
  createTicket() {
    const w = this.ds.selectedWell();
    if (w) this.ds.createTicket(w.id);
  }
  validateTicket() {
    const w = this.ds.selectedWell();
    if (w) this.ds.validateTicket(w.id);
  }
  submitForApproval() {
    const w = this.ds.selectedWell();
    if (w) this.ds.submitForApproval(w.id);
  }
  approveLevel(level: 'technical' | 'financial' | 'operations') {
    const w = this.ds.selectedWell();
    if (w) this.ds.approveLevel(w.id, level);
  }
  scheduleRig() {
    const w = this.ds.selectedWell();
    if (w) this.ds.scheduleRig(w.id);
  }

  // ── Drag-and-drop ────────────────────────────────────────────────────────
  onDragStart(e: DragEvent, i: number) {
    this.draggedIndex.set(i);
    if (e.dataTransfer) e.dataTransfer.effectAllowed = 'move';
  }
  onDragOver(e: DragEvent, i: number) {
    e.preventDefault();
    this.dragOverIndex.set(i);
  }
  onDrop(e: DragEvent, toIdx: number) {
    e.preventDefault();
    const fromIdx = this.draggedIndex();
    if (fromIdx !== null && fromIdx !== toIdx) {
      this.ds.reorderSchedule(fromIdx, toIdx);
    }
    this.draggedIndex.set(null);
    this.dragOverIndex.set(null);
  }
  onDragEnd() {
    this.draggedIndex.set(null);
    this.dragOverIndex.set(null);
  }
}
