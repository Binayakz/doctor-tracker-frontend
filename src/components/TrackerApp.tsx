'use client';

import {type FormEvent, useCallback, useEffect, useState} from 'react';
import {
    Bell,
    CalendarDays,
    Check,
    ChevronDown,
    CircleHelp,
    FileBarChart2,
    HeartPulse,
    LayoutDashboard,
    LogOut,
    Menu,
    Settings2,
    ShieldCheck,
    Stethoscope,
    Users,
    X,
} from 'lucide-react';
import {api, demoMode} from '@/lib/api';
import {useAuth} from '@/hooks/useAuth';
import {useTrackerData} from '@/hooks/useTrackerData';
import type {Patient} from '@/lib/types';
import {NavItem} from '@/components/app/NavItem';
import {LoginScreen} from '@/components/auth/LoginScreen';
import {Overview} from '@/components/dashboard/Overview';
import {DoctorPatients} from '@/components/doctors/DoctorPatients';
import {DoctorsView} from '@/components/doctors/DoctorsView';
import {PatientsView} from '@/components/patients/PatientsView';
import {Modal} from '@/components/shared/Modal';
import {RecordForm} from '@/components/shared/RecordForm';
import {initials} from '@/lib/tracker-utils';
import type {ModalState, Section} from '@/lib/tracker-ui-types';


export function TrackerApp() {
    const [section, setSection] = useState<Section>('Overview');
    const {admin, setAdmin, authReady, loginBusy, loginError, login, logout, apiConnected, setApiConnected} = useAuth();
    const [mobileNav, setMobileNav] = useState(false);
    const [modal, setModal] = useState<ModalState>(null);
    const [toast, setToast] = useState('');
    const [query, setQuery] = useState('');
    const [searchQuery, setSearchQuery] = useState('');
    const [conditionFilter, setConditionFilter] = useState('');
    const [specializationFilter, setSpecializationFilter] = useState('');
    const [dateFrom, setDateFrom] = useState('');
    const [dateTo, setDateTo] = useState('');
    const [page, setPage] = useState(1);
    const [chartRange, setChartRange] = useState(14);
    const handleUnauthorized = useCallback(() => setAdmin(null), [setAdmin]);
    const {
        rows,
        directoryDoctors,
        specializations,
        setSpecializations,
        availableConditions,
        patients,
        dashboard,
        setDashboard,
        total,
        pages,
        busy,
        error,
        load
    } = useTrackerData({
        admin, section, searchQuery, conditionFilter, specializationFilter, dateFrom, dateTo, page,
        onUnauthorized: handleUnauthorized,
        onApiConnectionChange: setApiConnected,
    });

    const notify = (message: string) => {
        setToast(message);
        window.setTimeout(() => setToast(''), 3000);
    };

    useEffect(() => {
        // Wait for typing to pause before using the search term in a data request.
        const timeout = window.setTimeout(() => setSearchQuery(query.trim()), 250);
        return () => window.clearTimeout(timeout);
    }, [query]);

    useEffect(() => {
        setPage(1);
    }, [section, query, conditionFilter, specializationFilter, dateFrom, dateTo]);

    const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        const values = new FormData(event.currentTarget);
        await login(String(values.get('email')), String(values.get('password')));
    };

    const handleLogout = logout;

    const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (!modal) return;
        const values = Object.fromEntries(new FormData(event.currentTarget).entries());
        try {
            if (demoMode) {
                notify(modal.type === 'edit' ? 'Patient details updated' : modal.type === 'doctor' ? 'Doctor added to directory' : 'Patient added to roster');
            } else if (modal.type === 'doctor') {
                await api.createDoctor({
                    name: String(values.name),
                    specialization: String(values.specialization),
                    hospital: String(values.hospital),
                    phone: String(values.phone),
                    email: String(values.email)
                });
                const updatedSpecializations = await api.doctorSpecializations();
                setSpecializations(updatedSpecializations);
                notify('Doctor added to directory');
            } else if (modal.type === 'patient') {
                const {doctor: selectedDoctor, ...patientValues} = values;
                await api.createPatient(modal.doctorId || String(selectedDoctor), {...patientValues, age: Number(values.age)});
                notify('Patient added to roster');
            } else if (modal.type === 'edit') {
                const payload = Object.fromEntries(Object.entries(values).filter(([, value]) => value !== ''));
                await api.updatePatient(modal.patient._id, {...payload, age: Number(values.age)});
                notify('Patient details updated');
            }
            if (!demoMode) setDashboard(await api.dashboard());
            setModal(null);
            void load();
        } catch (cause) {
            notify(cause instanceof Error ? cause.message : 'Could not save record');
        }
    };

    const handleDelete = async (patient: Patient) => {
        if (!window.confirm(`Remove ${patient.name} from the patient list?`)) return;
        try {
            if (!demoMode) {
                await api.deletePatient(patient._id);
                setDashboard(await api.dashboard());
            }
            notify(`${patient.name} removed`);
            void load();
        } catch (cause) {
            notify(cause instanceof Error ? cause.message : 'Could not delete patient');
        }
    };

    if (!authReady) return <div className="auth-loading">
        <div className="brand-mark"><HeartPulse size={22}/></div>
        <span className="loading-line"/></div>;
    if (!admin) return <LoginScreen onSubmit={handleLogin} busy={loginBusy} error={loginError}/>;

    return <div className="app-shell">
        <aside className={`sidebar ${mobileNav ? 'sidebar-open' : ''}`}>
            <a className="brand" href="#home" onClick={() => setSection('Overview')}><span className="brand-mark"><HeartPulse size={22}
                                                                                                                              strokeWidth={2.2}/></span><span
                className="brand-name">doctor<span>tracker</span></span><span className="brand-tag">ADMIN</span></a>
            <div className="workspace-switch">
                <div className="workspace-icon"><Stethoscope size={17}/></div>
                <div className="workspace-copy"><strong>Northstar Health</strong><span>Workspace</span></div>
                <ChevronDown size={15}/></div>
            <div className="nav-label">WORKSPACE</div>
            <nav className="main-nav" aria-label="Main navigation">
                <NavItem icon={<LayoutDashboard size={18}/>} label="Overview" active={section === 'Overview'} onClick={() => {
                    setSection('Overview');
                    setMobileNav(false);
                }}/>
                <NavItem icon={<Stethoscope size={18}/>} label="Doctors" active={section === 'Doctors'} count={dashboard.totals.doctors}
                         onClick={() => {
                             setSection('Doctors');
                             setMobileNav(false);
                         }}/>
                <NavItem icon={<Users size={18}/>} label="Patients" active={section === 'Patients'} count={dashboard.totals.patients} onClick={() => {
                    setSection('Patients');
                    setMobileNav(false);
                }}/>
                <button className="nav-item" onClick={() => notify('Reports are coming soon')}><FileBarChart2 size={18}/><span>Reports</span><span
                    className="nav-new">NEW</span></button>
            </nav>
            <div className="nav-label nav-label-lower">PREFERENCES</div>
            <nav className="main-nav">
                <button className="nav-item" onClick={() => notify('Settings are coming soon')}><Settings2 size={18}/><span>Settings</span></button>
                <button className="nav-item" onClick={() => notify('Help center is coming soon')}><CircleHelp size={18}/><span>Help center</span>
                </button>
            </nav>
            <div className="sidebar-bottom">
                <div className="upgrade-card">
                    <div className="upgrade-icon"><ShieldCheck size={17}/></div>
                    <strong>Your data, protected</strong><p>Patient information is private and visible only to authorized administrators.</p>
                    <span><span
                        className="status-dot"/> {demoMode ? 'Synthetic preview data' : apiConnected === false ? 'API connection issue' : apiConnected ? 'API connected' : 'Checking API'}</span>
                </div>
                <div className="profile-row">
                    <div className="avatar avatar-profile">{initials(admin.name)}</div>
                    <div className="profile-copy"><strong>{admin.name}</strong><span>Administrator</span></div>
                    <button className="icon-button profile-menu" aria-label="Sign out" onClick={handleLogout}><LogOut size={16}/></button>
                </div>
            </div>
        </aside>
        {mobileNav && <button className="nav-scrim" aria-label="Close menu" onClick={() => setMobileNav(false)}/>}
        <main className="main-panel">
            <header className="topbar">
                <button className="icon-button mobile-menu" aria-label="Open navigation" onClick={() => setMobileNav(true)}><Menu size={19}/></button>
                <div className="breadcrumbs"><span>Workspace</span><span className="crumb-slash">/</span><strong>{section}</strong></div>
                <div className="topbar-right"><span className="today-label"><CalendarDays
                    size={15}/> {new Date().toLocaleDateString('en-US', {weekday: 'short', month: 'short', day: 'numeric'})}</span><span
                    className="topbar-divider"/>
                    <button className="icon-button notification-button" aria-label="Notifications" onClick={() => notify('You’re all caught up')}>
                        <Bell size={18}/><i/></button>
                    <div className="avatar top-avatar">{initials(admin.name)}</div>
                </div>
            </header>
            <div className="page-content">
                {section === 'Overview' ?
                    <Overview dashboard={dashboard} adminName={admin.name} doctors={directoryDoctors} setSection={setSection} chartRange={chartRange}
                              setChartRange={setChartRange} onAddDoctor={() => setModal({type: 'doctor'})}
                              onAddPatient={() => setModal({type: 'patient'})} busy={busy} error={error}/> : section === 'Doctors' ?
                        <DoctorsView doctors={rows} specializations={specializations} busy={busy} error={error} query={query} setQuery={setQuery}
                                     specializationFilter={specializationFilter} setSpecializationFilter={setSpecializationFilter} dateFrom={dateFrom}
                                     setDateFrom={setDateFrom} dateTo={dateTo} setDateTo={setDateTo} page={page} setPage={setPage} pages={pages}
                                     total={total} onAdd={() => setModal({type: 'doctor'})}
                                     onView={(doctor) => setModal({type: 'patients', doctor})}/> :
                        <PatientsView conditions={availableConditions} patients={patients} busy={busy} error={error} query={query} setQuery={setQuery}
                                      conditionFilter={conditionFilter} setConditionFilter={setConditionFilter} dateFrom={dateFrom}
                                      setDateFrom={setDateFrom} dateTo={dateTo} setDateTo={setDateTo} page={page} setPage={setPage} pages={pages}
                                      total={total} onAdd={() => setModal({type: 'patient'})} onEdit={(patient) => setModal({type: 'edit', patient})}
                                      onDelete={handleDelete}/>}
            </div>
            <footer className="footer"><span>© {new Date().getFullYear()} DoctorTracker</span><span className="footer-links"><a href="#privacy"
                                                                                                                                onClick={(e) => {
                                                                                                                                    e.preventDefault();
                                                                                                                                    notify('Privacy center coming soon');
                                                                                                                                }}>Privacy</a><a
                href="#terms" onClick={(e) => {
                e.preventDefault();
                notify('Terms coming soon');
            }}>Terms</a><span className="api-status"><span
                className="status-dot"/> {demoMode ? 'Preview mode' : apiConnected === false ? 'Connection issue' : apiConnected ? 'Connected' : 'Connecting'}</span></span>
            </footer>
        </main>
        {modal && <Modal
			title={modal.type === 'doctor' ? 'Add a doctor' : modal.type === 'edit' ? 'Edit patient' : modal.type === 'patients' ? `${modal.doctor.name}’s patients` : 'Add a patient'}
			onClose={() => setModal(null)}>{modal.type === 'patients' ?
            <DoctorPatients doctor={modal.doctor} onAdd={() => setModal({type: 'patient', doctorId: modal.doctor._id})}/> :
            <RecordForm type={modal.type} initial={modal.type === 'edit' ? modal.patient : undefined}
                        doctorId={modal.type === 'patient' ? modal.doctorId : undefined} onSubmit={handleSubmit}
                        onCancel={() => setModal(null)}/>}</Modal>}
        {toast && <div className="toast" role="status" aria-live="polite"><span className="toast-check"><Check size={15}/></span>{toast}
			<button onClick={() => setToast('')} aria-label="Dismiss notification"><X size={15}/></button>
		</div>}
    </div>;
}
