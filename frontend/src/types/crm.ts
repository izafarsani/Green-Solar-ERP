export type LeadStatus =
  | "NEW"
  | "CONTACTED"
  | "SURVEY_SCHEDULED"
  | "PROPOSAL_SENT"
  | "WON"
  | "LOST";

export type SurveyStatus = "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED";

export type PropertyType = "RESIDENTIAL" | "COMMERCIAL" | "INDUSTRIAL" | "AGRICULTURAL";

export interface Lead {
  id: string;
  fullName: string;
  email: string | null;
  phone: string;
  company: string | null;
  city: string | null;
  address: string | null;
  propertyType: PropertyType;
  estimatedKw: number | null;
  monthlyBillUsd: number | null;
  status: LeadStatus;
  source: string | null;
  notes: string | null;
  createdAt: string;
  updatedAt: string;
  _count?: {
    siteSurveys: number;
  };
}

export interface SiteSurvey {
  id: string;
  leadId: string;
  scheduledAt: string;
  surveyorName: string;
  status: SurveyStatus;
  roofType: string | null;
  roofAreaSqm: number | null;
  shadingNotes: string | null;
  recommendedKw: number | null;
  findings: string | null;
  createdAt: string;
  updatedAt: string;
  lead: {
    id: string;
    fullName: string;
    company: string | null;
    city: string | null;
    phone: string;
  };
}

export interface DashboardStats {
  totalLeads: number;
  wonLeads: number;
  totalSurveys: number;
  scheduledSurveys: number;
  pipelineKw: number;
}

export interface HealthResponse {
  status: "ok" | "degraded";
  service: string;
  timestamp: string;
  database: "connected" | "disconnected";
  redis: "connected" | "not_configured" | "error";
}
