import type {Admin, Dashboard, Doctor, Patient} from './types';

export const demoAdmin: Admin = {
    id: 'demo-admin',
    name: 'Olivia Rhye',
    email: 'admin@doctortracker.app',
    role: 'admin',
};

const daysAgo = (days: number) => new Date(Date.now() - days * 86400000).toISOString();

export const demoDoctors: Doctor[] = [
    {
        _id: 'd1',
        name: 'Dr. Maya Patel',
        specialization: 'Cardiology',
        hospital: 'Northstar Medical',
        phone: '+1 (415) 555-0138',
        email: 'maya.patel@northstar.org',
        createdAt: daysAgo(1),
    },
    {
        _id: 'd2',
        name: 'Dr. Ethan Kim',
        specialization: 'Neurology',
        hospital: 'Cedar Valley Hospital',
        phone: '+1 (415) 555-0172',
        email: 'ethan.kim@cedarvalley.org',
        createdAt: daysAgo(4),
    },
    {
        _id: 'd3',
        name: 'Dr. Sophia Chen',
        specialization: 'Pediatrics',
        hospital: 'Northstar Medical',
        phone: '+1 (415) 555-0166',
        email: 'sophia.chen@northstar.org',
        createdAt: daysAgo(7),
    },
    {
        _id: 'd4',
        name: 'Dr. Noah Williams',
        specialization: 'Orthopedics',
        hospital: 'Summit Health Center',
        phone: '+1 (415) 555-0114',
        email: 'noah.williams@summit.org',
        createdAt: daysAgo(12),
    },
    {
        _id: 'd5',
        name: 'Dr. Ava Thompson',
        specialization: 'Dermatology',
        hospital: 'Harborview Clinic',
        phone: '+1 (415) 555-0191',
        email: 'ava.thompson@harborview.org',
        createdAt: daysAgo(17),
    },
    {
        _id: 'd6',
        name: 'Dr. Liam Garcia',
        specialization: 'Cardiology',
        hospital: 'Summit Health Center',
        phone: '+1 (415) 555-0108',
        email: 'liam.garcia@summit.org',
        createdAt: daysAgo(23),
    },
];

const patientSeed = [
    ['Amelia Wilson', 42, 'female', 'Hypertension', 'd1'],
    ['Oliver Brown', 58, 'male', 'Arrhythmia', 'd1'],
    ['Isabella Davis', 34, 'female', 'Migraine', 'd2'],
    ['James Miller', 67, 'male', 'Parkinson’s disease', 'd2'],
    ['Mia Anderson', 8, 'female', 'Asthma', 'd3'],
    ['Lucas Martin', 12, 'male', 'Seasonal allergies', 'd3'],
    ['Charlotte Lee', 51, 'female', 'Arthritis', 'd4'],
    ['Benjamin Clark', 39, 'male', 'Back pain', 'd4'],
    ['Harper Lewis', 28, 'female', 'Eczema', 'd5'],
    ['Elijah Walker', 45, 'male', 'Psoriasis', 'd5'],
    ['Evelyn Hall', 61, 'female', 'High cholesterol', 'd6'],
    ['William Young', 54, 'male', 'Hypertension', 'd6'],
    ['Sofia Allen', 31, 'female', 'Arrhythmia', 'd1'],
    ['Henry King', 9, 'male', 'Asthma', 'd3'],
    ['Ella Wright', 72, 'female', 'Arthritis', 'd4'],
    ['Jack Scott', 23, 'male', 'Eczema', 'd5'],
    ['Grace Green', 47, 'female', 'Migraine', 'd2'],
    ['Leo Baker', 64, 'male', 'High cholesterol', 'd6'],
];

export const demoPatients: Patient[] = patientSeed.map(
    ([name, age, gender, condition, doctor], index) => ({
        _id: `p${index + 1}`,
        name: String(name),
        age: Number(age),
        gender: String(gender),
        condition: String(condition),
        doctor: String(doctor),
        phone: `+1 (415) 555-${String(1000 + index * 17).padStart(4, '0')}`,
        email: `${String(name).toLowerCase().replace(' ', '.')}@example.com`,
        createdAt: daysAgo((index * 3) % 29),
    }),
);

export function demoDashboard(): Dashboard {
    const days = Array.from({length: 30}, (_, index) => {
        const date = new Date(Date.now() - (29 - index) * 86400000)
            .toISOString()
            .slice(0, 10);
        const patients = demoPatients.filter(
            (patient) => patient.createdAt.slice(0, 10) === date,
        ).length;
        const doctors = demoDoctors.filter(
            (doctor) => doctor.createdAt.slice(0, 10) === date,
        ).length;

        return {date, patients, doctors};
    });

    const patientsPerDoctor = demoDoctors
        .map((doctor) => ({
            doctorId: doctor._id,
            name: doctor.name,
            specialization: doctor.specialization,
            patientCount: demoPatients.filter((patient) => patient.doctor === doctor._id).length,
        }))
        .sort((first, second) => second.patientCount - first.patientCount);

    return {
        totals: {
            doctors: demoDoctors.length,
            patients: demoPatients.length,
        },
        patientsPerDoctor,
        daily: {
            patients: days.map(({date, patients}) => ({_id: date, count: patients})),
            doctors: days.map(({date, doctors}) => ({_id: date, count: doctors})),
        },
    };
}
