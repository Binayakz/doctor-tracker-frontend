import {ChevronDown, Filter, MoreHorizontal, Plus, Search, ShieldCheck} from 'lucide-react';
import {demoDoctors} from '@/lib/demo';
import type {Patient} from '@/lib/types';
import {avatarTone, humanDate, initials} from '@/lib/tracker-utils';
import {EmptyRow, Pagination, TableLoading} from '@/components/shared/TableComponents';

export function PatientsView({
                                 conditions,
                                 patients,
                                 busy,
                                 error,
                                 query,
                                 setQuery,
                                 conditionFilter,
                                 setConditionFilter,
                                 dateFrom,
                                 setDateFrom,
                                 dateTo,
                                 setDateTo,
                                 page,
                                 setPage,
                                 pages,
                                 total,
                                 onAdd,
                                 onEdit,
                                 onDelete
                             }: {
    conditions: string[];
    patients: Patient[];
    busy: boolean;
    error: string;
    query: string;
    setQuery: (value: string) => void;
    conditionFilter: string;
    setConditionFilter: (value: string) => void;
    dateFrom: string;
    setDateFrom: (value: string) => void;
    dateTo: string;
    setDateTo: (value: string) => void;
    page: number;
    setPage: (value: number) => void;
    pages: number;
    total: number;
    onAdd: () => void;
    onEdit: (patient: Patient) => void;
    onDelete: (patient: Patient) => void;
}) {
    return <>
        <div className="list-header">
            <div>
                <div className="eyebrow"><span className="eyebrow-line"/> PATIENT DIRECTORY</div>
                <h1>Patients <span className="title-count">{total}</span></h1><p className="page-intro">A thoughtful overview of every patient in your
                practice.</p></div>
            <button className="primary-button" onClick={onAdd}><Plus size={16}/> Add patient</button>
        </div>
        <div className="list-toolbar">
            <div className="search-field"><Search size={17}/><input aria-label="Search patients" value={query}
                                                                    onChange={(event) => setQuery(event.target.value)}
                                                                    placeholder="Search patients, conditions..."/></div>
            <label className="select-filter"><Filter size={15}/><select aria-label="Filter by patient condition" value={conditionFilter}
                                                                        onChange={(event) => setConditionFilter(event.target.value)}>
                <option value="">All conditions</option>
                {conditions.map((condition) => <option key={condition} value={condition}>{condition}</option>)}</select><ChevronDown
                size={14}/></label><label className="date-filter">From<input aria-label="Patients from date" type="date" value={dateFrom}
                                                                             onChange={(event) => setDateFrom(event.target.value)}/></label><label
            className="date-filter">To<input aria-label="Patients to date" type="date" value={dateTo}
                                             onChange={(event) => setDateTo(event.target.value)}/></label>
            <button className="filter-button" onClick={() => {
                setQuery('');
                setConditionFilter('');
                setDateFrom('');
                setDateTo('');
            }}>Clear
            </button>
            <span className="toolbar-spacer"/><span className="showing-label"
                                                    aria-live="polite">Showing <strong>{total ? (page - 1) * 8 + 1 : 0}–{Math.min(page * 8, total)}</strong> of <strong>{total}</strong></span>
        </div>
        {error && <div className="error-banner" role="alert">{error}</div>}
        <section className="card table-card">
            <div className="table-scroll" role="region" aria-label="Patients table" tabIndex={0}>
                <table>
                    <caption className="sr-only">Patient directory results</caption>
                    <thead>
                    <tr>
                        <th scope="col">PATIENT</th>
                        <th scope="col">CONDITION</th>
                        <th scope="col">AGE / GENDER</th>
                        <th scope="col">DOCTOR</th>
                        <th scope="col">CONTACT</th>
                        <th scope="col">ADDED</th>
                        <th scope="col"><span className="sr-only">Actions</span></th>
                    </tr>
                    </thead>
                    <tbody>{busy ? <TableLoading columns={7}/> : patients.length ? patients.map((patient) => {
                        const doctor = typeof patient.doctor === 'string' ? demoDoctors.find((item) => item._id === patient.doctor) : patient.doctor;
                        return <tr key={patient._id}>
                            <td data-label="Patient">
                                <div className="person-cell">
                                    <div className={`avatar avatar-table tone-${avatarTone(patient.name)}`}>{initials(patient.name)}</div>
                                    <div><strong>{patient.name}</strong><small>{patient.email || 'No email provided'}</small></div>
                                </div>
                            </td>
                            <td data-label="Condition"><span
                                className={`condition-chip condition-${avatarTone(patient.condition)}`}><i/>{patient.condition}</span></td>
                            <td data-label="Age / gender"><span className="age-gender">{patient.age}
                                <i>·</i> {patient.gender.replaceAll('_', ' ')}</span></td>
                            <td data-label="Doctor">
                                <div className="doctor-cell"><span
                                    className={`mini-avatar tone-${avatarTone(doctor?.name || 'Doctor')}`}>{initials(doctor?.name || 'Doctor')}</span><span>{doctor?.name || '—'}</span>
                                </div>
                            </td>
                            <td data-label="Contact"><span className="contact-text">{patient.phone || '—'}</span></td>
                            <td className="date-cell" data-label="Added">{humanDate(patient.createdAt)}</td>
                            <td data-label="Actions">
                                <div className="row-actions">
                                    <button className="icon-button row-menu" aria-label={`Patient actions for ${patient.name}`} aria-haspopup="true">
                                        <MoreHorizontal size={18}/></button>
                                    <div className="action-popover">
                                        <button onClick={() => onEdit(patient)}>Edit details</button>
                                        <button className="danger-action" onClick={() => onDelete(patient)}>Remove patient</button>
                                    </div>
                                </div>
                            </td>
                        </tr>;
                    }) : <EmptyRow columns={7} text="No patients match those filters. Try a different search or add a patient."/>}</tbody>
                </table>
            </div>
            <Pagination page={page} pages={pages} setPage={setPage}/></section>
        <div className="list-footnote"><ShieldCheck size={15}/> Patient records contain sensitive information. Access is restricted to administrators.
        </div>
    </>;
}
