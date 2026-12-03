import { STATUS_LABEL } from "@/lib/format";

export const StatusChip = ({ status }: { status: string }) => <span className={`chip ${status}`}>{STATUS_LABEL[status] ?? status}</span>;
