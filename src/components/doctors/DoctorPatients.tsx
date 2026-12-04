import {useEffect, useState} from 'react';
import {ChevronLeft, ChevronRight, Plus, Users} from 'lucide-react';
import {api, demoMode} from '@/lib/api';
import {demoPatients} from '@/lib/demo';
import type {Doctor, Patient} from '@/lib/types';
import {avatarTone, initials} from '@/lib/tracker-utils';

export function DoctorPatients({doctor, onAdd}: { doctor: Doctor; onAdd: () => void; }) {
    const [items, setItems] = useState<Patient[]>([]);
    const [loading, setLoading] = useState(true);
    const [page, setPage] = useState(1);
    const [pages, setPages] = useState(1);
    const [total, setTotal] = useState(0);
    const [error, setError] = useState('');
    useEffect(() => {
        let active = true;
        setLoading(true);
        setError('');
        if (demoMode) {
            const all = demoPatients.filter((patient) => patient.doctor === doctor._id);
            setTotal(all.length);
            setPages(Math.max(1, Math.ceil(all.length / 8)));
            setItems(all.slice((page - 1) * 8, page * 8));
            setLoading(false);
        } else api.doctorPatients(doctor._id, {page, limit: 8}).then((result) => {
            if (active) {
                setItems(result.items);
                setTotal(result.total);
                setPages(Math.max(1, result.pages));
            }
        }).catch((cause) => {
            if (active) setError(cause instanceof Error ? cause.message : 'Could not load patients');
        }).finally(() => {
            if (active) setLoading(false);
        });
        return () => {
            active = false;
        };
    }, [doctor._id, page]);
    return <div className="doctor-patients">
        <div className="doctor-modal-summary">
            <div className={`avatar avatar-medium tone-${avatarTone(doctor.name)}`}>{initials(doctor.name)}</div>
            <div><strong>{doctor.specialization}</strong><span>{doctor.hospital}</span></div>
            <span className="patient-total-pill"><Users size={13}/> {total}</span></div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <div className="doctor-patient-list" aria-live="polite">{loading ?
            <div className="table-loading"><span className="loading-line"/></div> : items.length ? items.map((patient) => <div
                    className="doctor-patient" key={patient._id}><span
                    className={`mini-avatar tone-${avatarTone(patient.name)}`}>{initials(patient.name)}</span>
                    <div><strong>{patient.name}</strong><span>{patient.condition}</span></div>
                    <small>{patient.age} yrs</small></div>) :
                <div className="empty-state"><span><Users size={18}/></span><strong>No patients yet</strong><p>Add the first patient to this care
                    team.</p></div>}</div>
        <div className="modal-actions">
            <div className="inline-pagination">
                <button type="button" className="page-button" disabled={page <= 1} onClick={() => setPage(page - 1)} aria-label="Previous patients">
                    <ChevronLeft size={15}/> Previous
                </button>
                <span>Page {page} of {pages}</span>
                <button type="button" className="page-button" disabled={page >= pages} onClick={() => setPage(page + 1)}
                        aria-label="Next patients">Next <ChevronRight size={15}/></button>
            </div>
            <button type="button" className="secondary-button" onClick={onAdd}><Plus size={15}/> Add patient</button>
        </div>
    </div>;
}
