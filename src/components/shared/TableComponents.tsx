import {ChevronLeft, ChevronRight, Search} from 'lucide-react';

export function Pagination({page, pages, setPage}: { page: number; pages: number; setPage: (page: number) => void; }) {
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

export function EmptyRow({columns, text}: { columns: number; text: string; }) {
    return <tr>
        <td colSpan={columns}>
            <div className="empty-state"><span><Search size={19}/></span><strong>Nothing here yet</strong><p>{text}</p></div>
        </td>
    </tr>;
}

export function TableLoading({columns}: { columns: number; }) {
    return <tr>
        <td colSpan={columns}>
            <div className="table-loading"><span className="loading-line"/><span className="loading-line"/><span className="loading-line"/></div>
        </td>
    </tr>;
}
