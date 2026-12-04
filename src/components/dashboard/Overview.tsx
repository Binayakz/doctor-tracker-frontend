import {useMemo} from 'react';
import {
    Activity,
    ArrowRight,
    ArrowUpRight,
    ChevronDown,
    ClipboardList,
    Clock3,
    FileBarChart2,
    MoreHorizontal,
    Plus,
    ShieldCheck,
    Stethoscope,
    Users
} from 'lucide-react';
import {Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis} from 'recharts';
import {activitySeries, sumRecentActivity} from '@/lib/analytics';
import type {Dashboard, Doctor} from '@/lib/types';
import type {Section} from '@/lib/tracker-ui-types';
import {avatarTone, greeting, humanDate, initials} from '@/lib/tracker-utils';
import {MetricCard} from './MetricCard';

export function Overview({dashboard, adminName, doctors, setSection, chartRange, setChartRange, onAddDoctor, onAddPatient, busy, error}: {
    dashboard: Dashboard;
    adminName: string;
    doctors: Doctor[];
    setSection: (section: Section) => void;
    chartRange: number;
    setChartRange: (range: number) => void;
    onAddDoctor: () => void;
    onAddPatient: () => void;
    busy: boolean;
    error: string;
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
