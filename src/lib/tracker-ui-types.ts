import type {Doctor, Patient} from './types';

export type Section = 'Overview' | 'Doctors' | 'Patients';

export type ModalState =
    | { type: 'doctor' }
    | { type: 'patient'; doctorId?: string }
    | { type: 'edit'; patient: Patient }
    | { type: 'patients'; doctor: Doctor }
    | null;
