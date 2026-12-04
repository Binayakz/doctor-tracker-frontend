import type {Admin, Dashboard, Doctor, PageResult, Patient} from './types';

const baseUrl = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api/v1')
    .replace(/\/$/, '');

export const demoMode = process.env.NEXT_PUBLIC_DEMO_MODE === 'true';

type ApiResponse<T> = {
    success: boolean;
    data?: T;
    message?: string;
    pagination?: {
        page: number;
        limit: number;
        total: number;
        pages: number;
    };
};

async function request<T>(path: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
    const response = await fetch(`${baseUrl}${path}`, {
        ...options,
        credentials: 'include',
        headers: {
            'Content-Type': 'application/json',
            ...options.headers,
        },
    });

    const payload = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(payload.message || `Request failed (${response.status})`);
    }

    return payload;
}

function qs(params: Record<string, string | number | undefined>) {
    const search = new URLSearchParams();

    Object.entries(params).forEach(([key, value]) => {
        if (value !== undefined && value !== '') {
            search.set(key, String(value));
        }
    });

    return search.toString();
}

export const api = {
    async login(email: string, password: string) {
        const result = await request<{ admin: Admin; }>('/auth/login', {
            method: 'POST',
            body: JSON.stringify({email, password}),
        });

        return result.data!.admin;
    },

    async me() {
        const result = await request<{ admin: Admin; }>('/auth/me');
        return result.data!.admin;
    },

    async logout() {
        return request('/auth/logout', {method: 'POST'});
    },

    async dashboard() {
        const result = await request<Dashboard>('/dashboard');
        return result.data!;
    },

    async doctors(params: Record<string, string | number | undefined>): Promise<PageResult<Doctor>> {
        const result = await request<{ doctors: Doctor[]; }>(`/doctors?${qs(params)}`);

        return {
            items: result.data!.doctors,
            ...result.pagination!,
        };
    },

    async doctorSpecializations() {
        const result = await request<{ specializations: string[]; }>('/doctors/filters');
        return result.data!.specializations;
    },

    async patients(params: Record<string, string | number | undefined>): Promise<PageResult<Patient>> {
        const result = await request<{ patients: Patient[]; }>(`/patients?${qs(params)}`);

        return {
            items: result.data!.patients,
            ...result.pagination!,
        };
    },

    async patientConditions() {
        const result = await request<{ conditions: string[]; }>('/patients/filters');
        return result.data!.conditions;
    },

    async doctorPatients(
        id: string,
        params: Record<string, string | number | undefined>,
    ): Promise<PageResult<Patient>> {
        const result = await request<{ patients: Patient[]; }>(
            `/doctors/${id}/patients?${qs(params)}`,
        );

        return {
            items: result.data!.patients,
            ...result.pagination!,
        };
    },

    async createDoctor(data: Omit<Doctor, '_id' | 'createdAt'>) {
        return request('/doctors', {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    async createPatient(doctorId: string, data: Record<string, unknown>) {
        return request(`/doctors/${doctorId}/patients`, {
            method: 'POST',
            body: JSON.stringify(data),
        });
    },

    async updatePatient(id: string, data: Record<string, unknown>) {
        return request(`/patients/${id}`, {
            method: 'PATCH',
            body: JSON.stringify(data),
        });
    },

    async deletePatient(id: string) {
        return request(`/patients/${id}`, {method: 'DELETE'});
    },
};
