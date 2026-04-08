import { Injectable, signal, computed } from '@angular/core';
import {
  CandidateWell, WorkoverTicket, DrillProject, ScheduleItem,
  OilGainCalc, ValidationBadge, WellStatus
} from '../models/well.model';

// ─── Static Mock Data ─────────────────────────────────────────────────────────

const RIGS = [
  'Arabian Rig-1', 'Arabian Rig-2', 'Desert Star I', 'Desert Star II',
  'Kuwait Pride', 'Al-Burgan I', 'Al-Ahmadi II', 'Mubarak Rig'
];

const WELLS_DATA: CandidateWell[] = [
  { id:'w1',  wellId:'KW-1045', field:'Burgan',     formationType:'Wara',             currentRate:180, estimatedGain:420, declineRate:12.5, lastWorkover:'2022-03-15', priority:'HIGH',   flaggedReason:'ESP Motor Failure – Production declined 58% over 90 days',               status:'CANDIDATE',        pumpType:'ESP', depth:5820, waterCut:45, region:'KW',  operatorType:'NOC' },
  { id:'w2',  wellId:'KW-1078', field:'Minagish',   formationType:'Minagish Oolite',   currentRate:95,  estimatedGain:310, declineRate:18.2, lastWorkover:'2021-11-20', priority:'HIGH',   flaggedReason:'Severe Scale Build-up – Tubing restriction detected via PLT',            status:'CANDIDATE',        pumpType:'SRP', depth:4210, waterCut:62, region:'SA',  operatorType:'NOC' },
  { id:'w3',  wellId:'KW-1103', field:'Raudhatain', formationType:'Ratawi',            currentRate:340, estimatedGain:580, declineRate:8.7,  lastWorkover:'2023-01-10', priority:'HIGH',   flaggedReason:'Gas Lift Valve Failure – Unloading inefficiency confirmed',              status:'TICKET_CREATED',   pumpType:'GL',  depth:6340, waterCut:28, region:'IRQ', operatorType:'NOC' },
  { id:'w4',  wellId:'KW-1156', field:'Burgan',     formationType:'Burgan Sand',       currentRate:220, estimatedGain:380, declineRate:10.1, lastWorkover:'2022-08-05', priority:'MEDIUM', flaggedReason:'Sand Production – ESP vibration above 0.8g threshold',                  status:'VALIDATED',        pumpType:'ESP', depth:5450, waterCut:38, region:'KW',  operatorType:'NOC' },
  { id:'w5',  wellId:'KW-1189', field:'Umm Gudair', formationType:'Mauddud',           currentRate:115, estimatedGain:280, declineRate:15.4, lastWorkover:'2021-07-12', priority:'MEDIUM', flaggedReason:'PCP Stator Wear – High amp draw, thermal runaway risk',                status:'PENDING_APPROVAL', pumpType:'PCP', depth:3870, waterCut:71, region:'UAE', operatorType:'IOC' },
  { id:'w6',  wellId:'KW-1212', field:'Sabriyah',   formationType:'Zubair A',          currentRate:450, estimatedGain:680, declineRate:6.3,  lastWorkover:'2023-05-20', priority:'HIGH',   flaggedReason:'New Zone Opportunity – Zubair A perforation shows 230 BOPD potential',  status:'APPROVED',         pumpType:'ESP', depth:7120, waterCut:22, region:'QTR', operatorType:'NOC' },
  { id:'w7',  wellId:'KW-1245', field:'Burgan',     formationType:'Wara',              currentRate:78,  estimatedGain:250, declineRate:22.1, lastWorkover:'2020-12-08', priority:'LOW',    flaggedReason:'Gas Lift High GOR – Injection valve optimization required',             status:'SCHEDULED',        pumpType:'GL',  depth:5100, waterCut:83, region:'KW',  operatorType:'NOC' },
  { id:'w8',  wellId:'KW-1267', field:'Abdali',     formationType:'Marrat',            currentRate:55,  estimatedGain:180, declineRate:14.9, lastWorkover:'2021-04-17', priority:'LOW',    flaggedReason:'SRP Rod Parting – Low pump fillage, fluid level rising',                status:'CANDIDATE',        pumpType:'SRP', depth:3200, waterCut:68, region:'EGY', operatorType:'NOC' },
  { id:'w9',  wellId:'KW-1289', field:'Minagish',   formationType:'Minagish Oolite',   currentRate:290, estimatedGain:490, declineRate:9.8,  lastWorkover:'2022-10-30', priority:'MEDIUM', flaggedReason:'ESP Downthrust Issue – Motor temperature alarm at 180°C',              status:'CANDIDATE',        pumpType:'ESP', depth:4680, waterCut:34, region:'OMN', operatorType:'IOC' },
  { id:'w10', wellId:'KW-1301', field:'Raudhatain', formationType:'Ratawi',            currentRate:180, estimatedGain:350, declineRate:11.2, lastWorkover:'2022-06-14', priority:'MEDIUM', flaggedReason:'Gas Lift Unloading Valve Failure – Lost production zone',              status:'CANDIDATE',        pumpType:'GL',  depth:6100, waterCut:41, region:'IRQ', operatorType:'NOC' },
  { id:'w11', wellId:'KW-1323', field:'Burgan',     formationType:'Burgan Sand',       currentRate:65,  estimatedGain:320, declineRate:25.3, lastWorkover:'2020-03-22', priority:'HIGH',   flaggedReason:'ESP Near End-of-Life – 6-year runtime, severe decline curve',          status:'CANDIDATE',        pumpType:'ESP', depth:5680, waterCut:78, region:'ALG', operatorType:'IOC' },
  { id:'w12', wellId:'KW-1345', field:'Bahra',      formationType:'Ratawi',            currentRate:120, estimatedGain:260, declineRate:13.6, lastWorkover:'2022-02-28', priority:'MEDIUM', flaggedReason:'SRP Tubing Leak – Corrosion detected via pressure test',               status:'CANDIDATE',        pumpType:'SRP', depth:3650, waterCut:55, region:'EGY', operatorType:'NOC' },
  { id:'w13', wellId:'KW-1367', field:'Sabriyah',   formationType:'Zubair',            currentRate:85,  estimatedGain:230, declineRate:16.8, lastWorkover:'2021-09-05', priority:'LOW',    flaggedReason:'PCP High Torque – Worn stator confirmed by dynamometer',               status:'CANDIDATE',        pumpType:'PCP', depth:7320, waterCut:69, region:'QTR', operatorType:'NOC' },
  { id:'w14', wellId:'KW-1389', field:'Burgan',     formationType:'Wara',              currentRate:195, estimatedGain:440, declineRate:11.8, lastWorkover:'2022-12-01', priority:'HIGH',   flaggedReason:'ESP Shaft Vibration – Bearing failure imminent per vibration analysis', status:'CANDIDATE',        pumpType:'ESP', depth:5920, waterCut:42, region:'KW',  operatorType:'IOC' },
  { id:'w15', wellId:'KW-1411', field:'Minagish',   formationType:'Minagish Oolite',   currentRate:260, estimatedGain:480, declineRate:7.5,  lastWorkover:'2023-03-18', priority:'HIGH',   flaggedReason:'New Zone Penetration – Minagish-B untapped, 220 BOPD upside',          status:'CANDIDATE',        pumpType:'GL',  depth:4350, waterCut:30, region:'SA',  operatorType:'NOC' },
];

const DRILL_PROJECTS: DrillProject[] = [
  { id:'PDDP-2024-001', wellId:'KW-1500', field:'Burgan',     category:'PDDP', projectType:'NEW_DRILL',     status:'IN_PROGRESS', startDate:'2024-01-15', endDate:'2024-08-30', productionTargetBOPD:800,  actualProductionBOPD:650, budgetMUSD:45.0, spentMUSD:31.2, contractor:'Baker Hughes', depthFt:8200, region:'SA',  operatorType:'NOC' },
  { id:'PDDP-2024-002', wellId:'KW-1501', field:'Minagish',   category:'PDDP', projectType:'SIDETRACK',     status:'IN_PROGRESS', startDate:'2024-02-01', endDate:'2024-07-15', productionTargetBOPD:420,  actualProductionBOPD:380, budgetMUSD:28.5, spentMUSD:19.4, contractor:'Halliburton',  depthFt:5400, region:'IRQ', operatorType:'NOC' },
  { id:'PDDP-2024-003', wellId:'KW-1502', field:'Raudhatain', category:'PDDP', projectType:'NEW_DRILL',     status:'PLANNING',    startDate:'2024-05-01', endDate:'2024-12-31', productionTargetBOPD:600,  actualProductionBOPD:0,   budgetMUSD:38.0, spentMUSD:2.1,  contractor:'SLB',          depthFt:7100, region:'UAE', operatorType:'IOC' },
  { id:'PDDP-2024-004', wellId:'KW-1503', field:'Sabriyah',   category:'PDDP', projectType:'RECOMPLETION', status:'COMPLETED',   startDate:'2023-10-10', endDate:'2024-01-20', productionTargetBOPD:350,  actualProductionBOPD:362, budgetMUSD:15.0, spentMUSD:14.3, contractor:'Weatherford',  depthFt:7500, region:'QTR', operatorType:'NOC' },
  { id:'2PP-2024-001',  wellId:'KW-1504', field:'Burgan',     category:'2PP',  projectType:'NEW_DRILL',     status:'IN_PROGRESS', startDate:'2023-11-01', endDate:'2024-09-30', productionTargetBOPD:1200, actualProductionBOPD:890, budgetMUSD:75.0, spentMUSD:48.6, contractor:'Baker Hughes', depthFt:8800, region:'OMN', operatorType:'IOC' },
  { id:'2PP-2024-002',  wellId:'KW-1505', field:'Umm Gudair', category:'2PP',  projectType:'NEW_DRILL',     status:'IN_PROGRESS', startDate:'2023-12-15', endDate:'2024-10-15', productionTargetBOPD:950,  actualProductionBOPD:820, budgetMUSD:65.0, spentMUSD:52.1, contractor:'SLB',          depthFt:4200, region:'ALG', operatorType:'NOC' },
  { id:'2PP-2024-003',  wellId:'KW-1506', field:'Bahra',      category:'2PP',  projectType:'SIDETRACK',     status:'PLANNING',    startDate:'2024-06-01', endDate:'2025-01-31', productionTargetBOPD:480,  actualProductionBOPD:0,   budgetMUSD:32.0, spentMUSD:1.4,  contractor:'Halliburton',  depthFt:4000, region:'EGY', operatorType:'IOC' },
  { id:'2PP-2024-004',  wellId:'KW-1507', field:'Abdali',     category:'2PP',  projectType:'RECOMPLETION', status:'COMPLETED',   startDate:'2023-08-20', endDate:'2023-12-10', productionTargetBOPD:280,  actualProductionBOPD:295, budgetMUSD:12.0, spentMUSD:11.2, contractor:'Weatherford',  depthFt:3300, region:'IRQ', operatorType:'NOC' },
];

// ─── Pre-seeded tickets ────────────────────────────────────────────────────────
function makeValidationBadges(): ValidationBadge[] {
  return [
    { field: 'Well Test Data',          status: 'VALIDATED', value: 'Current ≤ 30 days' },
    { field: 'Production History',      status: 'VALIDATED', value: '36-month trend loaded' },
    { field: 'Well Completion Diagram', status: 'VALIDATED', value: 'Rev 4 – Confirmed' },
    { field: 'Reservoir Model',         status: 'VALIDATED', value: 'IPR matched ±5%' },
    { field: 'Inflow Performance',      status: 'WARNING',   value: 'Updated 6 months ago' },
    { field: 'Economic Screening',      status: 'VALIDATED', value: 'NPV positive at $65/bbl' },
  ];
}

function calcOilGain(current: number, expected: number, costUSD: number): OilGainCalc {
  const netGain = expected - current;
  const durationMonths = 60;
  const totalGainBbl = netGain * 30 * durationMonths;
  const oilPrice = 70;
  const revenueUSD = totalGainBbl * oilPrice;
  const npvUSD = revenueUSD * 0.74 - costUSD;
  const roiPercent = ((revenueUSD - costUSD) / costUSD) * 100;
  const paybackMonths = costUSD / (netGain * 30 * oilPrice);
  return { currentRate: current, expectedRate: expected, netGain, durationMonths, totalGainBbl, oilPrice, revenueUSD, jobCostUSD: costUSD, npvUSD, roiPercent, paybackMonths };
}

const SEED_TICKETS: WorkoverTicket[] = [
  {
    ticketId: 'WO-240301',
    wellId: 'KW-1103',
    createdAt: '2024-03-01T08:15:00',
    createdBy: 'System – Auto-flagged',
    workoverType: 'Gas Lift Valve Replacement',
    estimatedDurationDays: 7,
    estimatedCostUSD: 480000,
    assignedRig: 'Desert Star I',
    mobilizationDistanceKm: 18,
    priority: 2,
    validationBadges: makeValidationBadges(),
    approvals: {
      technical:  { approver: 'Eng. F. Al-Mutairi',   role: 'Reservoir Engineer',   status: 'PENDING' },
      financial:  { approver: 'CFO Office – B. Hassan',role: 'Financial Controller', status: 'PENDING' },
      operations: { approver: 'Ops Lead – M. Al-Jabri',role: 'Operations Manager',   status: 'PENDING' },
    },
    oilGainCalc: calcOilGain(340, 580, 480000),
  },
  {
    ticketId: 'WO-240215',
    wellId: 'KW-1156',
    createdAt: '2024-02-15T10:30:00',
    createdBy: 'System – Auto-flagged',
    workoverType: 'ESP Replacement + Sand Exclusion Screen',
    estimatedDurationDays: 10,
    estimatedCostUSD: 620000,
    assignedRig: 'Arabian Rig-1',
    mobilizationDistanceKm: 12,
    priority: 3,
    validationBadges: makeValidationBadges(),
    approvals: {
      technical:  { approver: 'Eng. F. Al-Mutairi',   role: 'Reservoir Engineer',   status: 'APPROVED', timestamp: '2024-02-17T09:00:00', comments: 'ESP sizing confirmed, proceed.' },
      financial:  { approver: 'CFO Office – B. Hassan',role: 'Financial Controller', status: 'PENDING' },
      operations: { approver: 'Ops Lead – M. Al-Jabri',role: 'Operations Manager',   status: 'PENDING' },
    },
    oilGainCalc: calcOilGain(220, 380, 620000),
  },
  {
    ticketId: 'WO-240110',
    wellId: 'KW-1189',
    createdAt: '2024-01-10T07:45:00',
    createdBy: 'System – Auto-flagged',
    workoverType: 'PCP Stator Replacement',
    estimatedDurationDays: 5,
    estimatedCostUSD: 310000,
    assignedRig: 'Kuwait Pride',
    mobilizationDistanceKm: 35,
    priority: 4,
    validationBadges: makeValidationBadges(),
    approvals: {
      technical:  { approver: 'Eng. F. Al-Mutairi',   role: 'Reservoir Engineer',   status: 'APPROVED', timestamp: '2024-01-12T11:00:00', comments: 'Stator wear confirmed, PCP sizing approved.' },
      financial:  { approver: 'CFO Office – B. Hassan',role: 'Financial Controller', status: 'APPROVED', timestamp: '2024-01-14T14:00:00', comments: 'Budget within Q1 allocation.' },
      operations: { approver: 'Ops Lead – M. Al-Jabri',role: 'Operations Manager',   status: 'PENDING' },
    },
    oilGainCalc: calcOilGain(115, 280, 310000),
  },
  {
    ticketId: 'WO-231220',
    wellId: 'KW-1212',
    createdAt: '2023-12-20T09:00:00',
    createdBy: 'System – Auto-flagged',
    workoverType: 'New Zone Perforation – Zubair A',
    estimatedDurationDays: 14,
    estimatedCostUSD: 890000,
    assignedRig: 'Al-Burgan I',
    mobilizationDistanceKm: 8,
    priority: 1,
    validationBadges: makeValidationBadges(),
    approvals: {
      technical:  { approver: 'Eng. F. Al-Mutairi',   role: 'Reservoir Engineer',   status: 'APPROVED', timestamp: '2023-12-22T10:00:00', comments: 'Zone confirmed, proceed with perforation.' },
      financial:  { approver: 'CFO Office – B. Hassan',role: 'Financial Controller', status: 'APPROVED', timestamp: '2023-12-24T16:00:00', comments: 'ROI approved. Proceed.' },
      operations: { approver: 'Ops Lead – M. Al-Jabri',role: 'Operations Manager',   status: 'APPROVED', timestamp: '2023-12-26T09:00:00', comments: 'Rig availability confirmed.' },
    },
    oilGainCalc: calcOilGain(450, 680, 890000),
  },
  {
    ticketId: 'WO-231115',
    wellId: 'KW-1245',
    createdAt: '2023-11-15T08:00:00',
    createdBy: 'System – Auto-flagged',
    workoverType: 'Gas Lift Injection Valve Optimization',
    estimatedDurationDays: 4,
    estimatedCostUSD: 175000,
    assignedRig: 'Desert Star II',
    mobilizationDistanceKm: 22,
    priority: 5,
    validationBadges: makeValidationBadges(),
    approvals: {
      technical:  { approver: 'Eng. F. Al-Mutairi',   role: 'Reservoir Engineer',   status: 'APPROVED', timestamp: '2023-11-17T09:00:00', comments: 'GL optimization plan verified.' },
      financial:  { approver: 'CFO Office – B. Hassan',role: 'Financial Controller', status: 'APPROVED', timestamp: '2023-11-18T11:00:00', comments: 'Within budget.' },
      operations: { approver: 'Ops Lead – M. Al-Jabri',role: 'Operations Manager',   status: 'APPROVED', timestamp: '2023-11-20T08:30:00', comments: 'Desert Star II scheduled. Go.' },
    },
    oilGainCalc: calcOilGain(78, 250, 175000),
  },
];

// ─── Service ──────────────────────────────────────────────────────────────────

@Injectable({ providedIn: 'root' })
export class WellDataService {

  private _wells    = signal<CandidateWell[]>(WELLS_DATA);
  private _tickets  = signal<WorkoverTicket[]>(SEED_TICKETS);
  private _selectedId = signal<string | null>(null);
  private _scheduleOrder = signal<string[]>(
    SEED_TICKETS.filter(t => ['KW-1212','KW-1245'].includes(t.wellId)).map(t => t.wellId)
  );

  // ── Public computed ──────────────────────────────────────────────────────
  readonly wells = computed(() => this._wells());
  readonly tickets = computed(() => this._tickets());
  readonly drillProjects = signal<DrillProject[]>(DRILL_PROJECTS);

  readonly selectedWell = computed(() =>
    this._wells().find(w => w.id === this._selectedId()) ?? null
  );
  readonly selectedTicket = computed(() => {
    const well = this.selectedWell();
    if (!well) return null;
    return this._tickets().find(t => t.wellId === well.wellId) ?? null;
  });

  // ── Global Metrics ───────────────────────────────────────────────────────
  readonly totalEstimatedGain = computed(() =>
    this._wells().reduce((s, w) => s + w.estimatedGain, 0)
  );
  readonly activeRigs = computed(() =>
    new Set(this._tickets().map(t => t.assignedRig)).size
  );
  readonly pendingApprovals = computed(() =>
    this._wells().filter(w => w.status === 'PENDING_APPROVAL').length
  );
  readonly criticalWells = computed(() =>
    this._wells().filter(w => w.priority === 'HIGH' && w.status === 'CANDIDATE').length
  );
  readonly scheduledJobs = computed(() =>
    this._wells().filter(w => w.status === 'SCHEDULED').length
  );
  readonly statusDistribution = computed(() => {
    const wells = this._wells();
    const total = wells.length;
    const counts: Record<string, number> = {};
    wells.forEach(w => { counts[w.status] = (counts[w.status] || 0) + 1; });
    return [
      { label: 'Candidate',        count: counts['CANDIDATE']        || 0, color: 'bg-slate-500',   pct: ((counts['CANDIDATE']        || 0) / total) * 100 },
      { label: 'Ticket Created',   count: counts['TICKET_CREATED']   || 0, color: 'bg-blue-500',    pct: ((counts['TICKET_CREATED']   || 0) / total) * 100 },
      { label: 'Validated',        count: counts['VALIDATED']        || 0, color: 'bg-cyan-500',    pct: ((counts['VALIDATED']        || 0) / total) * 100 },
      { label: 'Pending Approval', count: counts['PENDING_APPROVAL'] || 0, color: 'bg-yellow-500',  pct: ((counts['PENDING_APPROVAL'] || 0) / total) * 100 },
      { label: 'Approved',         count: counts['APPROVED']         || 0, color: 'bg-emerald-500', pct: ((counts['APPROVED']         || 0) / total) * 100 },
      { label: 'Scheduled',        count: counts['SCHEDULED']        || 0, color: 'bg-purple-500',  pct: ((counts['SCHEDULED']        || 0) / total) * 100 },
    ];
  });

  readonly scheduleItems = computed<ScheduleItem[]>(() => {
    const order = this._scheduleOrder();
    const wells = this._wells().filter(w => w.status === 'APPROVED' || w.status === 'SCHEDULED');
    const tickets = this._tickets();
    const items: ScheduleItem[] = wells.map(w => {
      const t = tickets.find(tk => tk.wellId === w.wellId);
      return {
        ticketId: t?.ticketId ?? '',
        wellId: w.wellId,
        field: w.field,
        estimatedGain: w.estimatedGain,
        durationDays: t?.estimatedDurationDays ?? 7,
        mobilizationKm: t?.mobilizationDistanceKm ?? 20,
        assignedRig: t?.assignedRig ?? 'TBD',
        priorityScore: w.estimatedGain / (t?.estimatedDurationDays ?? 7),
        status: w.status,
      };
    });
    // Sort by user-defined order if available, otherwise by priorityScore desc
    items.sort((a, b) => {
      const ai = order.indexOf(a.wellId);
      const bi = order.indexOf(b.wellId);
      if (ai === -1 && bi === -1) return b.priorityScore - a.priorityScore;
      if (ai === -1) return 1;
      if (bi === -1) return -1;
      return ai - bi;
    });
    return items;
  });

  readonly keyBenefits = [
    { value: '80%',   label: 'Time Savings',     icon: '⬆' },
    { value: '1 Day', label: 'Cycle Time',        icon: '⏱' },
    { value: '100%',  label: 'Paperless',         icon: '📄' },
    { value: '30%',   label: 'Cost Reduction',    icon: '💰' },
    { value: '24/7',  label: 'Auto Monitoring',   icon: '🔔' },
  ];

  // ── Actions ──────────────────────────────────────────────────────────────
  selectWell(id: string) { this._selectedId.set(id); }
  clearSelection() { this._selectedId.set(null); }

  createTicket(wellId: string) {
    const well = this._wells().find(w => w.id === wellId);
    if (!well) return;
    const costUSD = well.estimatedGain * 1100 + 200000;
    const ticket: WorkoverTicket = {
      ticketId: `WO-${Date.now().toString().slice(-6)}`,
      wellId: well.wellId,
      createdAt: new Date().toISOString(),
      createdBy: 'System – Auto-flagged',
      workoverType: this.inferWorkoverType(well),
      estimatedDurationDays: Math.max(4, Math.round(well.estimatedGain / 40)),
      estimatedCostUSD: costUSD,
      assignedRig: RIGS[Math.floor(Math.random() * RIGS.length)],
      mobilizationDistanceKm: Math.floor(Math.random() * 40) + 5,
      priority: this._tickets().length + 1,
      validationBadges: makeValidationBadges(),
      approvals: {
        technical:  { approver: 'Eng. F. Al-Mutairi',    role: 'Reservoir Engineer',   status: 'PENDING' },
        financial:  { approver: 'CFO Office – B. Hassan', role: 'Financial Controller', status: 'PENDING' },
        operations: { approver: 'Ops Lead – M. Al-Jabri', role: 'Operations Manager',   status: 'PENDING' },
      },
      oilGainCalc: calcOilGain(well.currentRate, well.estimatedGain, costUSD),
    };
    this._tickets.update(t => [...t, ticket]);
    this.advanceWell(wellId, 'TICKET_CREATED');
  }

  validateTicket(wellId: string) { this.advanceWell(wellId, 'VALIDATED'); }
  submitForApproval(wellId: string) { this.advanceWell(wellId, 'PENDING_APPROVAL'); }

  approveLevel(wellId: string, level: 'technical' | 'financial' | 'operations') {
    const well = this._wells().find(w => w.id === wellId);
    if (!well) return;
    this._tickets.update(tickets => tickets.map(t => {
      if (t.wellId !== well.wellId) return t;
      const updated = { ...t, approvals: { ...t.approvals, [level]: { ...t.approvals[level], status: 'APPROVED' as const, timestamp: new Date().toISOString() } } };
      // Auto-advance to APPROVED when all three are approved
      const allApproved = (['technical','financial','operations'] as const).every(k => updated.approvals[k].status === 'APPROVED');
      if (allApproved) this.advanceWell(wellId, 'APPROVED');
      return updated;
    }));
  }

  scheduleRig(wellId: string) {
    const well = this._wells().find(w => w.id === wellId);
    if (!well) return;
    this.advanceWell(wellId, 'SCHEDULED');
    this._scheduleOrder.update(o => [...o, well.wellId]);
  }

  reorderSchedule(fromIdx: number, toIdx: number) {
    this._scheduleOrder.update(order => {
      const copy = [...order];
      const [item] = copy.splice(fromIdx, 1);
      copy.splice(toIdx, 0, item);
      return copy;
    });
  }

  private advanceWell(id: string, status: WellStatus) {
    this._wells.update(ws => ws.map(w => w.id === id ? { ...w, status } : w));
  }

  private inferWorkoverType(well: CandidateWell): string {
    const map: Record<string, string> = {
      ESP: 'ESP Replacement & Optimization',
      SRP: 'Sucker Rod Pump Overhaul',
      PCP: 'PCP Stator Replacement',
      GL:  'Gas Lift Valve Replacement',
    };
    return map[well.pumpType] ?? 'Wellbore Intervention';
  }
}

