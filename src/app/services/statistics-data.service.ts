import { Injectable, signal } from '@angular/core';
import { JobRecord, PendingApprovalWell, WorkflowStep } from '../models/well.model';

const JOB_HISTORY: JobRecord[] = [
  { id:'WO-240215', well:'KW-1156', region:'KW', operatorType:'NOC', reservoir:'Burgan', rig:'Arabian Rig-1',
    type:'ESP Replacement + Sand Control', startDate:'2024-02-15', endDate:'2024-03-02', duration:16,
    prevOil:328, currOil:380, delta:52, deltaPct:15.9, status:'COMPLETED',
    stages:[
      {date:'2024-02-15',label:'Ticket Created',note:'Job initiated by field engineer'},
      {date:'2024-02-18',label:'WO Calibration Selected',note:'ESP replacement with sand screen upgrade'},
      {date:'2024-02-21',label:'WO Program Approved',note:'FDO sign-off · Rig mobilised'},
      {date:'2024-02-25',label:'Rig On Location',note:'Arabian Rig-1 · pulled tubing'},
      {date:'2024-02-28',label:'ESP Installed',note:'New 540 HP pump + Y-tool set at 1850m'},
      {date:'2024-03-02',label:'Job Complete',note:'Well online · +380 BOPD achieved'},
    ]},
  { id:'WO-231220', well:'KW-1212', region:'QTR', operatorType:'NOC', reservoir:'Mauddud', rig:'Al-Burgan I',
    type:'Acid Stimulation + Perforation', startDate:'2023-12-20', endDate:'2024-01-14', duration:26,
    prevOil:400, currOil:680, delta:280, deltaPct:70, status:'COMPLETED',
    stages:[
      {date:'2023-12-20',label:'Ticket Created',note:'Candidate selected by reservoir team'},
      {date:'2023-12-23',label:'WO Calibration Selected',note:'Matrix acid job + new perf zone'},
      {date:'2023-12-27',label:'WO Program Created (Rev 1)',note:'Initial program submitted'},
      {date:'2023-12-30',label:'FDO Rejected',note:'Acid volume revised upward (15 to 25 m3)'},
      {date:'2024-01-03',label:'WO Program Created (Rev 2)',note:'Updated acid design re-submitted'},
      {date:'2024-01-06',label:'FDO Approved',note:'Approved after revision · Rig scheduled'},
      {date:'2024-01-08',label:'WO Engineer Approved',note:'Final sign-off received'},
      {date:'2024-01-10',label:'Rig On Location',note:'Al-Burgan I · perforations shot at 1622m'},
      {date:'2024-01-14',label:'Job Complete',note:'Well online · +680 BOPD peak rate'},
    ]},
  { id:'WO-240110', well:'KW-1189', region:'UAE', operatorType:'IOC', reservoir:'Minagish', rig:'Kuwait Pride',
    type:'Gas Lift Mandrel Replacement', startDate:'2024-01-10', endDate:'2024-01-28', duration:18,
    prevOil:200, currOil:280, delta:80, deltaPct:40, status:'COMPLETED',
    stages:[
      {date:'2024-01-10',label:'Ticket Created',note:'GL valve failure diagnosed'},
      {date:'2024-01-13',label:'WO Calibration Selected',note:'Mandrel pull and replace + GL optimisation'},
      {date:'2024-01-16',label:'WO Program Approved',note:'Fast-track approval · high priority'},
      {date:'2024-01-18',label:'Rig On Location',note:'Kuwait Pride · tubing pulled to GL depth'},
      {date:'2024-01-24',label:'Mandrel Replaced',note:'New 1.5 inch orifice valve at 1430m depth'},
      {date:'2024-01-28',label:'Job Complete',note:'Well back on GL · +280 BOPD stable'},
    ]},
  { id:'WO-231115', well:'KW-1245', region:'KW', operatorType:'NOC', reservoir:'Burgan', rig:'Desert Star II',
    type:'Scale Squeeze + Pump Downsize', startDate:'2023-11-15', endDate:'2023-12-01', duration:17,
    prevOil:200, currOil:250, delta:50, deltaPct:25, status:'COMPLETED',
    stages:[
      {date:'2023-11-15',label:'Ticket Created',note:'Severe scale build-up confirmed by PLT'},
      {date:'2023-11-18',label:'WO Calibration Selected',note:'Scale inhibitor squeeze + pump optimisation'},
      {date:'2023-11-20',label:'WO Program Approved',note:'Standard approval cycle'},
      {date:'2023-11-22',label:'Rig On Location',note:'Desert Star II deployed'},
      {date:'2023-11-27',label:'Scale Squeeze Complete',note:'300 L DTPMP squeezed at 1740m'},
      {date:'2023-12-01',label:'Job Complete',note:'Well stable · +250 BOPD net gain'},
    ]},
  { id:'WO-240301', well:'KW-1103', region:'IRQ', operatorType:'NOC', reservoir:'Mishrif', rig:'Desert Star I',
    type:'Gas Lift Valve Replacement', startDate:'2024-03-01', endDate:null, duration:null,
    prevOil:400, currOil:580, delta:180, deltaPct:45, status:'IN_PROGRESS',
    stages:[
      {date:'2024-03-01',label:'Ticket Created',note:'GL valve choke failure · production drop 45%'},
      {date:'2024-03-04',label:'WO Calibration Selected',note:'Direct GL valve pull · no rig required initially'},
      {date:'2024-03-06',label:'WO Program In Review',note:'Pending FDO approval'},
    ]},
  { id:'WO-230810', well:'KW-1156', region:'KW', operatorType:'NOC', reservoir:'Burgan', rig:'Arabian Rig-1',
    type:'ESP Overhaul', startDate:'2023-08-10', endDate:'2023-09-05', duration:27,
    prevOil:290, currOil:328, delta:38, deltaPct:13.1, status:'COMPLETED',
    stages:[
      {date:'2023-08-10',label:'Ticket Created',note:'ESP motor burnout detected'},
      {date:'2023-08-14',label:'WO Calibration Selected',note:'Full ESP pull and overhaul'},
      {date:'2023-08-17',label:'WO Program Approved',note:'Standard cycle'},
      {date:'2023-08-20',label:'Rig On Location',note:'Arabian Rig-1'},
      {date:'2023-09-05',label:'Job Complete',note:'Well back online · +328 BOPD'},
    ]},
  { id:'WO-221205', well:'KW-1212', region:'QTR', operatorType:'NOC', reservoir:'Mauddud', rig:'Al-Burgan I',
    type:'Perforation + Wax Inhibitor Squeeze', startDate:'2022-12-05', endDate:'2022-12-22', duration:17,
    prevOil:320, currOil:400, delta:80, deltaPct:25, status:'COMPLETED',
    stages:[
      {date:'2022-12-05',label:'Ticket Created',note:'New zone perforation opportunity'},
      {date:'2022-12-08',label:'WO Calibration Selected',note:'Perf + wax management'},
      {date:'2022-12-10',label:'WO Program Approved',note:'Approved in one cycle'},
      {date:'2022-12-13',label:'Rig On Location',note:'Al-Burgan I'},
      {date:'2022-12-22',label:'Job Complete',note:'New zone producing · +400 BOPD'},
    ]},
];

const PENDING_APPROVALS: PendingApprovalWell[] = [
  {wellId:'KW-1156', ticketId:'WO-240215', region:'KW',  operatorType:'NOC', reservoir:'Burgan',
   currentStage:'FDO: Workover Program Review',            assignedTo:'Ahmed Al-Mansouri', daysInStage:3, priority:'HIGH',   oilGainTarget:380},
  {wellId:'KW-1189', ticketId:'WO-240110', region:'UAE', operatorType:'IOC', reservoir:'Minagish',
   currentStage:'FD Engineer: Create WO Program',          assignedTo:'Priya Venkataraman',daysInStage:7, priority:'HIGH',   oilGainTarget:280},
  {wellId:'KW-1212', ticketId:'WO-231220', region:'QTR', operatorType:'NOC', reservoir:'Mauddud',
   currentStage:'WO Engineer: Approve WO Program',         assignedTo:'Carlos Reyes',      daysInStage:2, priority:'HIGH',   oilGainTarget:680},
  {wellId:'KW-1245', ticketId:'WO-231115', region:'KW',  operatorType:'NOC', reservoir:'Burgan',
   currentStage:'FD Engineer: WO Calibration Selection',   assignedTo:'Li Wei',            daysInStage:1, priority:'MEDIUM', oilGainTarget:250},
  {wellId:'KW-1323', ticketId:'WO-CAND-01',region:'ALG', operatorType:'IOC', reservoir:'Rhourd Nouss',
   currentStage:'FDO: Workover Program Review',            assignedTo:'Sara Al-Harbi',     daysInStage:4, priority:'MEDIUM', oilGainTarget:320},
  {wellId:'KW-1103', ticketId:'WO-240301', region:'IRQ', operatorType:'NOC', reservoir:'Mishrif',
   currentStage:'Ticket Start',                            assignedTo:'Unassigned',        daysInStage:0, priority:'LOW',    oilGainTarget:580},
];

export const DEFAULT_WORKFLOW: WorkflowStep[] = [
  {id:'ticket-start',   label:'Ticket Start',             role:'System',               nodeType:'start'},
  {id:'fd-calibration', label:'WO Calibration Selection', role:'FD Engineer',          nodeType:'engineer'},
  {id:'fd-create-wo',   label:'Create WO Program',        role:'FD Engineer',          nodeType:'engineer'},
  {id:'fdo-review',     label:'Workover Program Review',  role:'FDO (Decision Gate)',  nodeType:'fdo', isGate:true},
  {id:'wo-approve',     label:'Approve WO Program',       role:'WO Engineer',          nodeType:'wo-eng'},
  {id:'create-report',  label:'Create Report',            role:'System / WO Eng',      nodeType:'report'},
  {id:'complete',       label:'Process Complete',         role:'Final State',           nodeType:'complete'},
];

@Injectable({ providedIn: 'root' })
export class StatisticsDataService {
  readonly jobHistory       = signal<JobRecord[]>(JOB_HISTORY);
  readonly pendingApprovals = signal<PendingApprovalWell[]>(PENDING_APPROVALS);
  readonly workflowSteps    = signal<WorkflowStep[]>([...DEFAULT_WORKFLOW]);
}
