import {ChevronDown, Filter, MoreHorizontal, Plus, Search, ShieldCheck, Users} from 'lucide-react';
import type {Doctor} from '@/lib/types';
import {EmptyRow, Pagination, TableLoading} from '@/components/shared/TableComponents';
import {avatarTone, humanDate, initials} from '@/lib/tracker-utils';

export function DoctorsView({
                                doctors,
                                specializations,
                                busy,
                                error,
                                query,
                                setQuery,
                                specializationFilter,
                                setSpecializationFilter,
                                dateFrom,
                                setDateFrom,
                                dateTo,
                                setDateTo,
                                page,
                                setPage,
                                pages,
                                total,
                                onAdd,
                                onView
                            }: {
    doctors: Doctor[];
    specializations: string[];
    busy: boolean;
    error: string;
    query: string;
    setQuery: (value: string) => void;
    specializationFilter: string;
    setSpecializationFilter: (value: string) => void;
    dateFrom: string;
    setDateFrom: (value: string) => void;
    dateTo: string;
    setDateTo: (value: string) => void;
    page: number;
    setPage: (value: number) => void;
    pages: number;
    total: number;
    onAdd: () => void;
    onView: (doctor: Doctor) => void;
}) {
    return <>
        <div className="list-header">
            <div>
                <div className="eyebrow"><span className="eyebrow-line"/> YOUR CARE TEAM</div>
                <h1>Doctors <span className="title-count">{total}</span></h1><p className="page-intro">Manage your providers and the patients under
                their care.</p></div>
            <button className="primary-button" onClick={onAdd}><Plus size={16}/> Add doctor</button>
        </div>
        <div className="list-toolbar">
            <div className="search-field"><Search size={17}/><input aria-label="Search doctors" value={query}
                                                                    onChange={(event) => setQuery(event.target.value)}
                                                                    placeholder="Search doctors, specialties..."/></div>
            <label className="select-filter"><Filter size={15}/><select aria-label="Filter by specialization" value={specializationFilter}
                                                                        onChange={(event) => setSpecializationFilter(event.target.value)}>
                <option value="">All specialties</option>
                {specializations.map((item) => <option key={item} value={item}>{item}</option>)}</select><ChevronDown size={14}/></label><label
            className="date-filter">From<input aria-label="Doctors from date" type="date" value={dateFrom}
                                               onChange={(event) => setDateFrom(event.target.value)}/></label><label className="date-filter">To<input
            aria-label="Doctors to date" type="date" value={dateTo} onChange={(event) => setDateTo(event.target.value)}/></label>
            <button className="filter-button" onClick={() => {
                setQuery('');
                setSpecializationFilter('');
                setDateFrom('');
                setDateTo('');
            }}>Clear
            </button>
            <span className="toolbar-spacer"/><span className="showing-label"
                                                    aria-live="polite">Showing <strong>{total ? (page - 1) * 8 + 1 : 0}–{Math.min(page * 8, total)}</strong> of <strong>{total}</strong></span>
        </div>
        {error && <div className="error-banner" role="alert">{error}</div>}
        <section className="card table-card">
            <div className="table-scroll" role="region" aria-label="Doctors table" tabIndex={0}>
                <table>
                    <caption className="sr-only">Doctor directory results</caption>
                    <thead>
                    <tr>
                        <th scope="col">DOCTOR</th>
                        <th scope="col">SPECIALIZATION</th>
                        <th scope="col">HOSPITAL</th>
                        <th scope="col">CONTACT</th>
                        <th scope="col">PATIENTS</th>
                        <th scope="col">ADDED</th>
                        <th scope="col"><span className="sr-only">Actions</span></th>
                    </tr>
                    </thead>
                    <tbody>{busy ? <TableLoading columns={7}/> : doctors.length ? doctors.map((doctor) => <tr key={doctor._id}>
                        <td data-label="Doctor">
                            <div className="person-cell">
                                <div className={`avatar avatar-table tone-${avatarTone(doctor.name)}`}>{initials(doctor.name)}</div>
                                <div><strong>{doctor.name}</strong><small>{doctor.email}</small></div>
                            </div>
                        </td>
                        <td data-label="Specialization"><span className="specialty-chip">{doctor.specialization}</span></td>
                        <td data-label="Hospital">{doctor.hospital}</td>
                        <td data-label="Contact"><span className="contact-text">{doctor.phone}</span></td>
                        <td data-label="Patients">
                            <button className="patient-count-link" aria-label={`View ${doctor.patientCount ?? 0} patients for ${doctor.name}`}
                                    onClick={() => onView(doctor)}><Users size={14}/> {doctor.patientCount ?? 0} patients
                            </button>
                        </td>
                        <td className="date-cell" data-label="Added">{humanDate(doctor.createdAt)}</td>
                        <td data-label="Actions">
                            <button className="icon-button row-menu" aria-label={`View ${doctor.name} patients`} onClick={() => onView(doctor)}>
                                <MoreHorizontal size={18}/></button>
                        </td>
                    </tr>) : <EmptyRow columns={7} text="No doctors found. Try a different search or add your first doctor."/>}</tbody>
                </table>
            </div>
            <Pagination page={page} pages={pages} setPage={setPage}/></section>
        <div className="list-footnote"><ShieldCheck size={15}/> Doctor information is only visible to authorized workspace administrators.</div>
    </>;
}
