export type WellStatus =
  | 'CANDIDATE'
  | 'TICKET_CREATED'
  | 'VALIDATED'
  | 'PENDING_APPROVAL'
  | 'APPROVED'
  | 'SCHEDULED';

export type Priority = 'HIGH' | 'MEDIUM' | 'LOW';
export type PumpType = 'SRP' | 'PCP' | 'ESP' | 'GL';
export type ApprovalState = 'PENDING' | 'APPROVED' | 'REJECTED';
export type DrillStatus = 'PLANNING' | 'IN_PROGRESS' | 'COMPLETED';
export type ProjectType = 'NEW_DRILL' | 'SIDETRACK' | 'RECOMPLETION';
export type Region = 'IRQ' | 'KW' | 'SA' | 'UAE' | 'QTR' | 'OMN' | 'ALG' | 'EGY';
export type OperatorType = 'IOC' | 'NOC';

export interface CandidateWell {
  id: string;
  wellId: string;
  field: string;
  formationType: string;
  currentRate: number;        // BOPD
  estimatedGain: number;      // BOPD post-workover
  declineRate: number;        // % per year
  lastWorkover: string;       // ISO date
  priority: Priority;
  flaggedReason: string;
  status: WellStatus;
  pumpType: PumpType;
  depth: number;              // ft TVD
  waterCut: number;           // %
  region: Region;
  operatorType: OperatorType;
}

export interface ApprovalRecord {
  approver: string;
  role: string;
  status: ApprovalState;
  timestamp?: string;
  comments?: string;
}

export interface ValidationBadge {
  field: string;
  status: 'VALIDATED' | 'WARNING' | 'ERROR';
  value: string;
}

export interface OilGainCalc {
  currentRate: number;
  expectedRate: number;
  netGain: number;
  durationMonths: number;
  totalGainBbl: number;
  oilPrice: number;
  revenueUSD: number;
  jobCostUSD: number;
  npvUSD: number;
  roiPercent: number;
  paybackMonths: number;
}

export interface WorkoverTicket {
  ticketId: string;
  wellId: string;
  createdAt: string;
  createdBy: string;
  workoverType: string;
  estimatedDurationDays: number;
  estimatedCostUSD: number;
  assignedRig: string;
  mobilizationDistanceKm: number;
  priority: number;
  validationBadges: ValidationBadge[];
  approvals: {
    technical: ApprovalRecord;
    financial: ApprovalRecord;
    operations: ApprovalRecord;
  };
  oilGainCalc: OilGainCalc;
}

export interface ScheduleItem {
  ticketId: string;
  wellId: string;
  field: string;
  estimatedGain: number;
  durationDays: number;
  mobilizationKm: number;
  assignedRig: string;
  priorityScore: number;
  status: WellStatus;
}

export interface DrillProject {
  id: string;
  wellId: string;
  field: string;
  category: 'PDDP' | '2PP';
  projectType: ProjectType;
  status: DrillStatus;
  startDate: string;
  endDate: string;
  productionTargetBOPD: number;
  actualProductionBOPD: number;
  budgetMUSD: number;
  spentMUSD: number;
  contractor: string;
  depthFt: number;
  region: Region;
  operatorType: OperatorType;
}

export interface JobStage {
  date: string;
  label: string;
  note: string;
}

export interface JobRecord {
  id: string;
  well: string;
  region: Region;
  operatorType: OperatorType;
  reservoir: string;
  rig: string;
  type: string;
  startDate: string;
  endDate: string | null;
  duration: number | null;
  prevOil: number;
  currOil: number;
  delta: number;
  deltaPct: number;
  status: 'COMPLETED' | 'IN_PROGRESS' | 'PENDING';
  stages: JobStage[];
}

export interface WorkflowStep {
  id: string;
  label: string;
  role: string;
  nodeType: 'start' | 'engineer' | 'fdo' | 'wo-eng' | 'report' | 'complete' | 'custom';
  isGate?: boolean;
}

export interface PendingApprovalWell {
  wellId: string;
  ticketId: string;
  region: Region;
  operatorType: OperatorType;
  reservoir: string;
  currentStage: string;
  assignedTo: string;
  daysInStage: number;
  priority: 'HIGH' | 'MEDIUM' | 'LOW';
  oilGainTarget: number;
}
