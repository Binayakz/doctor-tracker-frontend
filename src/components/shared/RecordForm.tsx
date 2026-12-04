import type {FormEvent} from 'react';
import {Plus, ShieldCheck} from 'lucide-react';
import type {Patient} from '@/lib/types';
import {DoctorPicker} from '@/components/doctors/DoctorPicker';

export function RecordForm({type, initial, doctorId, onSubmit, onCancel}: {
    type: 'doctor' | 'patient' | 'edit';
    initial?: Patient;
    doctorId?: string;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onCancel: () => void;
}) {
    const isDoctor = type === 'doctor';
    const isEdit = type === 'edit';
    return <form className="record-form" onSubmit={onSubmit}>{isDoctor ? <>
        <div className="form-grid"><label className="span-two">Full name<input name="name" placeholder="e.g. Dr. Maya Patel" required minLength={2}
                                                                               defaultValue=""/></label><label>Specialization<input
            name="specialization" placeholder="e.g. Cardiology" required/></label><label>Hospital<input name="hospital"
                                                                                                        placeholder="e.g. Northstar Medical"
                                                                                                        required/></label><label>Phone number<input
            name="phone" type="tel" placeholder="+1 (415) 555-0100" required/></label><label>Email address<input name="email" type="email"
                                                                                                                 placeholder="doctor@hospital.org"
                                                                                                                 required/></label></div>
    </> : <>
        <div className="form-grid"><label className="span-two">Patient name<input name="name" placeholder="Full name" required minLength={2}
                                                                                  defaultValue={initial?.name || ''}/></label><label>Age<input
            name="age" type="number" min="0" max="125" placeholder="Age" required defaultValue={initial?.age ?? ''}/></label><label>Gender<select
            name="gender" required defaultValue={initial?.gender || ''}>
            <option value="" disabled>Select gender</option>
            <option value="female">Female</option>
            <option value="male">Male</option>
            <option value="other">Other</option>
            <option value="prefer_not_to_say">Prefer not to say</option>
        </select></label><label className="span-two">Condition<input name="condition" placeholder="e.g. Hypertension" required minLength={2}
                                                                     defaultValue={initial?.condition || ''}/></label><label>Phone number<input
            name="phone" type="tel" placeholder="Optional" defaultValue={initial?.phone || ''}/></label><label>Email address<input name="email"
                                                                                                                                   type="email"
                                                                                                                                   placeholder="Optional"
                                                                                                                                   defaultValue={initial?.email || ''}/></label>{!isEdit && !doctorId &&
			<div className="span-two"><DoctorPicker/></div>}</div>
    </>}
        <div className="form-note"><ShieldCheck size={15}/> Information is stored securely and visible to authorized admins.</div>
        <div className="modal-actions">
            <button type="button" className="secondary-button" onClick={onCancel}>Cancel</button>
            <button className="primary-button"><Plus size={15}/> {isEdit ? 'Save changes' : `Add ${isDoctor ? 'doctor' : 'patient'}`}</button>
        </div>
    </form>;
}
