import { Faker, en } from '@faker-js/faker'
import {
  type HospitalConfig, type Doctor, type RevenueRecord,
  type PatientRecord, type BedRecord, type InsuranceClaim,
  type ERRecord, type AssetUtilizationRecord, type SafetyRecord,
  type OperationalMetricRecord, type StaffRecord, type KPISnapshot,
  type AlertRecord, type ForecastRecord, type DepartmentPerformanceSummary,
  type PayerPerformanceSummary, type HospitalDataset, type DataEngineConfig,
  type ClaimStatus, type ClaimRejectionReason, type BedStatus,
  type PatientSeverity, type AdmissionType, type TriageLevel,
  type ERDisposition, type ArrivalMode, type SafetyEventType,
  type SafetyEventSeverity, type RevenueCategory, type ForecastMetric,
} from './schema'
import { subDays, format, addDays, parseISO, differenceInDays } from 'date-fns'

// ─── Engine Config ───────────────────────────────────────────

export const ENGINE_CONFIG: DataEngineConfig = {
  seed: 42,
  daysOfHistory: 90,
  seasonality: {
    cardiac:          [1.3, 1.2, 1.0, 0.9, 0.9, 0.9, 0.9, 0.8, 0.9, 1.0, 1.1, 1.2],
    trauma:           [0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 0.9, 1.4, 1.5, 1.2],
    infectiousDisease:[0.7, 0.7, 0.8, 0.9, 1.0, 1.1, 1.5, 1.6, 1.4, 1.0, 0.8, 0.7],
    elective:         [1.1, 1.0, 1.1, 1.0, 0.9, 0.8, 0.8, 0.9, 1.0, 1.0, 1.1, 0.8],
  },
  crisisEvent: {
    startDaysAgo: 24,
    endDaysAgo: 18,
    type: 'er_surge_with_revenue_dip',
    description: 'Seasonal dengue surge caused ER overload, delayed elective admissions, revenue dip ~18%',
    revenueImpactPct: -0.18,
    erLoadMultiplier: 1.6,
  },
  baseline: {
    averageDailyRevenueINR:    4_200_000,
    targetMonthlyRevenueINR: 130_000_000,
    baseBedOccupancyPct:       0.74,
    baseICUOccupancyPct:       0.82,
    baseClaimApprovalPct:      0.87,
    baseERWaitMinutes:         22,
    basePatientSatisfaction:   4.1,
    baseALOSDays:              4.2,
    baseReadmissionRatePct:    0.064,
    baseHAIratePer1000:        2.1,
  },
}

// ─── Static Hospital Config ──────────────────────────────────

export const HOSPITAL_CONFIG: HospitalConfig = {
  id: 'apex-001',
  name: 'Apex Multispecialty Hospitals',
  city: 'Hyderabad',
  totalBeds: 450,
  icuBeds: 72,
  operatingTheaters: 12,
  nabh_accredited: true,
  jci_accredited: false,
  foundedYear: 2004,
  departments: [
    { id: 'cardio',   name: 'Cardiology',        category: 'surgical',      headDoctorId: 'dr-001', beds: 60, icuBeds: 16, avgPackageRateINR: 280000, avgLOSDays: 5.2, benchmarkLOSDays: 4.8 },
    { id: 'ortho',    name: 'Orthopaedics',       category: 'surgical',      headDoctorId: 'dr-002', beds: 55, icuBeds: 4,  avgPackageRateINR: 210000, avgLOSDays: 4.8, benchmarkLOSDays: 4.5 },
    { id: 'neuro',    name: 'Neurology',          category: 'medical',       headDoctorId: 'dr-003', beds: 45, icuBeds: 10, avgPackageRateINR: 195000, avgLOSDays: 6.1, benchmarkLOSDays: 5.5 },
    { id: 'onco',     name: 'Oncology',           category: 'medical',       headDoctorId: 'dr-004', beds: 50, icuBeds: 8,  avgPackageRateINR: 320000, avgLOSDays: 7.2, benchmarkLOSDays: 6.8 },
    { id: 'nephro',   name: 'Nephrology',         category: 'medical',       headDoctorId: 'dr-005', beds: 40, icuBeds: 8,  avgPackageRateINR: 180000, avgLOSDays: 5.5, benchmarkLOSDays: 5.0 },
    { id: 'obs',      name: 'Obstetrics & Gynae', category: 'surgical',      headDoctorId: 'dr-006', beds: 50, icuBeds: 4,  avgPackageRateINR: 95000,  avgLOSDays: 3.2, benchmarkLOSDays: 3.0 },
    { id: 'emergency',name: 'Emergency',          category: 'emergency',     headDoctorId: 'dr-007', beds: 30, icuBeds: 10, avgPackageRateINR: 45000,  avgLOSDays: 1.5, benchmarkLOSDays: 1.2 },
    { id: 'icu',      name: 'Critical Care',      category: 'critical_care', headDoctorId: 'dr-008', beds: 72, icuBeds: 72, avgPackageRateINR: 180000, avgLOSDays: 8.0, benchmarkLOSDays: 7.0 },
    { id: 'genmed',   name: 'General Medicine',   category: 'medical',       headDoctorId: 'dr-009', beds: 48, icuBeds: 0,  avgPackageRateINR: 55000,  avgLOSDays: 3.8, benchmarkLOSDays: 3.5 },
  ],
  assets: [
    { id: 'mri-1',  name: 'MRI Scanner – Unit 1',  type: 'mri',        departmentId: 'neuro',  purchaseValueINR: 45000000, commissionedDate: '2019-03-15', peakCapacityPerDay: 12 },
    { id: 'mri-2',  name: 'MRI Scanner – Unit 2',  type: 'mri',        departmentId: 'cardio', purchaseValueINR: 48000000, commissionedDate: '2021-07-20', peakCapacityPerDay: 12 },
    { id: 'ct-1',   name: 'CT Scanner – Unit 1',   type: 'ct_scanner', departmentId: 'emergency', purchaseValueINR: 22000000, commissionedDate: '2020-01-10', peakCapacityPerDay: 20 },
    { id: 'ct-2',   name: 'CT Scanner – Unit 2',   type: 'ct_scanner', departmentId: 'neuro',  purchaseValueINR: 24000000, commissionedDate: '2022-04-05', peakCapacityPerDay: 20 },
    { id: 'pet-1',  name: 'PET-CT Scanner',        type: 'pet_scanner',departmentId: 'onco',   purchaseValueINR: 85000000, commissionedDate: '2020-09-12', peakCapacityPerDay: 6  },
    { id: 'cath-1', name: 'Cath Lab – Unit 1',     type: 'ot_equipment',departmentId: 'cardio', purchaseValueINR: 65000000, commissionedDate: '2018-06-01', peakCapacityPerDay: 8  },
    { id: 'dial-1', name: 'Dialysis Unit (12-bed)',type: 'dialysis_unit',departmentId: 'nephro', purchaseValueINR: 18000000, commissionedDate: '2019-11-20', peakCapacityPerDay: 24 },
  ],
  payers: [
    { id: 'star',    name: 'Star Health',           type: 'private_insurance', avgSettlementDays: 28, avgRejectionRate: 0.11, contractedRateMultiplier: 0.92 },
    { id: 'hdfc',    name: 'HDFC Ergo',             type: 'private_insurance', avgSettlementDays: 22, avgRejectionRate: 0.08, contractedRateMultiplier: 0.95 },
    { id: 'niva',    name: 'Niva Bupa',             type: 'private_insurance', avgSettlementDays: 31, avgRejectionRate: 0.13, contractedRateMultiplier: 0.90 },
    { id: 'newindi', name: 'New India Assurance',   type: 'private_insurance', avgSettlementDays: 42, avgRejectionRate: 0.16, contractedRateMultiplier: 0.85 },
    { id: 'pmjay',   name: 'Ayushman Bharat PM-JAY',type: 'government_scheme', avgSettlementDays: 55, avgRejectionRate: 0.09, contractedRateMultiplier: 0.70 },
    { id: 'cghs',    name: 'CGHS',                  type: 'government_scheme', avgSettlementDays: 48, avgRejectionRate: 0.07, contractedRateMultiplier: 0.72 },
    { id: 'esi',     name: 'ESI',                   type: 'government_scheme', avgSettlementDays: 60, avgRejectionRate: 0.12, contractedRateMultiplier: 0.68 },
    { id: 'care',    name: 'Care Health',            type: 'private_insurance', avgSettlementDays: 25, avgRejectionRate: 0.09, contractedRateMultiplier: 0.93 },
    { id: 'self',    name: 'Self Pay',               type: 'self_pay',          avgSettlementDays: 0,  avgRejectionRate: 0,    contractedRateMultiplier: 1.0  },
  ],
}

// ─── Seeded Faker Instance ───────────────────────────────────

const faker = new Faker({ locale: [en] })
faker.seed(ENGINE_CONFIG.seed)

function seededRandom(): number { return faker.number.float({ min: 0, max: 1 }) }
function jitter(base: number, pct: number): number {
  return base * (1 + (seededRandom() - 0.5) * 2 * pct)
}
function clamp(val: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, val))
}

// ─── Doctors ─────────────────────────────────────────────────

const DOCTOR_NAMES = [
  'Dr. Rajesh Kumar', 'Dr. Priya Sharma', 'Dr. Anil Verma', 'Dr. Sunita Rao',
  'Dr. Mohammed Hussain', 'Dr. Kavitha Menon', 'Dr. Suresh Patel', 'Dr. Anita Reddy',
  'Dr. Vikram Singh', 'Dr. Deepa Nair', 'Dr. Ramesh Iyer', 'Dr. Pooja Gupta',
  'Dr. Sanjay Mehta', 'Dr. Lakshmi Krishnan', 'Dr. Arjun Bose',
]

function generateDoctors(): Doctor[] {
  return HOSPITAL_CONFIG.departments.flatMap((dept, di) => {
    const count = dept.category === 'critical_care' ? 3 : dept.category === 'emergency' ? 2 : 4
    return Array.from({ length: count }, (_, i) => ({
      id: `${dept.id}-dr-${i + 1}`,
      name: DOCTOR_NAMES[(di * 4 + i) % DOCTOR_NAMES.length],
      departmentId: dept.id,
      specialization: dept.name,
      yearsExperience: faker.number.int({ min: 5, max: 28 }),
      consultationFeeINR: faker.number.int({ min: 800, max: 2500 }),
      avgPatientLOS: jitter(dept.avgLOSDays, 0.2),
      avgRevenuePerPatientINR: jitter(dept.avgPackageRateINR, 0.25),
      patientSatisfactionScore: clamp(jitter(4.1, 0.15), 3.0, 5.0),
      surgerySuccessRate: dept.category === 'surgical' ? clamp(jitter(0.96, 0.03), 0.88, 0.999) : 1,
    }))
  })
}

// ─── Date Helpers ─────────────────────────────────────────────

function dateStr(daysAgo: number): string {
  return format(subDays(new Date(), daysAgo), 'yyyy-MM-dd')
}
function isCrisis(daysAgo: number): boolean {
  return daysAgo >= ENGINE_CONFIG.crisisEvent.endDaysAgo &&
         daysAgo <= ENGINE_CONFIG.crisisEvent.startDaysAgo
}
function crisisMultiplier(daysAgo: number): number {
  return isCrisis(daysAgo) ? (1 + ENGINE_CONFIG.crisisEvent.revenueImpactPct) : 1
}

// ─── Revenue Records ─────────────────────────────────────────

function generateRevenueRecords(doctors: Doctor[]): RevenueRecord[] {
  const records: RevenueRecord[] = []
  const categories: RevenueCategory[] = ['surgery','icu_care','ward_care','consultation','diagnostics','pharmacy','emergency','procedure','package']

  for (let d = 0; d < ENGINE_CONFIG.daysOfHistory; d++) {
    const date = dateStr(d)
    const cm = crisisMultiplier(d)
    HOSPITAL_CONFIG.departments.forEach(dept => {
      const deptDoctors = doctors.filter(dr => dr.departmentId === dept.id)
      const txCount = Math.round(jitter(8, 0.3) * cm)
      for (let t = 0; t < txCount; t++) {
        const dr = deptDoctors[Math.floor(seededRandom() * deptDoctors.length)]
        const payer = HOSPITAL_CONFIG.payers[Math.floor(seededRandom() * HOSPITAL_CONFIG.payers.length)]
        const gross = jitter(dept.avgPackageRateINR, 0.4) * cm * payer.contractedRateMultiplier
        const net = gross * faker.number.float({ min: 0.88, max: 1.0 })
        const collected = net * (payer.type === 'self_pay' ? faker.number.float({ min: 0.6, max: 1.0 }) : faker.number.float({ min: 0.7, max: 0.95 }))
        const cat = categories[Math.floor(seededRandom() * categories.length)]
        records.push({
          id: `rev-${d}-${dept.id}-${t}`,
          date,
          departmentId: dept.id,
          doctorId: dr?.id ?? `${dept.id}-dr-1`,
          payerId: payer.id,
          patientId: `pat-${d}-${dept.id}-${t}`,
          category: cat,
          grossAmountINR: Math.round(gross),
          netAmountINR: Math.round(net),
          collectedAmountINR: Math.round(collected),
          pendingAmountINR: Math.round(net - collected),
          claimId: payer.type !== 'self_pay' ? `clm-${d}-${dept.id}-${t}` : null,
          treatmentCode: `${dept.id.toUpperCase()}-${faker.number.int({ min: 100, max: 999 })}`,
          treatmentName: faker.helpers.arrayElement([
            'CABG Surgery', 'Knee Replacement', 'MRI Scan', 'ICU Care', 'Chemotherapy',
            'Dialysis', 'Normal Delivery', 'CT Angiography', 'Cataract Surgery', 'Hip Replacement',
          ]),
        })
      }
    })
  }
  return records
}

// ─── Patient Records ─────────────────────────────────────────

function generatePatientRecords(doctors: Doctor[]): PatientRecord[] {
  const records: PatientRecord[] = []
  const severities: PatientSeverity[] = ['stable','moderate','severe','critical']
  const admTypes: AdmissionType[] = ['emergency','elective','transfer','observation']
  const delayReasons = ['awaiting_insurance_approval','patient_not_ready','family_not_available','awaiting_test_results','doctor_unavailable'] as const

  for (let d = 0; d < ENGINE_CONFIG.daysOfHistory; d++) {
    const admDate = dateStr(d)
    const cm = crisisMultiplier(d)
    HOSPITAL_CONFIG.departments.forEach(dept => {
      const count = Math.round(jitter(5, 0.4) * cm)
      const deptDoctors = doctors.filter(dr => dr.departmentId === dept.id)
      for (let p = 0; p < count; p++) {
        const dr = deptDoctors[Math.floor(seededRandom() * deptDoctors.length)]
        const payer = HOSPITAL_CONFIG.payers[Math.floor(seededRandom() * HOSPITAL_CONFIG.payers.length)]
        const expectedLOS = Math.round(jitter(dept.avgLOSDays, 0.3))
        const discharged = d > 5
        const actualLOS = discharged ? Math.round(jitter(expectedLOS, 0.2)) : null
        const isOverstay = actualLOS !== null && actualLOS > expectedLOS + 1
        const delayed = isOverstay && seededRandom() > 0.5
        const billed = jitter(dept.avgPackageRateINR, 0.35)
        records.push({
          id: `pat-${d}-${dept.id}-${p}`,
          admissionDate: admDate,
          dischargeDate: discharged ? format(addDays(parseISO(admDate), actualLOS ?? expectedLOS), 'yyyy-MM-dd') : null,
          expectedDischargeDate: format(addDays(parseISO(admDate), expectedLOS), 'yyyy-MM-dd'),
          departmentId: dept.id,
          doctorId: dr?.id ?? `${dept.id}-dr-1`,
          payerId: payer.id,
          diagnosisCode: `${faker.string.alpha({ length: 1, casing: 'upper' })}${faker.number.int({ min: 10, max: 99 })}.${faker.number.int({ min: 0, max: 9 })}`,
          diagnosisName: faker.helpers.arrayElement(['Acute MI', 'Knee OA', 'Stroke', 'CKD Stage 4', 'Ca Breast', 'Dengue', 'Pneumonia', 'DM2', 'Hypertension', 'Appendicitis']),
          admissionType: admTypes[Math.floor(seededRandom() * admTypes.length)],
          severity: severities[Math.floor(seededRandom() * severities.length)],
          losActualDays: actualLOS,
          losExpectedDays: expectedLOS,
          losVarianceDays: actualLOS !== null ? actualLOS - expectedLOS : null,
          totalBilledINR: Math.round(billed),
          totalCollectedINR: Math.round(billed * faker.number.float({ min: 0.65, max: 0.95 })),
          readmissionWithin30Days: seededRandom() < ENGINE_CONFIG.baseline.baseReadmissionRatePct,
          dischargeDelayed: delayed,
          dischargeDelayReasonCode: delayed ? delayReasons[Math.floor(seededRandom() * delayReasons.length)] : null,
          patientSatisfactionScore: discharged ? clamp(jitter(4.0, 0.2), 1, 5) : null,
          ward: `Ward-${dept.id.slice(0, 3).toUpperCase()}`,
          bedId: `BED-${dept.id.slice(0, 3).toUpperCase()}-${faker.number.int({ min: 1, max: dept.beds })}`,
        })
      }
    })
  }
  return records
}

// ─── Bed Records (today snapshot) ────────────────────────────

function generateBedRecords(): BedRecord[] {
  const records: BedRecord[] = []
  const statuses: BedStatus[] = ['occupied','occupied','occupied','available','maintenance','reserved','blocked_discharge_pending']

  HOSPITAL_CONFIG.departments.forEach(dept => {
    for (let b = 1; b <= dept.beds; b++) {
      const status = statuses[Math.floor(seededRandom() * statuses.length)]
      const occupied = status === 'occupied' || status === 'blocked_discharge_pending'
      records.push({
        id: `bed-${dept.id}-${b}`,
        date: dateStr(0),
        ward: `Ward-${dept.id.slice(0, 3).toUpperCase()}`,
        bedId: `BED-${dept.id.slice(0, 3).toUpperCase()}-${b}`,
        bedType: dept.icuBeds > 0 && b <= dept.icuBeds ? 'icu' : 'general',
        status,
        patientId: occupied ? `pat-curr-${dept.id}-${b}` : null,
        patientSeverity: occupied ? (['stable','moderate','severe','critical'] as PatientSeverity[])[Math.floor(seededRandom() * 4)] : null,
        admittedAt: occupied ? format(subDays(new Date(), faker.number.int({ min: 1, max: 8 })), 'yyyy-MM-dd') : null,
        expectedDischarge: occupied ? format(addDays(new Date(), faker.number.int({ min: 0, max: 5 })), 'yyyy-MM-dd') : null,
        turnoverCount: faker.number.int({ min: 3, max: 12 }),
      })
    }
  })
  return records
}

// ─── Insurance Claims ─────────────────────────────────────────

function generateClaims(patientRecords: PatientRecord[]): InsuranceClaim[] {
  const rejReasons: ClaimRejectionReason[] = ['coding_mismatch','missing_documents','policy_exclusion','pre_auth_not_obtained','claim_amount_exceeded','late_submission']
  const statuses: ClaimStatus[] = ['submitted','pre_auth_pending','under_review','approved','settled','rejected','partially_settled']

  return patientRecords
    .filter(p => p.payerId !== 'self')
    .slice(0, 800)
    .map((p, i) => {
      const payer = HOSPITAL_CONFIG.payers.find(py => py.id === p.payerId)!
      const rejected = seededRandom() < (payer?.avgRejectionRate ?? 0.1)
      const settled = !rejected && seededRandom() > 0.3
      const status: ClaimStatus = rejected ? 'rejected' : settled ? 'settled' : statuses[Math.floor(seededRandom() * 4)]
      const aging = Math.round(differenceInDays(new Date(), parseISO(p.admissionDate)))
      return {
        id: `clm-${i}`,
        patientId: p.id,
        payerId: p.payerId,
        departmentId: p.departmentId,
        submittedDate: p.admissionDate,
        approvedDate: (status === 'approved' || status === 'settled' || status === 'partially_settled') ? dateStr(aging - 5) : null,
        settledDate: status === 'settled' ? dateStr(aging - (payer?.avgSettlementDays ?? 30)) : null,
        rejectedDate: status === 'rejected' ? dateStr(aging - 3) : null,
        claimedAmountINR: p.totalBilledINR,
        approvedAmountINR: (status === 'approved' || status === 'settled') ? Math.round(p.totalBilledINR * faker.number.float({ min: 0.75, max: 0.95 })) : null,
        settledAmountINR: status === 'settled' ? Math.round(p.totalBilledINR * faker.number.float({ min: 0.70, max: 0.92 })) : null,
        status,
        rejectionReason: rejected ? rejReasons[Math.floor(seededRandom() * rejReasons.length)] : null,
        preAuthorizationObtained: seededRandom() > 0.15,
        codingErrors: faker.number.int({ min: 0, max: 3 }),
        documentationComplete: seededRandom() > 0.12,
        agingDays: aging,
        aiRejectionProbability: clamp(jitter(payer?.avgRejectionRate ?? 0.1, 0.5), 0, 1),
        aiRiskFlags: rejected ? ['coding_mismatch', 'missing_pre_auth'] : [],
      }
    })
}

// ─── ER Records ───────────────────────────────────────────────

function generateERRecords(): ERRecord[] {
  const records: ERRecord[] = []
  const triageLevels: TriageLevel[] = ['P1_resuscitation','P2_emergent','P3_urgent','P4_less_urgent','P5_non_urgent']
  const dispositions: ERDisposition[] = ['admitted_ward','admitted_icu','discharged','transferred_out','observation']
  const modes: ArrivalMode[] = ['walk_in','ambulance','referred','police']
  const complaints = ['Chest Pain','Dyspnoea','Head Injury','Fever','Abdominal Pain','Road Accident','Stroke Symptoms','Seizure','Poisoning','Burns']

  for (let d = 0; d < 30; d++) {
    const cm = isCrisis(d) ? ENGINE_CONFIG.crisisEvent.erLoadMultiplier : 1
    const count = Math.round(jitter(35, 0.3) * cm)
    for (let e = 0; e < count; e++) {
      const triage = triageLevels[Math.floor(seededRandom() * triageLevels.length)]
      const wait = Math.round(jitter(ENGINE_CONFIG.baseline.baseERWaitMinutes * cm, 0.4))
      records.push({
        id: `er-${d}-${e}`,
        arrivalDate: dateStr(d),
        arrivalTime: `${String(faker.number.int({ min: 0, max: 23 })).padStart(2,'0')}:${String(faker.number.int({ min: 0, max: 59 })).padStart(2,'0')}`,
        arrivalMode: modes[Math.floor(seededRandom() * modes.length)],
        triageLevel: triage,
        chiefComplaint: complaints[Math.floor(seededRandom() * complaints.length)],
        waitTimeMinutes: wait,
        treatmentTimeMinutes: Math.round(jitter(45, 0.5)),
        totalERTimeMinutes: Math.round(jitter(120, 0.4)),
        disposition: dispositions[Math.floor(seededRandom() * dispositions.length)],
        icuAdmitted: seededRandom() < 0.12,
        transferDelay: seededRandom() < 0.18,
        departmentAdmittedTo: seededRandom() > 0.4 ? HOSPITAL_CONFIG.departments[Math.floor(seededRandom() * HOSPITAL_CONFIG.departments.length)].id : null,
        doctorId: null,
      })
    }
  }
  return records
}

// ─── Asset Utilization ────────────────────────────────────────

function generateAssetUtilization(): AssetUtilizationRecord[] {
  const records: AssetUtilizationRecord[] = []
  HOSPITAL_CONFIG.assets.forEach(asset => {
    for (let d = 0; d < 30; d++) {
      const scheduled = asset.peakCapacityPerDay * 1.2
      const util = clamp(jitter(0.68, 0.2), 0.35, 0.95)
      const used = scheduled * util
      records.push({
        id: `asset-${asset.id}-${d}`,
        date: dateStr(d),
        assetId: asset.id,
        scheduledHours: Math.round(scheduled),
        actualUsedHours: Math.round(used),
        idleHours: Math.round(scheduled - used),
        maintenanceHours: faker.number.int({ min: 0, max: 2 }),
        procedureCount: Math.round(asset.peakCapacityPerDay * util),
        revenueGeneratedINR: Math.round(asset.peakCapacityPerDay * util * jitter(8500, 0.3)),
        utilizationPct: Math.round(util * 100),
        externalRevenueINR: Math.round(seededRandom() * 25000),
      })
    }
  })
  return records
}

// ─── Safety Records ───────────────────────────────────────────

function generateSafetyRecords(): SafetyRecord[] {
  const types: SafetyEventType[] = ['hospital_acquired_infection','medication_error','fall','pressure_ulcer','surgical_complication','documentation_error']
  const severities: SafetyEventSeverity[] = ['near_miss','minor','moderate','major']
  const records: SafetyRecord[] = []
  for (let d = 0; d < 90; d++) {
    if (seededRandom() > 0.4) continue
    const dept = HOSPITAL_CONFIG.departments[Math.floor(seededRandom() * HOSPITAL_CONFIG.departments.length)]
    records.push({
      id: `safe-${d}-${dept.id}`,
      date: dateStr(d),
      departmentId: dept.id,
      type: types[Math.floor(seededRandom() * types.length)],
      severity: severities[Math.floor(seededRandom() * severities.length)],
      doctorId: null,
      patientId: null,
      reportedBy: faker.helpers.arrayElement(['Senior Nurse','Resident Doctor','Head Nurse','Quality Officer']),
      rootCause: faker.helpers.arrayElement(['Understaffing','Communication gap','Equipment issue','Documentation lapse','Protocol deviation']),
      resolved: seededRandom() > 0.3,
      resolutionDays: seededRandom() > 0.3 ? faker.number.int({ min: 1, max: 14 }) : null,
    })
  }
  return records
}

// ─── Operational Metrics ──────────────────────────────────────

function generateOperationalMetrics(): OperationalMetricRecord[] {
  const records: OperationalMetricRecord[] = []
  for (let d = 0; d < 30; d++) {
    HOSPITAL_CONFIG.departments.forEach(dept => {
      records.push({
        id: `ops-${d}-${dept.id}`,
        date: dateStr(d),
        departmentId: dept.id,
        otUtilizationPct: dept.category === 'surgical' ? clamp(jitter(72, 0.15), 45, 95) : 0,
        surgeryDelays: dept.category === 'surgical' ? faker.number.int({ min: 0, max: 4 }) : 0,
        avgSurgeryDelayMinutes: dept.category === 'surgical' ? faker.number.int({ min: 0, max: 45 }) : 0,
        labTurnaroundHours: jitter(3.2, 0.3),
        pharmacyQueueMinutes: jitter(18, 0.35),
        dischargeProcessHours: jitter(4.5, 0.4),
        staffPresentPct: clamp(jitter(88, 0.1), 70, 100),
        nursePatientRatio: jitter(1/4, 0.2),
        ambulanceResponseMinutes: dept.category === 'emergency' ? jitter(8.5, 0.3) : null,
      })
    })
  }
  return records
}

// ─── Staff Records ────────────────────────────────────────────

function generateStaffRecords(): StaffRecord[] {
  const records: StaffRecord[] = []
  const roles = ['consultant_doctor','senior_nurse','staff_nurse','technician'] as const
  for (let d = 0; d < 30; d++) {
    HOSPITAL_CONFIG.departments.forEach(dept => {
      roles.forEach(role => {
        const rostered = faker.number.int({ min: 4, max: 18 })
        const present = Math.round(rostered * clamp(jitter(0.88, 0.08), 0.65, 1))
        records.push({
          id: `staff-${d}-${dept.id}-${role}`,
          date: dateStr(d),
          departmentId: dept.id,
          role,
          rostered,
          present,
          onLeave: rostered - present,
          overtime: faker.number.int({ min: 0, max: 8 }),
          burnoutRiskScore: clamp(jitter(0.3, 0.5), 0, 1),
        })
      })
    })
  }
  return records
}

// ─── KPI Timeline ─────────────────────────────────────────────

function generateKPITimeline(revenueRecords: RevenueRecord[]): KPISnapshot[] {
  const snapshots: KPISnapshot[] = []
  for (let d = 0; d < 90; d++) {
    const date = dateStr(d)
    const dayRevenue = revenueRecords.filter(r => r.date === date)
    const totalRev = dayRevenue.reduce((s, r) => s + r.netAmountINR, 0)
    const cm = crisisMultiplier(d)
    snapshots.push({
      date,
      revenueMTDinr: totalRev * (d < 30 ? 1 : 1),
      revenueTargetMTDinr: ENGINE_CONFIG.baseline.targetMonthlyRevenueINR,
      revenueMTDvTargetPct: ((totalRev * 30) / ENGINE_CONFIG.baseline.targetMonthlyRevenueINR - 1) * 100,
      revenueYTDinr: totalRev * (365 - d),
      grossMarginPct: clamp(jitter(28, 0.1), 18, 40),
      avgRevenuePerPatientINR: Math.round(jitter(185000, 0.2)),
      cashCollectionEfficiencyPct: clamp(jitter(78, 0.08), 60, 92),
      revenueBlockedInClaimsINR: Math.round(jitter(28000000, 0.2)),
      totalBedOccupancyPct: clamp(jitter(ENGINE_CONFIG.baseline.baseBedOccupancyPct * cm * 100, 0.08), 40, 98),
      icuOccupancyPct: clamp(jitter(ENGINE_CONFIG.baseline.baseICUOccupancyPct * cm * 100, 0.1), 50, 100),
      generalWardOccupancyPct: clamp(jitter(68, 0.1), 40, 95),
      activeInpatients: Math.round(jitter(320 * cm, 0.1)),
      admissionsToday: Math.round(jitter(42 * cm, 0.2)),
      dischargesToday: Math.round(jitter(38, 0.2)),
      avgLOSDays: jitter(ENGINE_CONFIG.baseline.baseALOSDays, 0.1),
      readmissionRatePct: jitter(ENGINE_CONFIG.baseline.baseReadmissionRatePct * 100, 0.15),
      delayedDischargeCount: Math.round(jitter(14 * cm, 0.3)),
      claimApprovalRatePct: clamp(jitter(ENGINE_CONFIG.baseline.baseClaimApprovalPct * 100, 0.08), 70, 97),
      claimRejectionRatePct: clamp(jitter(11, 0.2), 3, 25),
      avgSettlementDays: jitter(34, 0.15),
      pendingClaimsCount: Math.round(jitter(145, 0.2)),
      erWaitTimeMinutes: jitter(ENGINE_CONFIG.baseline.baseERWaitMinutes * (isCrisis(d) ? ENGINE_CONFIG.crisisEvent.erLoadMultiplier : 1), 0.2),
      erOccupancyPct: clamp(jitter(72 * cm, 0.12), 40, 100),
      erAdmissionRatePct: jitter(28, 0.15),
      patientSatisfactionScore: clamp(jitter(ENGINE_CONFIG.baseline.basePatientSatisfaction, 0.05), 3.0, 5.0),
      haiRatePer1000Days: jitter(ENGINE_CONFIG.baseline.baseHAIratePer1000, 0.2),
      mortalityRatePct: jitter(1.8, 0.2),
      otUtilizationPct: clamp(jitter(74, 0.12), 45, 95),
      staffAttendancePct: clamp(jitter(88, 0.06), 70, 98),
      hospitalHealthScore: clamp(jitter(72, 0.08), 45, 92),
    })
  }
  return snapshots
}

// ─── Alerts ───────────────────────────────────────────────────

function generateAlerts(): AlertRecord[] {
  return [
    {
      id: 'alert-001',
      timestamp: new Date(Date.now() - 1000 * 60 * 18).toISOString(),
      severity: 'critical',
      module: 'beds',
      title: 'ICU Occupancy at 94%',
      why: 'Post-dengue surge patients continue occupying ICU beds. 3 patients awaiting step-down but general ward at 89% capacity.',
      businessImpact: 'Emergency admissions may be diverted. Estimated revenue risk: ₹8.4L/day if diversions occur.',
      recommendedAction: 'Expedite discharge of 4 stable ICU patients to HDU. Alert Bed Management immediately.',
      relatedMetric: 'icuOccupancyPct',
      relatedValue: 94,
      threshold: 90,
      acknowledged: false,
      acknowledgedBy: null,
      resolvedAt: null,
      aiGenerated: true,
    },
    {
      id: 'alert-002',
      timestamp: new Date(Date.now() - 1000 * 60 * 45).toISOString(),
      severity: 'warning',
      module: 'insurance',
      title: 'New India Assurance Rejection Rate Spike',
      why: 'Rejection rate rose from 14% to 23% over past 2 weeks. Primary cause: coding mismatches in Cardiology ICD-10 submissions.',
      businessImpact: '₹38.2L in claims at risk. Average settlement delay up to 54 days.',
      recommendedAction: 'Audit Cardiology coding team. Schedule meeting with New India relationship manager.',
      relatedMetric: 'claimRejectionRatePct',
      relatedValue: 23,
      threshold: 15,
      acknowledged: false,
      acknowledgedBy: null,
      resolvedAt: null,
      aiGenerated: true,
    },
    {
      id: 'alert-003',
      timestamp: new Date(Date.now() - 1000 * 60 * 120).toISOString(),
      severity: 'warning',
      module: 'assets',
      title: 'PET-CT Scanner Below 50% Utilization',
      why: 'PET-CT running at 47% this week. Oncology appointment backlog cleared faster than expected. 3 idle slots per day.',
      businessImpact: 'Opportunity cost: ₹1.8L/day in unrealized revenue (₹60,000/scan × 3 idle slots).',
      recommendedAction: 'Open external referral slots for PET-CT. Contact 3 partnered oncology clinics.',
      relatedMetric: 'assetUtilizationPct',
      relatedValue: 47,
      threshold: 65,
      acknowledged: true,
      acknowledgedBy: 'COO',
      resolvedAt: null,
      aiGenerated: true,
    },
    {
      id: 'alert-004',
      timestamp: new Date(Date.now() - 1000 * 60 * 180).toISOString(),
      severity: 'info',
      module: 'revenue',
      title: 'Cardiology Revenue Up 12% WoW',
      why: 'Successful TAVI procedure pipeline and two new senior consultants onboarded driving volume increase.',
      businessImpact: 'Positive: Cardiology contributing 31% of total revenue vs 27% last quarter.',
      recommendedAction: 'Consider expanding Cardiology OT allocation from 3 to 4 slots on Tuesdays.',
      relatedMetric: 'revenueMTDvTargetPct',
      relatedValue: 12,
      threshold: 5,
      acknowledged: false,
      acknowledgedBy: null,
      resolvedAt: null,
      aiGenerated: true,
    },
    {
      id: 'alert-005',
      timestamp: new Date(Date.now() - 1000 * 60 * 240).toISOString(),
      severity: 'emergency',
      module: 'er',
      title: 'ER Wait Time Exceeding 45 Minutes',
      why: 'Saturday afternoon surge + 2 triage nurses on leave. P2/P3 patients backing up. 6 ambulances diverted in last 2 hours.',
      businessImpact: 'Reputational risk. Each diverted patient = ₹45,000 avg revenue lost. 6 diversions = ₹2.7L today.',
      recommendedAction: 'Activate ER surge protocol. Pull 2 nurses from General Medicine ward immediately.',
      relatedMetric: 'erWaitTimeMinutes',
      relatedValue: 48,
      threshold: 30,
      acknowledged: false,
      acknowledgedBy: null,
      resolvedAt: null,
      aiGenerated: true,
    },
  ]
}

// ─── Forecasts ────────────────────────────────────────────────

function generateForecasts(): ForecastRecord[] {
  const records: ForecastRecord[] = []
  const metrics: ForecastMetric[] = ['daily_revenue_inr','bed_occupancy_pct','icu_occupancy_pct','claim_rejection_rate']
  const baseValues: Record<ForecastMetric, number> = {
    daily_revenue_inr: 4200000,
    bed_occupancy_pct: 74,
    icu_occupancy_pct: 82,
    er_volume: 35,
    claim_rejection_rate: 11,
    staff_burnout_risk: 0.3,
    disease_surge_index: 1.0,
  }
  metrics.forEach(metric => {
    for (let d = 1; d <= 30; d++) {
      const base = baseValues[metric]
      const predicted = jitter(base, 0.05)
      const spread = base * 0.08
      records.push({
        date: format(addDays(new Date(), d), 'yyyy-MM-dd'),
        metric,
        predictedValue: predicted,
        lowerBound: predicted - spread,
        upperBound: predicted + spread,
        confidencePct: clamp(jitter(82, 0.1), 65, 95),
        model: 'ai_composite',
        generatedAt: new Date().toISOString(),
      })
    }
  })
  return records
}

// ─── Department Summaries ─────────────────────────────────────

function generateDeptSummaries(revenueRecords: RevenueRecord[]): DepartmentPerformanceSummary[] {
  return HOSPITAL_CONFIG.departments.map(dept => {
    const deptRev = revenueRecords.filter(r => r.date >= dateStr(29) && r.departmentId === dept.id)
    const totalRev = deptRev.reduce((s, r) => s + r.netAmountINR, 0)
    const score = clamp(jitter(72, 0.2), 40, 95)
    const insights = [
      'Strong surgical volume driving margin. Consider OT slot expansion.',
      'LOS above benchmark — review discharge protocol with department head.',
      'Insurance rejection rate elevated. Coding audit recommended.',
      'Consistent performer. Patient satisfaction above chain average.',
      'Underutilized beds in off-peak hours. Explore day-care procedure expansion.',
    ]
    return {
      departmentId: dept.id,
      departmentName: dept.name,
      period: 'monthly',
      revenueINR: Math.round(totalRev),
      revenueVsTargetPct: clamp(jitter(0, 0.15) * 100, -20, 25),
      revenueVsPrevPeriodPct: clamp(jitter(5, 0.8) * 10, -15, 30),
      grossMarginPct: clamp(jitter(28, 0.2), 10, 48),
      avgLOSDays: jitter(dept.avgLOSDays, 0.15),
      avgLOSVsBenchmarkDays: jitter(0.4, 1.5),
      bedOccupancyPct: clamp(jitter(74, 0.15), 40, 98),
      patientCount: deptRev.length,
      avgRevenuePerPatientINR: deptRev.length > 0 ? Math.round(totalRev / deptRev.length) : dept.avgPackageRateINR,
      claimApprovalRatePct: clamp(jitter(87, 0.1), 65, 98),
      patientSatisfactionScore: clamp(jitter(4.1, 0.1), 3.0, 5.0),
      otUtilizationPct: dept.category === 'surgical' ? clamp(jitter(74, 0.15), 45, 95) : null,
      readmissionRatePct: jitter(6.4, 0.3),
      performanceScore: score,
      trend: score > 75 ? 'improving' : score > 55 ? 'stable' : 'declining',
      aiInsight: insights[Math.floor(seededRandom() * insights.length)],
    }
  })
}

// ─── Payer Summaries ──────────────────────────────────────────

function generatePayerSummaries(claims: InsuranceClaim[]): PayerPerformanceSummary[] {
  return HOSPITAL_CONFIG.payers.map(payer => {
    const payerClaims = claims.filter(c => c.payerId === payer.id)
    const total = payerClaims.reduce((s, c) => s + c.claimedAmountINR, 0)
    const settled = payerClaims.filter(c => c.status === 'settled').reduce((s, c) => s + (c.settledAmountINR ?? 0), 0)
    const rejected = payerClaims.filter(c => c.status === 'rejected').reduce((s, c) => s + c.claimedAmountINR, 0)
    const recs = ['Escalate delayed claims to senior relationship manager.','Conduct documentation audit to reduce rejections.','Negotiate faster settlement SLA at next contract review.','Strong performer — expand empanelment coverage.']
    return {
      payerId: payer.id,
      payerName: payer.name,
      payerType: payer.type,
      period: 'monthly',
      totalClaimsSubmitted: payerClaims.length,
      totalClaimAmountINR: Math.round(total),
      approvedAmountINR: Math.round(total * 0.82),
      settledAmountINR: Math.round(settled),
      rejectedAmountINR: Math.round(rejected),
      pendingAmountINR: Math.round(total - settled - rejected),
      approvalRatePct: clamp((1 - payer.avgRejectionRate) * 100, 60, 98),
      rejectionRatePct: payer.avgRejectionRate * 100,
      avgSettlementDays: payer.avgSettlementDays,
      settlementEfficiencyScore: clamp(100 - payer.avgSettlementDays * 1.2 - payer.avgRejectionRate * 100, 30, 95),
      topRejectionReasons: [
        { reason: 'coding_mismatch', count: Math.round(payerClaims.length * 0.04), amountINR: Math.round(total * 0.03) },
        { reason: 'missing_documents', count: Math.round(payerClaims.length * 0.03), amountINR: Math.round(total * 0.02) },
      ],
      revenueContributionPct: payer.type === 'self_pay' ? 35 : payer.type === 'private_insurance' ? 30 : 20,
      cashFlowRisk: payer.avgSettlementDays > 45 ? 'high' : payer.avgSettlementDays > 30 ? 'medium' : 'low',
      aiRecommendation: recs[Math.floor(seededRandom() * recs.length)],
    }
  })
}

// ─── Main Generator ───────────────────────────────────────────

export function generateHospitalData(): HospitalDataset {
  faker.seed(ENGINE_CONFIG.seed)

  const doctors = generateDoctors()
  const revenueRecords = generateRevenueRecords(doctors)
  const patientRecords = generatePatientRecords(doctors)
  const bedRecords = generateBedRecords()
  const claims = generateClaims(patientRecords)
  const erRecords = generateERRecords()
  const assetUtilization = generateAssetUtilization()
  const safetyRecords = generateSafetyRecords()
  const operationalMetrics = generateOperationalMetrics()
  const staffRecords = generateStaffRecords()
  const kpiTimeline = generateKPITimeline(revenueRecords)
  const alerts = generateAlerts()
  const forecasts = generateForecasts()
  const departmentSummaries = generateDeptSummaries(revenueRecords)
  const payerSummaries = generatePayerSummaries(claims)

  return {
    config: HOSPITAL_CONFIG,
    doctors,
    revenueRecords,
    patientRecords,
    bedRecords,
    claims,
    erRecords,
    assetUtilization,
    safetyRecords,
    operationalMetrics,
    staffRecords,
    kpiTimeline,
    alerts,
    forecasts,
    departmentSummaries,
    payerSummaries,
    todayKPI: kpiTimeline[0],
  }
}

export const hospitalData = generateHospitalData()
