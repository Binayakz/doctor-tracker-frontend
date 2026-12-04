import {useEffect, useRef, useState} from 'react';
import {api, demoMode} from '@/lib/api';
import {demoDoctors} from '@/lib/demo';
import type {Doctor} from '@/lib/types';

export function DoctorPicker() {
    const [term, setTerm] = useState('');
    const [selected, setSelected] = useState<Doctor | null>(null);
    const [results, setResults] = useState<Doctor[]>(demoMode ? demoDoctors.slice(0, 10) : []);
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    useEffect(() => {
        if (selected) return;
        let active = true;
        // Debounce doctor search to avoid requesting matches on every keystroke.
        const timer = window.setTimeout(async () => {
            setLoading(true);
            try {
                if (demoMode) {
                    const normalized = term.trim().toLowerCase();
                    setResults(demoDoctors.filter((doctor) => `${doctor.name} ${doctor.specialization} ${doctor.hospital}`.toLowerCase().includes(normalized)).slice(0, 10));
                } else {
                    const page = await api.doctors({page: 1, limit: 10, search: term.trim()});
                    if (active) setResults(page.items);
                }
            } catch {
                if (active) setResults([]);
            } finally {
                if (active) setLoading(false);
            }
        }, 180);
        return () => {
            active = false;
            window.clearTimeout(timer);
        };
    }, [term, selected]);
    const choose = (doctor: Doctor) => {
        setSelected(doctor);
        setTerm(`${doctor.name} · ${doctor.specialization}`);
        setOpen(false);
        inputRef.current?.setCustomValidity('');
    };
    return <div className="doctor-picker"><label htmlFor="doctor-search">Attending doctor</label><input ref={inputRef} id="doctor-search"
                                                                                                        type="search" role="combobox"
                                                                                                        aria-autocomplete="list" aria-expanded={open}
                                                                                                        aria-controls="doctor-options"
                                                                                                        autoComplete="off" required value={term}
                                                                                                        placeholder="Search by name or specialty"
                                                                                                        onFocus={() => setOpen(true)}
                                                                                                        onChange={(event) => {
                                                                                                            setTerm(event.target.value);
                                                                                                            setSelected(null);
                                                                                                            event.target.setCustomValidity('Select a doctor from the search results.');
                                                                                                            setOpen(true);
                                                                                                        }} onKeyDown={(event) => {
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            document.querySelector<HTMLButtonElement>('#doctor-options button')?.focus();
        }
        if (event.key === 'Escape') setOpen(false);
    }}/><input type="hidden" name="doctor" value={selected?._id || ''}/>{open &&
		<div className="doctor-picker-results" id="doctor-options" role="listbox" aria-label="Doctor search results">{loading ?
            <div className="picker-message">Searching doctors…</div> : results.length ? results.map((doctor) => <button type="button" role="option"
                                                                                                                        aria-selected={selected?._id === doctor._id}
                                                                                                                        key={doctor._id}
                                                                                                                        onClick={() => choose(doctor)}
                                                                                                                        onKeyDown={(event) => {
                                                                                                                            if (event.key === 'Escape') {
                                                                                                                                setOpen(false);
                                                                                                                                inputRef.current?.focus();
                                                                                                                            }
                                                                                                                        }}>
                    <strong>{doctor.name}</strong><span>{doctor.specialization} · {doctor.hospital}</span></button>) :
                <div className="picker-message">No doctors found. Add a doctor first.</div>}</div>}{selected &&
		<button className="picker-clear" type="button" onClick={() => {
            setSelected(null);
            setTerm('');
            setOpen(true);
            inputRef.current?.focus();
        }}>Change selection</button>}</div>;
}
