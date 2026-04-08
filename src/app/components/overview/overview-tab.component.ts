import { Component, computed, inject, Input } from '@angular/core';
import { CommonModule } from '@angular/common';
import { WellDataService } from '../../services/well-data.service';
import { CandidateWell, DrillProject, WellStatus, Region, OperatorType } from '../../models/well.model';

// ─── Rig configuration ────────────────────────────────────────────────────────
interface RigConfig {
  name: string;
  region: Region;
  operatorType: OperatorType;
  formation: string;
  rigStatus: 'active' | 'idle' | 'maintenance';
  maintenanceNote?: string;
}

const RIGS_CONFIG: RigConfig[] = [
  { name:'Arabian Rig-1',  region:'KW',  operatorType:'NOC', formation:'Burgan',      rigStatus:'active' },
  { name:'Arabian Rig-2',  region:'SA',  operatorType:'NOC', formation:'Minagish',     rigStatus:'active' },
  { name:'Desert Star I',  region:'UAE', operatorType:'IOC', formation:'Mauddud',      rigStatus:'active' },
  { name:'Desert Star II', region:'QTR', operatorType:'NOC', formation:'Zubair',       rigStatus:'active' },
  { name:'Kuwait Pride',   region:'OMN', operatorType:'IOC', formation:'Wara',         rigStatus:'active' },
  { name:'Al-Burgan I',    region:'ALG', operatorType:'IOC', formation:'Ratawi',       rigStatus:'active' },
  { name:'Al-Ahmadi II',   region:'EGY', operatorType:'NOC', formation:'Marrat',       rigStatus:'idle' },
  { name:'Mubarak Rig',    region:'IRQ', operatorType:'IOC', formation:'Maintenance',  rigStatus:'maintenance', maintenanceNote:'Scheduled maintenance until Apr 20' },
];

// ─── Computed interfaces ───────────────────────────────────────────────────────
export interface RigJob {
  ticketId: string;
  wellId: string;
  jobType: string;
  region: Region;
  operatorType: OperatorType;
  durationDays: number;
  gainBOPD: number;
  status: WellStatus;
  rankScore: number;
  rankGrade: 'S' | 'A' | 'B' | 'C';
  isCandidate: boolean;
}

export interface RigRow extends RigConfig {
  jobs: RigJob[];
}

export interface GanttRow {
  id: string;
  wellId: string;
  contractor: string;
  region: Region;
  operatorType: OperatorType;
  projectType: string;
  depthFt: number;
  status: string;
  category: string;
  targetBOPD: number;
  actualBOPD: number;
  ganttLeft: number;
  ganttWidth: number;
  barColor: string;
}

// ─── Ranking utilities ─────────────────────────────────────────────────────────
const MAX_GAIN    = 680;
const MAX_DECLINE = 25.3;

function rankScore(w: CandidateWell): number {
  const gainScore     = (w.estimatedGain / MAX_GAIN) * 50;
  const priorityScore = w.priority === 'HIGH' ? 30 : w.priority === 'MEDIUM' ? 18 : 8;
  const urgencyScore  = (w.declineRate / MAX_DECLINE) * 15;
  const ageBonus      = (2024 - parseInt(w.lastWorkover.substring(0, 4))) > 2 ? 5 : 0;
  return Math.min(99, Math.round(gainScore + priorityScore + urgencyScore + ageBonus));
}

function rankGrade(score: number): 'S' | 'A' | 'B' | 'C' {
  if (score >= 88) return 'S';
  if (score >= 74) return 'A';
  if (score >= 58) return 'B';
  return 'C';
}

// ─── Gantt helpers ─────────────────────────────────────────────────────────────
const GANTT_START_MS = new Date('2024-01-01').getTime();
const GANTT_END_MS   = new Date('2024-09-01').getTime();
const GANTT_RANGE_MS = GANTT_END_MS - GANTT_START_MS;

function ganttPos(startDate: string, endDate: string): { left: number; width: number } {
  const s   = new Date(startDate).getTime();
  const e   = new Date(endDate).getTime();
  const l   = Math.max(0, (s - GANTT_START_MS) / GANTT_RANGE_MS * 100);
  const r   = Math.min(100, (e - GANTT_START_MS) / GANTT_RANGE_MS * 100);
  return { left: l, width: Math.max(4, r - l) };
}

function drillBarColor(p: DrillProject): string {
  if (p.status === 'COMPLETED')   return 'from-slate-700/70 to-slate-600/60 border-slate-600/40';
  if (p.status === 'PLANNING')    return 'from-purple-700/70 to-purple-600/60 border-purple-500/40';
  if (p.category === '2PP')       return 'from-amber-700/70 to-amber-600/60 border-amber-500/40';
  return 'from-blue-700/80 to-blue-500/70 border-blue-500/50';
}

function drillTextColor(p: DrillProject): string {
  if (p.status === 'COMPLETED') return 'text-slate-400';
  if (p.status === 'PLANNING')  return 'text-purple-200';
  if (p.category === '2PP')     return 'text-amber-200';
  return 'text-blue-100';
}

// ─── Component ─────────────────────────────────────────────────────────────────
@Component({
  selector: 'app-overview-tab',
  standalone: true,
  imports: [CommonModule],
  template: `
<div class="flex flex-col h-full overflow-hidden" [class]="light ? 'bg-slate-50 text-slate-900' : 'bg-slate-950 text-slate-100'">

  <!-- ══ TOP: Workover Rig Board ══════════════════════════════════════════════ -->
  <div class="flex flex-col overflow-hidden" style="height:52%">

    <!-- Section header -->
    <div class="flex items-center justify-between px-4 py-2 border-b shrink-0"
         [class]="light ? 'bg-white border-slate-200' : 'bg-slate-900/60 border-slate-700/40'">
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-amber-400 animate-pulse"></div>
        <span class="text-xs font-bold uppercase tracking-wider"
              [class]="light ? 'text-slate-700' : 'text-slate-200'">Workover Program — Rig Board</span>
        <span class="text-[10px] px-2 py-0.5 rounded-full font-semibold"
              [class]="light ? 'bg-amber-100 text-amber-700 border border-amber-300' : 'bg-amber-500/15 text-amber-400 border border-amber-500/25'">
          {{ rigBoard().length }} Rigs
        </span>
      </div>
      <div class="flex items-center gap-3 text-[9px]" [class]="light ? 'text-slate-500' : 'text-slate-500'">
        <span class="flex items-center gap-1">
          <span class="text-[8px] font-bold mono" [class]="light ? 'text-amber-600' : 'text-amber-300'">S/A/B/C</span>
          Rank Score
        </span>
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded bg-emerald-500/70 inline-block"></span>Approved</span>
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded bg-blue-500/70 inline-block"></span>Validated</span>
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded bg-purple-500/70 inline-block"></span>Pending</span>
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded bg-orange-500/70 inline-block"></span>Scheduled</span>
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded inline-block"
              [class]="light ? 'bg-slate-300' : 'bg-slate-600'"></span>Candidate</span>
      </div>
    </div>

    <!-- Rig table -->
    <div class="flex-1 overflow-auto">
      <table class="w-full border-collapse" style="min-width:960px">
        <thead>
          <tr class="sticky top-0 z-10"
              [class]="light ? 'bg-slate-100 border-b border-slate-200' : 'bg-slate-900/80'">
            <th class="w-40 text-left px-4 py-2 text-[10px] font-semibold uppercase tracking-wider border-r"
                [class]="light ? 'text-slate-500 border-slate-200' : 'text-slate-400 border-slate-700/50'">Rig · Region</th>
            <th class="text-left px-4 py-2 text-[10px] font-semibold uppercase tracking-wider"
                [class]="light ? 'text-slate-500' : 'text-slate-400'">
              Workover Jobs
              <span class="font-normal normal-case ml-2" [class]="light ? 'text-slate-400' : 'text-slate-600'">
                rank = oil gain × priority × urgency
              </span>
            </th>
          </tr>
        </thead>
        <tbody>
          @for (rig of rigBoard(); track rig.name) {
            <tr class="border-b transition-colors"
                [class]="light ? 'border-slate-200 hover:bg-slate-50' : 'border-slate-800/60 hover:bg-slate-800/10'">

              <!-- Rig cell -->
              <td class="px-4 py-3 border-r align-top"
                  [class]="light ? 'border-slate-200' : 'border-slate-700/50'">
                <div class="flex items-start gap-2">
                  <div class="w-2 h-2 rounded-full mt-1 shrink-0"
                       [class]="rig.rigStatus==='active' ? 'bg-emerald-400 animate-pulse'
                               : rig.rigStatus==='idle'  ? 'bg-slate-500'
                               : 'bg-red-500'"></div>
                  <div>
                    <div class="text-xs font-bold" [class]="light ? 'text-slate-800' : 'text-slate-200'">{{ rig.name }}</div>
                    <div class="text-[10px] mt-0.5" [class]="light ? 'text-slate-500' : 'text-slate-500'">
                      {{ rig.region }} · {{ rig.operatorType }} · {{ rig.formation }}
                    </div>
                  </div>
                </div>
              </td>

              <!-- Jobs cell -->
              <td class="px-3 py-2.5 align-top">
                @if (rig.rigStatus === 'maintenance') {
                  <div class="flex items-center gap-2 text-[10px] italic"
                       [class]="light ? 'text-slate-400' : 'text-slate-600'">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <path d="M12 20h9"/><path d="M16.5 3.5a2.121 2.121 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z"/>
                    </svg>
                    {{ rig.maintenanceNote }}
                  </div>
                } @else if (rig.jobs.length === 0) {
                  <div class="flex items-center gap-2 text-[10px] italic"
                       [class]="light ? 'text-slate-400' : 'text-slate-600'">
                    <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                      <circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="12"/><line x1="12" y1="16" x2="12.01" y2="16"/>
                    </svg>
                    No active assignment — available for scheduling
                  </div>
                } @else {
                  <div class="flex gap-2 flex-wrap">
                    @for (job of rig.jobs; track job.ticketId) {
                      <div class="flex gap-2 rounded-xl p-2.5 cursor-grab w-52 transition-all duration-150 hover:-translate-y-0.5 hover:shadow-lg"
                           [class]="jobCardClass(job, light)">
                        <!-- colored left bar -->
                        <div class="w-1 rounded-full shrink-0 self-stretch" [class]="jobBarColor(job)"></div>
                        <div class="flex-1 min-w-0">
                          <!-- header row: ticket ID + rank badge -->
                          <div class="flex items-center justify-between mb-0.5">
                            <span class="text-[11px] font-bold mono" [class]="jobIdColor(job)">{{ job.ticketId }}</span>
                            <span class="text-[9px] font-bold px-1.5 py-0.5 rounded-md mono" [class]="rankBadgeClass(job.rankGrade)">
                              {{ job.rankGrade }} · {{ job.rankScore }}
                            </span>
                          </div>
                          <!-- well + job type -->
                          <div class="text-[10px] font-medium truncate" [class]="light ? 'text-slate-700' : 'text-slate-300'">
                            {{ job.wellId }} · {{ job.jobType | slice:0:22 }}{{ job.jobType.length > 22 ? '…' : '' }}
                          </div>
                          <!-- region -->
                          <div class="text-[9px] truncate" [class]="light ? 'text-slate-500' : 'text-slate-500'">
                            {{ job.region }} · {{ job.operatorType }}
                          </div>
                          <!-- footer: duration + gain + status badge -->
                          <div class="flex items-center gap-2 mt-1">
                            <span class="text-[9px]" [class]="light ? 'text-slate-500' : 'text-slate-500'">{{ job.durationDays }}d</span>
                            <span class="text-[9px] font-bold" [class]="gainColor(job)">+{{ job.gainBOPD }} BOPD</span>
                            <span class="text-[9px] px-1 rounded font-medium" [class]="statusBadgeClass(job.status, light)">
                              {{ statusLabel(job.status) }}
                            </span>
                          </div>
                        </div>
                      </div>
                    }
                  </div>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  </div>

  <!-- ══ BOTTOM: Drill Plan Gantt ═════════════════════════════════════════════ -->
  <div class="flex flex-col flex-1 min-h-0 overflow-hidden border-t"
       [class]="light ? 'border-slate-200' : 'border-slate-700/50'">

    <!-- Section header -->
    <div class="flex items-center justify-between px-4 py-2 border-b shrink-0"
         [class]="light ? 'bg-white border-slate-200' : 'bg-slate-900/60 border-slate-700/40'">
      <div class="flex items-center gap-2">
        <div class="w-2 h-2 rounded-full bg-blue-400"></div>
        <span class="text-xs font-bold uppercase tracking-wider"
              [class]="light ? 'text-slate-700' : 'text-slate-200'">PDDP / 2PP — Drill Plan Timeline</span>
        <span class="text-[10px] px-2 py-0.5 rounded-full font-semibold"
              [class]="light ? 'bg-blue-100 text-blue-700 border border-blue-300' : 'bg-blue-500/15 text-blue-400 border border-blue-500/25'">
          {{ ganttRows().length }} Projects
        </span>
      </div>
      <div class="flex items-center gap-3 text-[9px]" [class]="light ? 'text-slate-500' : 'text-slate-500'">
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded bg-blue-500/70 inline-block"></span>PDDP In Progress</span>
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded bg-amber-500/70 inline-block"></span>2PP Active</span>
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded bg-purple-500/70 inline-block"></span>Planning</span>
        <span class="flex items-center gap-1"><span class="w-2 h-2 rounded inline-block"
              [class]="light ? 'bg-slate-400' : 'bg-slate-600'"></span>Completed</span>
      </div>
    </div>

    <!-- Gantt body -->
    <div class="flex-1 overflow-auto">
      <table class="w-full border-collapse" style="min-width:960px">
        <thead>
          <tr class="sticky top-0 z-10"
              [class]="light ? 'bg-slate-100 border-b border-slate-200' : 'bg-slate-900/80'">
            <th class="w-40 text-left px-4 py-2 text-[10px] font-semibold uppercase tracking-wider border-r"
                [class]="light ? 'text-slate-500 border-slate-200' : 'text-slate-400 border-slate-700/50'">Rig / Asset</th>
            <th class="text-left px-0 py-0">
              <!-- Month headers -->
              <div class="grid text-[9px] uppercase tracking-wider" style="grid-template-columns:repeat(8,1fr)"
                   [class]="light ? 'text-slate-500' : 'text-slate-500'">
                @for (m of months; track m) {
                  <div class="px-2 py-2 border-r"
                       [class]="light ? 'border-slate-200' : 'border-slate-800/60'">{{ m }}</div>
                }
              </div>
            </th>
            <th class="w-24 text-left px-3 py-2 text-[10px] font-semibold uppercase tracking-wider"
                [class]="light ? 'text-slate-500' : 'text-slate-400'">BOPD</th>
          </tr>
        </thead>
        <tbody>
          @for (row of ganttRows(); track row.id) {
            <tr class="border-b transition-colors"
                [class]="light ? 'border-slate-200 hover:bg-slate-50' : 'border-slate-800/60 hover:bg-slate-800/10'">

              <!-- Project info -->
              <td class="px-4 py-2.5 border-r align-middle"
                  [class]="light ? 'border-slate-200' : 'border-slate-700/50'">
                <div class="text-xs font-semibold" [class]="row.status==='COMPLETED' ? (light ? 'text-slate-400' : 'text-slate-400') : (light ? 'text-slate-800' : 'text-slate-200')">
                  {{ row.contractor }}
                </div>
                <div class="text-[10px] mono font-medium"
                     [class]="row.category==='2PP' ? (light ? 'text-amber-600' : 'text-amber-400')
                             : row.status==='PLANNING' ? (light ? 'text-purple-600' : 'text-purple-400')
                             : row.status==='COMPLETED' ? (light ? 'text-slate-500' : 'text-slate-500')
                             : (light ? 'text-blue-600' : 'text-blue-400')">
                  {{ row.id }}
                </div>
                <div class="text-[9px]" [class]="light ? 'text-slate-500' : 'text-slate-500'">
                  {{ row.wellId }} · {{ row.region }} · {{ row.operatorType }}
                </div>
              </td>

              <!-- Gantt bar -->
              <td class="py-2.5 px-0 relative" style="height:52px">
                <div class="relative w-full h-full">
                  <!-- background grid lines -->
                  <div class="absolute inset-0 gantt-grid-bg pointer-events-none"
                       [class]="light ? 'opacity-30' : 'opacity-100'"></div>
                  <!-- bar -->
                  @if (row.ganttWidth > 0) {
                    <div class="absolute top-2 bottom-2 rounded-md bg-gradient-to-r border flex items-center px-2 overflow-hidden"
                         [class]="row.barColor"
                         [style.left.%]="row.ganttLeft"
                         [style.width.%]="row.ganttWidth">
                      <span class="text-[10px] font-semibold truncate" [class]="ganttTextColor(row)">
                        {{ row.projectType }} · {{ row.depthFt | number }} ft · {{ row.region }}
                        @if (row.category === '2PP') { <span> · 2PP</span> }
                      </span>
                    </div>
                  } @else {
                    <div class="absolute inset-2 flex items-center px-2">
                      <span class="text-[10px] italic" [class]="light ? 'text-slate-400' : 'text-slate-600'">
                        Completed before this window
                      </span>
                    </div>
                  }
                </div>
              </td>

              <!-- BOPD -->
              <td class="px-3 py-2.5 align-middle">
                <div class="text-sm font-bold mono"
                     [class]="row.status==='COMPLETED' ? 'text-emerald-400'
                             : row.category==='2PP' ? 'text-amber-400'
                             : row.status==='PLANNING' ? 'text-purple-400'
                             : 'text-blue-400'">
                  {{ row.targetBOPD | number }}
                </div>
                @if (row.status === 'COMPLETED') {
                  <div class="text-[9px] text-emerald-600">✓ {{ row.actualBOPD | number }} act.</div>
                } @else if (row.actualBOPD > 0) {
                  <div class="text-[9px]" [class]="light ? 'text-slate-500' : 'text-slate-500'">
                    {{ (row.actualBOPD / row.targetBOPD * 100) | number:'1.0-0' }}% actual
                  </div>
                } @else {
                  <div class="text-[9px]" [class]="light ? 'text-slate-400' : 'text-slate-600'">Planning</div>
                }
              </td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  </div>
</div>
  `,
  styles: [`
    .gantt-grid-bg {
      background-image: repeating-linear-gradient(
        90deg,
        transparent,
        transparent calc(12.5% - 1px),
        rgba(51,65,85,0.35) calc(12.5% - 1px),
        rgba(51,65,85,0.35) 12.5%
      );
    }
  `],
})
export class OverviewTabComponent {
  @Input() light = false;

  readonly ds = inject(WellDataService);

  readonly months = ['Jan 24', 'Feb 24', 'Mar 24', 'Apr 24', 'May 24', 'Jun 24', 'Jul 24', 'Aug 24+'];

  // ── Rig Board ──────────────────────────────────────────────────────────────
  readonly rigBoard = computed<RigRow[]>(() => {
    const wells   = this.ds.wells();
    const tickets = this.ds.tickets();
    const usedIds = new Set(tickets.map(t => t.wellId));

    return RIGS_CONFIG.map(rig => {
      // tickets assigned to this rig
      const jobs: RigJob[] = tickets
        .filter(t => t.assignedRig === rig.name)
        .map(t => {
          const w     = wells.find(x => x.wellId === t.wellId);
          const score = w ? rankScore(w) : 65;
          return {
            ticketId:    t.ticketId,
            wellId:      t.wellId,
            jobType:     t.workoverType,
            region:      w?.region      ?? rig.region,
            operatorType:w?.operatorType ?? rig.operatorType,
            durationDays:t.estimatedDurationDays,
            gainBOPD:    w?.estimatedGain ?? 0,
            status:      w?.status        ?? 'CANDIDATE',
            rankScore:   score,
            rankGrade:   rankGrade(score),
            isCandidate: false,
          };
        });

      // fill idle rigs with top candidates (up to 2 total jobs shown)
      if (rig.rigStatus !== 'maintenance' && jobs.length < 2) {
        const candidates = wells
          .filter(w => w.status === 'CANDIDATE' && !usedIds.has(w.wellId))
          .sort((a, b) => rankScore(b) - rankScore(a))
          .slice(0, 2 - jobs.length);

        candidates.forEach(w => {
          usedIds.add(w.wellId);
          const score = rankScore(w);
          jobs.push({
            ticketId:     'WO-CAND',
            wellId:       w.wellId,
            jobType:      w.flaggedReason.split('\u2013')[0].split('\u2014')[0].trim(),
            region:       w.region,
            operatorType: w.operatorType,
            durationDays: Math.max(4, Math.ceil(w.depth / 900)),
            gainBOPD:     w.estimatedGain,
            status:       w.status,
            rankScore:    score,
            rankGrade:    rankGrade(score),
            isCandidate:  true,
          });
        });
      }

      return { ...rig, jobs };
    });
  });

  // ── Gantt Rows ─────────────────────────────────────────────────────────────
  readonly ganttRows = computed<GanttRow[]>(() =>
    this.ds.drillProjects().map(p => {
      const pos = ganttPos(p.startDate, p.endDate);
      return {
        id:           p.id,
        wellId:       p.wellId,
        contractor:   p.contractor,
        region:       p.region,
        operatorType: p.operatorType,
        projectType:  p.projectType.replace('_', ' '),
        depthFt:      p.depthFt,
        status:       p.status,
        category:     p.category,
        targetBOPD:   p.productionTargetBOPD,
        actualBOPD:   p.actualProductionBOPD,
        ganttLeft:    pos.left,
        ganttWidth:   pos.width,
        barColor:     drillBarColor(p),
      };
    })
  );

  // ── Style helpers ──────────────────────────────────────────────────────────
  jobCardClass(j: RigJob, light: boolean): string {
    if (light) {
      const map: Record<WellStatus, string> = {
        APPROVED:         'bg-emerald-50 border border-emerald-300',
        VALIDATED:        'bg-blue-50 border border-blue-300',
        PENDING_APPROVAL: 'bg-purple-50 border border-purple-300',
        SCHEDULED:        'bg-orange-50 border border-orange-300',
        TICKET_CREATED:   'bg-cyan-50 border border-cyan-300',
        CANDIDATE:        'bg-slate-100 border border-slate-300',
      };
      return map[j.status] ?? 'bg-slate-100 border border-slate-300';
    }
    const map: Record<WellStatus, string> = {
      APPROVED:         'bg-emerald-900/30 border border-emerald-700/40',
      VALIDATED:        'bg-blue-900/25 border border-blue-700/40',
      PENDING_APPROVAL: 'bg-purple-900/25 border border-purple-700/40',
      SCHEDULED:        'bg-orange-900/25 border border-orange-700/40',
      TICKET_CREATED:   'bg-cyan-900/25 border border-cyan-700/40',
      CANDIDATE:        'bg-slate-800/40 border border-slate-700/50',
    };
    return map[j.status] ?? 'bg-slate-800/40 border border-slate-700/50';
  }

  jobBarColor(j: RigJob): string {
    const map: Record<WellStatus, string> = {
      APPROVED:         'bg-emerald-400',
      VALIDATED:        'bg-blue-400',
      PENDING_APPROVAL: 'bg-purple-400',
      SCHEDULED:        'bg-orange-400',
      TICKET_CREATED:   'bg-cyan-400',
      CANDIDATE:        'bg-slate-500',
    };
    return map[j.status] ?? 'bg-slate-500';
  }

  jobIdColor(j: RigJob): string {
    const map: Record<WellStatus, string> = {
      APPROVED:         'text-emerald-300',
      VALIDATED:        'text-blue-300',
      PENDING_APPROVAL: 'text-purple-300',
      SCHEDULED:        'text-orange-300',
      TICKET_CREATED:   'text-cyan-300',
      CANDIDATE:        'text-slate-300',
    };
    return map[j.status] ?? 'text-slate-300';
  }

  gainColor(j: RigJob): string {
    const map: Record<WellStatus, string> = {
      APPROVED:         'text-emerald-400',
      VALIDATED:        'text-blue-400',
      PENDING_APPROVAL: 'text-purple-400',
      SCHEDULED:        'text-orange-400',
      TICKET_CREATED:   'text-cyan-400',
      CANDIDATE:        'text-slate-400',
    };
    return map[j.status] ?? 'text-slate-400';
  }

  rankBadgeClass(g: 'S' | 'A' | 'B' | 'C'): string {
    const map = {
      S: 'bg-amber-900/60 text-amber-200 border border-amber-600/50',
      A: 'bg-blue-900/60 text-blue-200 border border-blue-600/50',
      B: 'bg-emerald-900/60 text-emerald-200 border border-emerald-600/50',
      C: 'bg-purple-900/60 text-purple-200 border border-purple-600/50',
    };
    return map[g];
  }

  statusBadgeClass(s: WellStatus, light: boolean): string {
    if (light) {
      const map: Record<WellStatus, string> = {
        APPROVED:         'bg-emerald-100 text-emerald-700 border border-emerald-300',
        VALIDATED:        'bg-blue-100 text-blue-700 border border-blue-300',
        PENDING_APPROVAL: 'bg-purple-100 text-purple-700 border border-purple-300',
        SCHEDULED:        'bg-orange-100 text-orange-700 border border-orange-300',
        TICKET_CREATED:   'bg-cyan-100 text-cyan-700 border border-cyan-300',
        CANDIDATE:        'bg-slate-100 text-slate-600 border border-slate-300',
      };
      return map[s] ?? 'bg-slate-100 text-slate-600';
    }
    const map: Record<WellStatus, string> = {
      APPROVED:         'bg-emerald-900/50 text-emerald-400 border border-emerald-700/30',
      VALIDATED:        'bg-blue-900/50 text-blue-400 border border-blue-700/30',
      PENDING_APPROVAL: 'bg-purple-900/50 text-purple-400 border border-purple-700/30',
      SCHEDULED:        'bg-orange-900/50 text-orange-400 border border-orange-700/30',
      TICKET_CREATED:   'bg-cyan-900/50 text-cyan-400 border border-cyan-700/30',
      CANDIDATE:        'bg-slate-700/60 text-slate-400 border border-slate-600/40',
    };
    return map[s] ?? 'bg-slate-700/60 text-slate-400';
  }

  statusLabel(s: WellStatus): string {
    const map: Record<WellStatus, string> = {
      APPROVED:         'APPROVED',
      VALIDATED:        'VALIDATED',
      PENDING_APPROVAL: 'PENDING',
      SCHEDULED:        'SCHEDULED',
      TICKET_CREATED:   'CREATED',
      CANDIDATE:        'CANDIDATE',
    };
    return map[s] ?? s;
  }

  ganttTextColor(row: GanttRow): string {
    if (row.status === 'COMPLETED') return 'text-slate-400';
    if (row.status === 'PLANNING')  return 'text-purple-200';
    if (row.category === '2PP')     return 'text-amber-200';
    return 'text-blue-100';
  }
}
