export type Doctor = {
    _id: string;
    name: string;
    specialization: string;
    hospital: string;
    phone: string;
    email: string;
    createdAt: string;
    patientCount?: number;
};

export type Patient = {
    _id: string;
    name: string;
    age: number;
    gender: string;
    condition: string;
    phone?: string;
    email?: string;
    doctor: Doctor | string;
    createdAt: string;
};

export type Admin = {
    id: string;
    name: string;
    email: string;
    role: string;
};

export type Dashboard = {
    totals: {
        doctors: number;
        patients: number;
    };
    patientsPerDoctor: {
        doctorId: string;
        name: string;
        specialization: string;
        patientCount: number;
    }[];
    daily: {
        patients: { _id: string; count: number; }[];
        doctors: { _id: string; count: number; }[];
    };
};

export type PageResult<T> = {
    items: T[];
    page: number;
    limit: number;
    total: number;
    pages: number;
};
