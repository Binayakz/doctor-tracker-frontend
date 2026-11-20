'use client';

import {FormEvent, useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
    Activity,
    ArrowRight,
    ArrowUpRight,
    Bell,
    CalendarDays,
    Check,
    ChevronDown,
    ChevronLeft,
    ChevronRight,
    CircleHelp,
    ClipboardList,
    Clock3,
    FileBarChart2,
    Filter,
    HeartPulse,
    LayoutDashboard,
    LogOut,
    Menu,
    MoreHorizontal,
    Plus,
    Search,
    Settings2,
    ShieldCheck,
    Stethoscope,
    Users,
    X,
} from 'lucide-react';
import {Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import {api, demoMode} from '@/lib/api';
import {activitySeries, sumRecentActivity} from '@/lib/analytics';
import {demoAdmin, demoDashboard, demoDoctors, demoPatients} from '@/lib/demo';
import type {Admin, Dashboard, Doctor, Patient} from '@/lib/types';

type Section = 'Overview' | 'Doctors' | 'Patients';
type ModalState = { type: 'doctor' } | { type: 'patient'; doctorId?: string } | { type: 'edit'; patient: Patient } | {
    type: 'patients';
    doctor: Doctor
} | null;
const initials = (name: string) => name.replace(/^Dr\.\s*/, '').split(' ').map((part) => part[0]).slice(0, 2).join('').toUpperCase();
const palette = ['lavender', 'mint', 'peach', 'blue', 'rose', 'sand'];
const avatarTone = (text: string) => palette[text.split('').reduce((n, char) => n + char.charCodeAt(0), 0) % palette.length];
const humanDate = (date: string) => new Date(date).toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'});
const greeting = () => new Date().getHours() < 12 ? 'Good morning' : new Date().getHours() < 17 ? 'Good afternoon' : 'Good evening';

export function TrackerApp() {
    const [section, setSection] = useState<Section>('Overview');
    const [admin, setAdmin] = useState<Admin | null>(demoMode ? demoAdmin : null);
    const [authReady, setAuthReady] = useState(demoMode);
    const [loginBusy, setLoginBusy] = useState(false);
    const [loginError, setLoginError] = useState('');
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
    const [rows, setRows] = useState<Doctor[]>([]);
    const [directoryDoctors, setDirectoryDoctors] = useState<Doctor[]>(demoMode ? demoDoctors : []);
    const [specializations, setSpecializations] = useState<string[]>(demoMode ? Array.from(new Set(demoDoctors.map((doctor) => doctor.specialization))).sort() : []);
    const specializationsLoaded = useRef(demoMode);
    const [availableConditions, setAvailableConditions] = useState<string[]>(demoMode ? Array.from(new Set(demoPatients.map((patient) => patient.condition))).sort() : []);
    const conditionCache = useRef<string[]>(demoMode ? Array.from(new Set(demoPatients.map((patient) => patient.condition))).sort() : []);
    const conditionsLoaded = useRef(demoMode);
    const [patients, setPatients] = useState<Patient[]>([]);
    const [dashboard, setDashboard] = useState<Dashboard>(demoMode ? demoDashboard() : {
        totals: {doctors: 0, patients: 0},
        patientsPerDoctor: [],
        daily: {patients: [], doctors: []}
    });
    const [total, setTotal] = useState(0);
    const [pages, setPages] = useState(1);
    const [busy, setBusy] = useState(false);
    const [error, setError] = useState('');
    const [apiConnected, setApiConnected] = useState<boolean | null>(demoMode ? null : null);
    const loadVersion = useRef(0);
    const pageSize = 8;

    const notify = (message: string) => {
        setToast(message);
        window.setTimeout(() => setToast(''), 3000);
    };

    const load = useCallback(async () => {
        const version = ++loadVersion.current;
        setBusy(true);
        setError('');
        try {
            if (demoMode) {
                setAvailableConditions(Array.from(new Set(demoPatients.map((patient) => patient.condition))).sort());
                const inRange = (createdAt: string) => (!dateFrom || createdAt.slice(0, 10) >= dateFrom) && (!dateTo || createdAt.slice(0, 10) <= dateTo);
                const from = (page - 1) * pageSize;
                if (section === 'Doctors') {
                    const demoDoctorRows = demoDoctors.map((doctor) => ({
                        ...doctor,
                        patientCount: demoPatients.filter((patient) => patient.doctor === doctor._id).length
                    }));
                    const matching = demoDoctorRows.filter((d) => `${d.name} ${d.specialization} ${d.hospital}`.toLowerCase().includes(searchQuery.toLowerCase()) && (!specializationFilter || d.specialization === specializationFilter) && inRange(d.createdAt));
                    setRows(matching.slice(from, from + pageSize));
                    setTotal(matching.length);
                    setPages(Math.max(1, Math.ceil(matching.length / pageSize)));
                } else {
                    const matching = demoPatients.filter((p) => `${p.name} ${p.condition}`.toLowerCase().includes(searchQuery.toLowerCase()) && (!conditionFilter || p.condition === conditionFilter) && inRange(p.createdAt));
                    setPatients(matching.slice(from, from + pageSize));
                    setTotal(matching.length);
                    setPages(Math.max(1, Math.ceil(matching.length / pageSize)));
                }
                setDashboard(demoDashboard());
                setBusy(false);
                return;
            }
            if (section === 'Overview') {
                const [summary, recentDoctors] = await Promise.all([api.dashboard(), api.doctors({page: 1, limit: 4})]);
                if (version !== loadVersion.current) return;
                setDashboard(summary);
                setDirectoryDoctors(recentDoctors.items);
            }
            if (section === 'Doctors') {
                const result = await api.doctors({
                    page,
                    limit: pageSize,
                    search: searchQuery,
                    specialization: specializationFilter,
                    from: dateFrom,
                    to: dateTo
                });
                if (version !== loadVersion.current) return;
                setRows(result.items);
                setTotal(result.total);
                setPages(Math.max(1, result.pages));
            }
            if (section === 'Patients') {
                const conditionsRequest = conditionsLoaded.current
                    ? Promise.resolve(conditionCache.current)
                    : api.patientConditions().then((values) => {
                        conditionCache.current = values;
                        conditionsLoaded.current = true;
                        return values;
                    });
                const [result, conditions] = await Promise.all([api.patients({
                    page,
                    limit: pageSize,
                    search: searchQuery,
                    condition: conditionFilter,
                    from: dateFrom,
                    to: dateTo
                }), conditionsRequest]);
                if (version !== loadVersion.current) return;
                setPatients(result.items);
                setTotal(result.total);
                setPages(Math.max(1, result.pages));
                setAvailableConditions(conditions);
            }
            if (!demoMode && version === loadVersion.current) setApiConnected(true);
        } catch (cause) {
            if (version !== loadVersion.current) return;
            setApiConnected(false);
            const message = cause instanceof Error ? cause.message : 'Could not load records';
            if (message.includes('401') || message.toLowerCase().includes('authentication') || message.toLowerCase().includes('session')) setAdmin(null);
            else setError(message);
        } finally {
            if (version === loadVersion.current) setBusy(false);
        }
    }, [section, searchQuery, conditionFilter, specializationFilter, dateFrom, dateTo, page]);

    useEffect(() => {
        if (demoMode) {
            setAuthReady(true);
            return;
        }
        api.me().then((profile) => {
            setAdmin(profile);
            setApiConnected(true);
        }).catch(() => {
            setAdmin(null);
            setApiConnected(false);
        }).finally(() => setAuthReady(true));
    }, []);
    useEffect(() => {
        if (admin) void load();
    }, [admin, load]);
    useEffect(() => {
        const timeout = window.setTimeout(() => setSearchQuery(query.trim()), 250);
        return () => window.clearTimeout(timeout);
    }, [query]);
    useEffect(() => {
        if (!admin || section !== 'Doctors' || specializationsLoaded.current) return;
        specializationsLoaded.current = true;
        api.doctorSpecializations().then(setSpecializations).catch(() => {
            specializationsLoaded.current = false;
        });
    }, [admin, section]);
    useEffect(() => {
        setPage(1);
    }, [section, query, conditionFilter, specializationFilter, dateFrom, dateTo]);

    const handleLogin = async (event: FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        setLoginBusy(true);
        setLoginError('');
        const values = new FormData(event.currentTarget);
        try {
            setAdmin(await api.login(String(values.get('email')), String(values.get('password'))));
        } catch (cause) {
            setLoginError(cause instanceof Error ? cause.message : 'Sign in failed');
        } finally {
            setLoginBusy(false);
        }
    };

    const handleLogout = async () => {
        if (!demoMode) await api.logout().catch(() => undefined);
        setAdmin(null);
    };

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

function NavItem({icon, label, active, count, onClick}: {
    icon: React.ReactNode;
    label: string;
    active?: boolean;
    count?: number;
    onClick: () => void
}) {
    return <button className={`nav-item ${active ? 'active' : ''}`} onClick={onClick}>{icon}<span>{label}</span>{count !== undefined &&
		<span className="nav-count">{count}</span>}</button>;
}

function LoginScreen({onSubmit, busy, error}: { onSubmit: (event: FormEvent<HTMLFormElement>) => void; busy: boolean; error: string }) {
    return <main className="login-shell">
        <div className="login-brand"><span className="brand-mark"><HeartPulse size={22}/></span><span
            className="brand-name">doctor<span>tracker</span></span><span className="brand-tag">ADMIN</span></div>
        <section className="login-card"><span className="eyebrow"><span className="eyebrow-line"/> YOUR PRACTICE, IN GOOD HANDS</span><h1>Welcome
            back</h1><p className="login-subtitle">Sign in to your workspace to continue.</p>
            <form onSubmit={onSubmit}><label>Email address<input name="email" type="email" placeholder="you@yourclinic.com" autoComplete="username"
                                                                 required/></label><label>Password<span className="password-wrap"><input
                name="password" type="password" placeholder="Enter your password" autoComplete="current-password" required minLength={8}/><button
                type="button" className="forgot-link"
                onClick={() => window.alert('Ask your workspace administrator to reset your password.')}>Forgot?</button></span></label>{error &&
				<p className="form-error" role="alert">{error}</p>}
                <button className="primary-button login-button" disabled={busy} aria-busy={busy}>{busy ? 'Signing in…' : 'Sign in'}<ArrowRight
                    size={17}/></button>
            </form>
            <div className="login-foot"><ShieldCheck size={15}/> Sign-in protected by your workspace session</div>
        </section>
        <div className="login-bottom">© {new Date().getFullYear()} DoctorTracker <span>·</span> <a href="#privacy">Privacy</a> <span>·</span> <a
            href="#support">Support</a></div>
        <div className="login-art login-art-one"/>
        <div className="login-art login-art-two"/>
    </main>;
}

function Overview({dashboard, adminName, doctors, setSection, chartRange, setChartRange, onAddDoctor, onAddPatient, busy, error}: {
    dashboard: Dashboard;
    adminName: string;
    doctors: Doctor[];
    setSection: (section: Section) => void;
    chartRange: number;
    setChartRange: (range: number) => void;
    onAddDoctor: () => void;
    onAddPatient: () => void;
    busy: boolean;
    error: string
}) {
    const chartData = useMemo(() => activitySeries(dashboard.daily.patients, dashboard.daily.doctors, chartRange), [dashboard, chartRange]);
    const maxPatients = Math.max(1, ...dashboard.patientsPerDoctor.map((doctor) => doctor.patientCount));
    const recentDoctors = sumRecentActivity(dashboard.daily.doctors, 30);
    const recentPatients = sumRecentActivity(dashboard.daily.patients, 30);
    const patientsThisWeek = sumRecentActivity(dashboard.daily.patients, 7);
    return <>
        <div className="welcome-row">
            <div>
                <div className="eyebrow"><span className="eyebrow-line"/> PRACTICE OVERVIEW</div>
                <h1>{greeting()}, {adminName.split(' ')[0]} <span className="wave">✦</span></h1><p className="page-intro">Here’s what’s happening
                across your practice today.</p></div>
            <div className="welcome-actions">
                <button className="secondary-button" onClick={onAddPatient}><Plus size={16}/> Add patient</button>
                <button className="primary-button" onClick={onAddDoctor}><Plus size={16}/> Add doctor</button>
            </div>
        </div>
        {error && <div className="error-banner">{error}</div>}
        <section className="metric-grid">
            <MetricCard label="Total doctors" value={dashboard.totals.doctors} note="Registered providers" icon={<Stethoscope size={18}/>}
                        tone="purple" trend={`+${recentDoctors}`} trendText="in the last 30 days"/>
            <MetricCard label="Total patients" value={dashboard.totals.patients} note="Under active care" icon={<Users size={18}/>} tone="green"
                        trend={`+${recentPatients}`} trendText="in the last 30 days"/>
            <MetricCard label="Avg. patients / doctor"
                        value={dashboard.totals.doctors ? (dashboard.totals.patients / dashboard.totals.doctors).toFixed(1) : '0'}
                        note="Patient distribution" icon={<Activity size={18}/>} tone="blue" trend="Across all doctors" trendText="current average"
                        positive/>
            <MetricCard label="New this week" value={patientsThisWeek} note="Patient registrations" icon={<ClipboardList size={18}/>} tone="orange"
                        trend="Last 7 days" trendText="from daily totals"/>
        </section>
        <section className="analytics-grid">
            <article className="card activity-card">
                <div className="card-heading">
                    <div><h2>Practice activity</h2><p>New doctor and patient records</p></div>
                    <label className="period-button"><span className="period-dot"/><span className="sr-only">Activity chart date range</span><select
                        aria-label="Activity chart date range" value={chartRange} onChange={(event) => setChartRange(Number(event.target.value))}>
                        <option value={7}>Last 7 days</option>
                        <option value={14}>Last 14 days</option>
                        <option value={30}>Last 30 days</option>
                    </select><ChevronDown size={14}/></label></div>
                <div className="chart-legend"><span><i className="legend-dot legend-patient"/> Patients</span><span><i
                    className="legend-dot legend-doctor"/> Doctors</span></div>
                <div className="chart-wrap">{busy ? <div className="chart-loading"><span className="loading-line"/></div> :
                    <ResponsiveContainer width="100%" height="100%"><AreaChart data={chartData} margin={{top: 10, right: 8, left: -16, bottom: 0}}>
                        <defs>
                            <linearGradient id="patientFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#7184e9" stopOpacity={0.18}/>
                                <stop offset="90%" stopColor="#7184e9" stopOpacity={0.01}/>
                            </linearGradient>
                            <linearGradient id="doctorFill" x1="0" y1="0" x2="0" y2="1">
                                <stop offset="0%" stopColor="#80c9ae" stopOpacity={0.15}/>
                                <stop offset="90%" stopColor="#80c9ae" stopOpacity={0.01}/>
                            </linearGradient>
                        </defs>
                        <CartesianGrid vertical={false} stroke="#edf0f4" strokeDasharray="3 5"/><XAxis dataKey="date"
                                                                                                       tickFormatter={(date) => new Date(date).toLocaleDateString('en-US', {
                                                                                                           month: 'short',
                                                                                                           day: 'numeric'
                                                                                                       })} tickLine={false} axisLine={false}
                                                                                                       tick={{fill: '#9aa1ad', fontSize: 11}}
                                                                                                       tickMargin={12} minTickGap={20}/><YAxis
                        tickLine={false} axisLine={false} tick={{fill: '#9aa1ad', fontSize: 11}} allowDecimals={false} width={33}/><Tooltip
                        contentStyle={{borderRadius: 12, border: '1px solid #e8ebf0', boxShadow: '0 8px 28px #23314f18', fontSize: 12}}
                        labelFormatter={(date) => new Date(String(date)).toLocaleDateString('en-US', {month: 'long', day: 'numeric'})}/><Area
                        type="monotone" dataKey="patients" name="Patients" stroke="#7184e9" strokeWidth={2.4} fill="url(#patientFill)"
                        activeDot={{r: 4, strokeWidth: 0}}/><Area type="monotone" dataKey="doctors" name="Doctors" stroke="#79bea6" strokeWidth={2}
                                                                  fill="url(#doctorFill)"
                                                                  activeDot={{r: 4, strokeWidth: 0}}/></AreaChart></ResponsiveContainer>}</div>
                <div className="chart-foot"><span><Clock3 size={14}/> Daily totals · last {chartRange} days</span>
                    <button onClick={() => setSection('Patients')}>View patient list <ArrowRight size={14}/></button>
                </div>
            </article>
            <article className="card distribution-card">
                <div className="card-heading">
                    <div><h2>Patients by doctor</h2><p>Care team distribution</p></div>
                    <button className="icon-button more-button" aria-label="More options" onClick={() => setSection('Doctors')}><MoreHorizontal
                        size={19}/></button>
                </div>
                <div className="doctor-bars">{dashboard.patientsPerDoctor.slice(0, 5).map((doctor, i) => <div className="doctor-bar-row"
                                                                                                              key={doctor.doctorId}>
                    <div className={`mini-avatar tone-${avatarTone(doctor.name)}`}>{initials(doctor.name)}</div>
                    <div className="bar-info">
                        <div className="bar-label"><span>{doctor.name}</span><strong>{doctor.patientCount}</strong></div>
                        <div className="bar-track"><span className={`bar-fill fill-${i}`}
                                                         style={{width: `${Math.max(6, doctor.patientCount / maxPatients * 100)}%`}}/></div>
                        <span className="bar-subtitle">{doctor.specialization}</span></div>
                </div>)}</div>
                <button className="card-link" onClick={() => setSection('Doctors')}>View all doctors <ArrowRight size={14}/></button>
            </article>
        </section>
        <section className="bottom-grid">
            <article className="card recent-card">
                <div className="card-heading">
                    <div><h2>Recently added doctors</h2><p>Your care team, at a glance</p></div>
                    <button className="text-button" onClick={() => setSection('Doctors')}>View all <ArrowRight size={14}/></button>
                </div>
                <div className="recent-doctors">{doctors.slice(0, 4).map((doctor) => <div className="recent-doctor" key={doctor._id}>
                    <div className={`avatar avatar-medium tone-${avatarTone(doctor.name)}`}>{initials(doctor.name)}</div>
                    <div className="recent-copy"><strong>{doctor.name}</strong><span>{doctor.specialization} <i>·</i> {doctor.hospital}</span></div>
                    <span className="joined-date">{humanDate(doctor.createdAt)}</span>
                    <button className="icon-button row-arrow" aria-label={`View ${doctor.name}`} onClick={() => setSection('Doctors')}><ArrowUpRight
                        size={15}/></button>
                </div>)}</div>
            </article>
            <article className="card quick-card">
                <div className="card-heading">
                    <div><h2>Quick actions</h2><p>Common tasks, one click away</p></div>
                </div>
                <button className="quick-action" onClick={onAddDoctor}><span className="quick-icon quick-purple"><Stethoscope size={18}/></span><span><strong>Add a doctor</strong><small>Grow your care team</small></span><ArrowRight
                    size={15}/></button>
                <button className="quick-action" onClick={onAddPatient}><span className="quick-icon quick-green"><Users
                    size={18}/></span><span><strong>Register a patient</strong><small>Start a new patient record</small></span><ArrowRight size={15}/>
                </button>
                <button className="quick-action" onClick={() => setSection('Patients')}><span className="quick-icon quick-blue"><FileBarChart2
                    size={18}/></span><span><strong>Browse patient records</strong><small>Search your patient directory</small></span><ArrowRight
                    size={15}/></button>
            </article>
        </section>
        <div className="bottom-note"><span className="note-icon"><ShieldCheck size={16}/></span><span><strong>Your practice is in good shape.</strong> Keep patient information up to date for a clearer view of your care team.</span>
            <button onClick={() => setSection('Patients')}>Review records <ArrowRight size={14}/></button>
        </div>
    </>;
}

function MetricCard({label, value, note, icon, tone, trend, trendText, positive}: {
    label: string;
    value: string | number;
    note: string;
    icon: React.ReactNode;
    tone: string;
    trend: string;
    trendText: string;
    positive?: boolean
}) {
    return <article className="card metric-card">
        <div className="metric-top"><span className={`metric-icon metric-${tone}`}>{icon}</span>
            <button className="metric-menu" aria-label={`${label} info`} title={note}><MoreHorizontal size={18}/></button>
        </div>
        <div className="metric-label">{label}</div>
        <div className="metric-value">{value}</div>
        <div className="metric-bottom"><span className={`trend ${positive ? 'trend-positive' : ''}`}>{positive ? <Check size={12}/> :
            <ArrowUpRight size={13}/>}{trend}</span><span>{trendText}</span></div>
    </article>;
}

function DoctorsView({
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
    onView: (doctor: Doctor) => void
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

function PatientsView({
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
    onDelete: (patient: Patient) => void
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

function Pagination({page, pages, setPage}: { page: number; pages: number; setPage: (page: number) => void }) {
    return <div className="pagination">
        <button className="page-button page-prev" disabled={page <= 1} onClick={() => setPage(page - 1)}><ChevronLeft size={15}/>
            <span>Previous</span></button>
        <div className="page-numbers">{Array.from({length: Math.min(5, pages)}, (_, index) => {
            const number = pages <= 5 ? index + 1 : Math.max(1, Math.min(page - 2, pages - 4)) + index;
            return <button key={number} className={`page-number ${page === number ? 'selected' : ''}`}
                           onClick={() => setPage(number)}>{number}</button>;
        })}</div>
        <button className="page-button page-next" disabled={page >= pages} onClick={() => setPage(page + 1)}><span>Next</span> <ChevronRight
            size={15}/></button>
    </div>;
}

function EmptyRow({columns, text}: { columns: number; text: string }) {
    return <tr>
        <td colSpan={columns}>
            <div className="empty-state"><span><Search size={19}/></span><strong>Nothing here yet</strong><p>{text}</p></div>
        </td>
    </tr>;
}

function TableLoading({columns}: { columns: number }) {
    return <tr>
        <td colSpan={columns}>
            <div className="table-loading"><span className="loading-line"/><span className="loading-line"/><span className="loading-line"/></div>
        </td>
    </tr>;
}

function Modal({title, onClose, children}: { title: string; onClose: () => void; children: React.ReactNode }) {
    const dialogRef = useRef<HTMLElement>(null);
    const closeRef = useRef(onClose);
    closeRef.current = onClose;
    useEffect(() => {
        const previousFocus = document.activeElement as HTMLElement | null;
        const previousOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';
        const firstField = dialogRef.current?.querySelector<HTMLElement>('input:not([type="hidden"]), select, button');
        firstField?.focus();
        const onKey = (event: KeyboardEvent) => {
            if (event.key === 'Escape') {
                closeRef.current();
                return;
            }
            if (event.key !== 'Tab' || !dialogRef.current) return;
            const focusable = Array.from(dialogRef.current.querySelectorAll<HTMLElement>('a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'));
            if (!focusable.length) {
                event.preventDefault();
                dialogRef.current.focus();
                return;
            }
            const first = focusable[0];
            const last = focusable[focusable.length - 1];
            if (event.shiftKey && document.activeElement === first) {
                event.preventDefault();
                last.focus();
            } else if (!event.shiftKey && document.activeElement === last) {
                event.preventDefault();
                first.focus();
            }
        };
        window.addEventListener('keydown', onKey);
        return () => {
            document.body.style.overflow = previousOverflow;
            window.removeEventListener('keydown', onKey);
            previousFocus?.focus();
        };
    }, []);
    return <div className="modal-backdrop" onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
    }}>
        <section ref={dialogRef} className="modal" role="dialog" aria-modal="true" aria-labelledby="dialog-title" tabIndex={-1}>
            <header className="modal-heading">
                <div><span className="modal-kicker">DOCTORTRACKER DIRECTORY</span><h2 id="dialog-title">{title}</h2></div>
                <button type="button" className="icon-button modal-close" onClick={onClose} aria-label="Close dialog"><X size={19}/></button>
            </header>
            {children}</section>
    </div>;
}

function RecordForm({type, initial, doctorId, onSubmit, onCancel}: {
    type: 'doctor' | 'patient' | 'edit';
    initial?: Patient;
    doctorId?: string;
    onSubmit: (event: FormEvent<HTMLFormElement>) => void;
    onCancel: () => void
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

function DoctorPicker() {
    const [term, setTerm] = useState('');
    const [selected, setSelected] = useState<Doctor | null>(null);
    const [results, setResults] = useState<Doctor[]>(demoMode ? demoDoctors.slice(0, 10) : []);
    const [open, setOpen] = useState(false);
    const [loading, setLoading] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);
    useEffect(() => {
        if (selected) return;
        let active = true;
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

function DoctorPatients({doctor, onAdd}: { doctor: Doctor; onAdd: () => void }) {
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
