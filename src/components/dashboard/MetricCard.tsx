import {ArrowUpRight, Check, MoreHorizontal} from 'lucide-react';

export function MetricCard({label, value, note, icon, tone, trend, trendText, positive}: {
    label: string;
    value: string | number;
    note: string;
    icon: React.ReactNode;
    tone: string;
    trend: string;
    trendText: string;
    positive?: boolean;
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
