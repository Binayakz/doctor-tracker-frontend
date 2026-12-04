export function NavItem({icon, label, active, count, onClick}: {
    icon: React.ReactNode;
    label: string;
    active?: boolean;
    count?: number;
    onClick: () => void;
}) {
    return <button className={`nav-item ${active ? 'active' : ''}`} onClick={onClick}>{icon}<span>{label}</span>{count !== undefined &&
		<span className="nav-count">{count}</span>}</button>;
}
