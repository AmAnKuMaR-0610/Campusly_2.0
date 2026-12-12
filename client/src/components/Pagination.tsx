interface PaginationProps {
  page: number;
  totalPages: number;
  onChange: (page: number) => void;
}

export default function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) return null;
  return (
    <nav aria-label="Results pages" className="flex items-center justify-center gap-4 text-sm">
      <button className="campus-btn-secondary rounded-full px-4 py-2" disabled={page <= 1}
        onClick={() => onChange(page - 1)}>Previous</button>
      <span aria-live="polite">Page {page} of {totalPages}</span>
      <button className="campus-btn-secondary rounded-full px-4 py-2" disabled={page >= totalPages}
        onClick={() => onChange(page + 1)}>Next</button>
    </nav>
  );
}
