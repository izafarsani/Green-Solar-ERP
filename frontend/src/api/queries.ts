import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "./client";
import type {
  DashboardStats,
  HealthResponse,
  Lead,
  LeadStatus,
  PropertyType,
  SiteSurvey,
  SurveyStatus,
} from "../types/crm";

export const queryKeys = {
  health: ["health"] as const,
  stats: ["dashboard-stats"] as const,
  leads: (status?: string, search?: string) => ["leads", { status, search }] as const,
  surveys: (status?: string) => ["surveys", { status }] as const,
};

export function useHealth() {
  return useQuery({
    queryKey: queryKeys.health,
    queryFn: () => apiRequest<HealthResponse>("/api/health"),
    refetchInterval: 30_000,
    retry: 1,
  });
}

export function useDashboardStats() {
  return useQuery({
    queryKey: queryKeys.stats,
    queryFn: async () => {
      const res = await apiRequest<{ data: DashboardStats; cached: boolean }>("/api/leads/stats");
      return res;
    },
  });
}

export function useLeads(status?: string, search?: string) {
  const params = new URLSearchParams();
  if (status) params.set("status", status);
  if (search) params.set("search", search);
  const qs = params.toString();

  return useQuery({
    queryKey: queryKeys.leads(status, search),
    queryFn: async () => {
      const res = await apiRequest<{ data: Lead[]; cached: boolean }>(
        `/api/leads${qs ? `?${qs}` : ""}`,
      );
      return res;
    },
  });
}

export interface CreateLeadPayload {
  fullName: string;
  email?: string;
  phone: string;
  company?: string;
  city?: string;
  address?: string;
  propertyType?: PropertyType;
  estimatedKw?: number;
  monthlyBillUsd?: number;
  status?: LeadStatus;
  source?: string;
  notes?: string;
}

export function useCreateLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateLeadPayload) =>
      apiRequest<{ data: Lead }>("/api/leads", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: queryKeys.stats });
    },
  });
}

export function useUpdateLeadStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: LeadStatus }) =>
      apiRequest<{ data: Lead }>(`/api/leads/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: queryKeys.stats });
    },
  });
}

export function useDeleteLead() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: string) =>
      apiRequest<void>(`/api/leads/${id}`, {
        method: "DELETE",
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: queryKeys.stats });
      qc.invalidateQueries({ queryKey: ["surveys"] });
    },
  });
}

export function useSurveys(status?: string) {
  const qs = status ? `?status=${encodeURIComponent(status)}` : "";
  return useQuery({
    queryKey: queryKeys.surveys(status),
    queryFn: async () => {
      const res = await apiRequest<{ data: SiteSurvey[] }>(`/api/surveys${qs}`);
      return res.data;
    },
  });
}

export interface CreateSurveyPayload {
  leadId: string;
  scheduledAt: string;
  surveyorName: string;
  roofType?: string;
  roofAreaSqm?: number;
  recommendedKw?: number;
  shadingNotes?: string;
}

export function useCreateSurvey() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (payload: CreateSurveyPayload) =>
      apiRequest<{ data: SiteSurvey }>("/api/surveys", {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["surveys"] });
      qc.invalidateQueries({ queryKey: ["leads"] });
      qc.invalidateQueries({ queryKey: queryKeys.stats });
    },
  });
}

export function useUpdateSurveyStatus() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: SurveyStatus }) =>
      apiRequest<{ data: SiteSurvey }>(`/api/surveys/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status }),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["surveys"] });
      qc.invalidateQueries({ queryKey: queryKeys.stats });
    },
  });
}
