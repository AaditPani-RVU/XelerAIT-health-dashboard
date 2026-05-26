// ============================================================
// HOSPITAL CEO DASHBOARD — SINGLE SOURCE OF TRUTH DATA SCHEMA
// All modules derive data from these types. No module invents its own shape.
// ============================================================

// ─── Enums & Union Types ────────────────────────────────────

export type DepartmentCategory =
  | 'surgical'
  | 'medical'
  | 'critical_care'
  | 'diagnostic'
  | 'emergency'
  | 'support'

export type AssetType =
  | 'mri'
  | 'ct_scanner'
  | 'pet_scanner'
  | 'xray'
  | 'ultrasound'
  | 'ecg'
  | 'echocardiography'
  | 'dialysis_unit'
  | 'ventilator'
  | 'lab_analyzer'
  | 'ot_equipment'

export type PayerType =
  | 'private_insurance'
  | 'government_scheme'
  | 'corporate_tpa'
  | 'self_pay'

export type RevenueCategory =
  | 'surgery'
  | 'icu_care'
  | 'ward_care'
  | 'consultation'
  | 'diagnostics'
  | 'pharmacy'
  | 'emergency'
  | 'procedure'
  | 'package'

export type AdmissionType = 'emergency' | 'elective' | 'transfer' | 'observation'

export type PatientSeverity = 'stable' | 'moderate' | 'severe' | 'critical'

export type DischargeDelayReason =
  | 'awaiting_insurance_approval'
  | 'patient_not_ready'
  | 'family_not_available'
  | 'awaiting_test_results'
  | 'doctor_unavailable'
  | 'bed_transfer_pending'
  | 'social_issues'

export type BedType = 'general' | 'semi_private' | 'private' | 'icu' | 'hdu' | 'nicu' | 'picu'

export type BedStatus =
  | 'occupied'
  | 'available'
  | 'maintenance'
  | 'reserved'
  | 'blocked_discharge_pending'

export type ClaimStatus =
  | 'submitted'
  | 'pre_auth_pending'
  | 'under_review'
  | 'approved'
  | 'settled'
  | 'rejected'
  | 'appeal_filed'
  | 'partially_settled'

export type ClaimRejectionReason =
  | 'coding_mismatch'
  | 'missing_documents'
  | 'policy_exclusion'
  | 'pre_auth_not_obtained'
  | 'duplicate_claim'
  | 'patient_not_covered'
  | 'treatment_not_covered'
  | 'claim_amount_exceeded'
  | 'late_submission'

export type ArrivalMode = 'walk_in' | 'ambulance' | 'referred' | 'police'

export type TriageLevel =
  | 'P1_resuscitation'
  | 'P2_emergent'
  | 'P3_urgent'
  | 'P4_less_urgent'
  | 'P5_non_urgent'

export type ERDisposition =
  | 'admitted_ward'
  | 'admitted_icu'
  | 'discharged'
  | 'transferred_out'
  | 'left_without_being_seen'
  | 'died_in_er'
  | 'observation'

export type SafetyEventType =
  | 'hospital_acquired_infection'
  | 'medication_error'
  | 'fall'
  | 'pressure_ulcer'
  | 'surgical_complication'
  | 'wrong_patient_procedure'
  | 'equipment_failure'
  | 'documentation_error'
  | 'delayed_diagnosis'

export type SafetyEventSeverity = 'near_miss' | 'minor' | 'moderate' | 'major' | 'sentinel'

export type StaffRole =
  | 'consultant_doctor'
  | 'resident_doctor'
  | 'senior_nurse'
  | 'staff_nurse'
  | 'technician'
  | 'housekeeping'
  | 'admin'

export type AlertSeverity = 'info' | 'warning' | 'critical' | 'emergency'

export type DashboardModule =
  | 'command_center'
  | 'revenue'
  | 'beds'
  | 'insurance'
  | 'er'
  | 'patient_flow'
  | 'assets'
  | 'safety'
  | 'operations'
  | 'predictive'
  | 'advanced_bi'

export type ForecastMetric =
  | 'daily_revenue_inr'
  | 'bed_occupancy_pct'
  | 'icu_occupancy_pct'
  | 'er_volume'
  | 'claim_rejection_rate'
  | 'staff_burnout_risk'
  | 'disease_surge_index'

export type ForecastModel =
  | 'linear_regression'
  | 'seasonal_decomposition'
  | 'exponential_smoothing'
  | 'ai_composite'

export type DepartmentTrend = 'improving' | 'stable' | 'declining'

// ─── Core Config Entities ───────────────────────────────────

export interface Department {
  id: string
  name: string
  category: DepartmentCategory
  headDoctorId: string
  beds: number
  icuBeds: number
  avgPackageRateINR: number
  avgLOSDays: number
  benchmarkLOSDays: number
}

export interface AssetConfig {
  id: string
  name: string
  type: AssetType
  departmentId: string
  purchaseValueINR: number
  commissionedDate: string
  peakCapacityPerDay: number
}

export interface PayerConfig {
  id: string
  name: string
  type: PayerType
  avgSettlementDays: number
  avgRejectionRate: number
  contractedRateMultiplier: number
}

export interface HospitalConfig {
  id: string
  name: string
  city: string
  totalBeds: number
  icuBeds: number
  operatingTheaters: number
  departments: Department[]
  assets: AssetConfig[]
  payers: PayerConfig[]
  nabh_accredited: boolean
  jci_accredited: boolean
  foundedYear: number
}

export interface Doctor {
  id: string
  name: string
  departmentId: string
  specialization: string
  yearsExperience: number
  consultationFeeINR: number
  avgPatientLOS: number
  avgRevenuePerPatientINR: number
  patientSatisfactionScore: number
  surgerySuccessRate: number
}

// ─── Time-Series Records ─────────────────────────────────────

export interface RevenueRecord {
  id: string
  date: string
  departmentId: string
  doctorId: string
  payerId: string
  patientId: string
  category: RevenueCategory
  grossAmountINR: number
  netAmountINR: number
  collectedAmountINR: number
  pendingAmountINR: number
  claimId: string | null
  treatmentCode: string
  treatmentName: string
}

export interface PatientRecord {
  id: string
  admissionDate: string
  dischargeDate: string | null
  expectedDischargeDate: string
  departmentId: string
  doctorId: string
  payerId: string
  diagnosisCode: string
  diagnosisName: string
  admissionType: AdmissionType
  severity: PatientSeverity
  losActualDays: number | null
  losExpectedDays: number
  losVarianceDays: number | null
  totalBilledINR: number
  totalCollectedINR: number
  readmissionWithin30Days: boolean
  dischargeDelayed: boolean
  dischargeDelayReasonCode: DischargeDelayReason | null
  patientSatisfactionScore: number | null
  ward: string
  bedId: string
}

export interface BedRecord {
  id: string
  date: string
  ward: string
  bedId: string
  bedType: BedType
  status: BedStatus
  patientId: string | null
  patientSeverity: PatientSeverity | null
  admittedAt: string | null
  expectedDischarge: string | null
  turnoverCount: number
}

export interface InsuranceClaim {
  id: string
  patientId: string
  payerId: string
  departmentId: string
  submittedDate: string
  approvedDate: string | null
  settledDate: string | null
  rejectedDate: string | null
  claimedAmountINR: number
  approvedAmountINR: number | null
  settledAmountINR: number | null
  status: ClaimStatus
  rejectionReason: ClaimRejectionReason | null
  preAuthorizationObtained: boolean
  codingErrors: number
  documentationComplete: boolean
  agingDays: number
  aiRejectionProbability: number
  aiRiskFlags: string[]
}

export interface ERRecord {
  id: string
  arrivalDate: string
  arrivalTime: string
  arrivalMode: ArrivalMode
  triageLevel: TriageLevel
  chiefComplaint: string
  waitTimeMinutes: number
  treatmentTimeMinutes: number
  totalERTimeMinutes: number
  disposition: ERDisposition
  icuAdmitted: boolean
  transferDelay: boolean
  departmentAdmittedTo: string | null
  doctorId: string | null
}

export interface AssetUtilizationRecord {
  id: string
  date: string
  assetId: string
  scheduledHours: number
  actualUsedHours: number
  idleHours: number
  maintenanceHours: number
  procedureCount: number
  revenueGeneratedINR: number
  utilizationPct: number
  externalRevenueINR: number
}

export interface SafetyRecord {
  id: string
  date: string
  departmentId: string
  type: SafetyEventType
  severity: SafetyEventSeverity
  doctorId: string | null
  patientId: string | null
  reportedBy: string
  rootCause: string | null
  resolved: boolean
  resolutionDays: number | null
}

export interface OperationalMetricRecord {
  id: string
  date: string
  departmentId: string
  otUtilizationPct: number
  surgeryDelays: number
  avgSurgeryDelayMinutes: number
  labTurnaroundHours: number
  pharmacyQueueMinutes: number
  dischargeProcessHours: number
  staffPresentPct: number
  nursePatientRatio: number
  ambulanceResponseMinutes: number | null
}

export interface StaffRecord {
  id: string
  date: string
  departmentId: string
  role: StaffRole
  rostered: number
  present: number
  onLeave: number
  overtime: number
  burnoutRiskScore: number
}

// ─── Computed / Derived Types ────────────────────────────────

export interface KPISnapshot {
  date: string
  // Financial
  revenueMTDinr: number
  revenueTargetMTDinr: number
  revenueMTDvTargetPct: number
  revenueYTDinr: number
  grossMarginPct: number
  avgRevenuePerPatientINR: number
  cashCollectionEfficiencyPct: number
  revenueBlockedInClaimsINR: number
  // Occupancy
  totalBedOccupancyPct: number
  icuOccupancyPct: number
  generalWardOccupancyPct: number
  // Patient flow
  activeInpatients: number
  admissionsToday: number
  dischargesToday: number
  avgLOSDays: number
  readmissionRatePct: number
  delayedDischargeCount: number
  // Insurance
  claimApprovalRatePct: number
  claimRejectionRatePct: number
  avgSettlementDays: number
  pendingClaimsCount: number
  // Emergency
  erWaitTimeMinutes: number
  erOccupancyPct: number
  erAdmissionRatePct: number
  // Quality
  patientSatisfactionScore: number
  haiRatePer1000Days: number
  mortalityRatePct: number
  // Operations
  otUtilizationPct: number
  staffAttendancePct: number
  // Composite
  hospitalHealthScore: number
}

export interface AlertRecord {
  id: string
  timestamp: string
  severity: AlertSeverity
  module: DashboardModule
  title: string
  why: string
  businessImpact: string
  recommendedAction: string
  relatedMetric: string
  relatedValue: number
  threshold: number
  acknowledged: boolean
  acknowledgedBy: string | null
  resolvedAt: string | null
  aiGenerated: boolean
}

export interface ForecastRecord {
  date: string
  metric: ForecastMetric
  predictedValue: number
  lowerBound: number
  upperBound: number
  confidencePct: number
  model: ForecastModel
  generatedAt: string
}

export interface DepartmentPerformanceSummary {
  departmentId: string
  departmentName: string
  period: 'daily' | 'weekly' | 'monthly' | 'ytd'
  revenueINR: number
  revenueVsTargetPct: number
  revenueVsPrevPeriodPct: number
  grossMarginPct: number
  avgLOSDays: number
  avgLOSVsBenchmarkDays: number
  bedOccupancyPct: number
  patientCount: number
  avgRevenuePerPatientINR: number
  claimApprovalRatePct: number
  patientSatisfactionScore: number
  otUtilizationPct: number | null
  readmissionRatePct: number
  performanceScore: number
  trend: DepartmentTrend
  aiInsight: string
}

export interface PayerPerformanceSummary {
  payerId: string
  payerName: string
  payerType: PayerType
  period: 'monthly' | 'quarterly' | 'ytd'
  totalClaimsSubmitted: number
  totalClaimAmountINR: number
  approvedAmountINR: number
  settledAmountINR: number
  rejectedAmountINR: number
  pendingAmountINR: number
  approvalRatePct: number
  rejectionRatePct: number
  avgSettlementDays: number
  settlementEfficiencyScore: number
  topRejectionReasons: Array<{
    reason: ClaimRejectionReason
    count: number
    amountINR: number
  }>
  revenueContributionPct: number
  cashFlowRisk: 'low' | 'medium' | 'high'
  aiRecommendation: string
}

// ─── Data Engine Config ──────────────────────────────────────

export interface DataEngineConfig {
  seed: number
  daysOfHistory: number
  seasonality: {
    cardiac: number[]
    trauma: number[]
    infectiousDisease: number[]
    elective: number[]
  }
  crisisEvent: {
    startDaysAgo: number
    endDaysAgo: number
    type: string
    description: string
    revenueImpactPct: number
    erLoadMultiplier: number
  }
  baseline: {
    averageDailyRevenueINR: number
    targetMonthlyRevenueINR: number
    baseBedOccupancyPct: number
    baseICUOccupancyPct: number
    baseClaimApprovalPct: number
    baseERWaitMinutes: number
    basePatientSatisfaction: number
    baseALOSDays: number
    baseReadmissionRatePct: number
    baseHAIratePer1000: number
  }
}

// ─── Full Engine Output ──────────────────────────────────────

export interface HospitalDataset {
  config: HospitalConfig
  doctors: Doctor[]
  revenueRecords: RevenueRecord[]
  patientRecords: PatientRecord[]
  bedRecords: BedRecord[]
  claims: InsuranceClaim[]
  erRecords: ERRecord[]
  assetUtilization: AssetUtilizationRecord[]
  safetyRecords: SafetyRecord[]
  operationalMetrics: OperationalMetricRecord[]
  staffRecords: StaffRecord[]
  kpiTimeline: KPISnapshot[]
  alerts: AlertRecord[]
  forecasts: ForecastRecord[]
  departmentSummaries: DepartmentPerformanceSummary[]
  payerSummaries: PayerPerformanceSummary[]
  todayKPI: KPISnapshot
}
