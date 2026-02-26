// components/queue-actions/components/PaginationComponent.tsx
import {
    Pagination,
    PaginationContent,
    PaginationEllipsis,
    PaginationItem,
    PaginationLink,
    PaginationNext,
    PaginationPrevious,
} from "@/components/ui/pagination";
import { generatePaginationRange } from "@/lib/utils";

export interface PaginationComponentProps {
    currentPage: number;
    totalPages: number;
    totalItems: number;
    onPageChange: (page: number) => void;
    maxVisible?: number; // Optional prop to control max visible pages
}

function PaginationComponent({
    currentPage,
    totalPages,
    totalItems,
    onPageChange,
    maxVisible = 7
}: PaginationComponentProps) {
    const paginationRange = generatePaginationRange(currentPage, totalPages, maxVisible);

    return (
        <>
            {totalPages >= 1 && (
                <div className="mb-1 flex justify-center">
                    <Pagination>
                        <PaginationContent>
                            {currentPage > 1 && (
                                <PaginationItem>
                                    <PaginationPrevious
                                        onClick={() => onPageChange(Math.max(1, currentPage - 1))}
                                    />
                                </PaginationItem>
                            )}

                            {paginationRange.map((pageNum, index) => (
                                <PaginationItem key={`page-${pageNum}-${index}`}>
                                    {typeof pageNum === 'string' ? (
                                        <PaginationEllipsis />
                                    ) : (
                                        <PaginationLink
                                            onClick={() => onPageChange(pageNum as number)}
                                            isActive={currentPage === pageNum}
                                        >
                                            {pageNum}
                                        </PaginationLink>
                                    )}
                                </PaginationItem>
                            ))}

                            {currentPage < totalPages && (
                                <PaginationItem>
                                    <PaginationNext
                                        onClick={() => onPageChange(Math.min(totalPages, currentPage + 1))}
                                    />
                                </PaginationItem>
                            )}
                        </PaginationContent>
                    </Pagination>
                </div>
            )}
            {totalItems >= 1 && (
                <div className="mt-1 text-center text-xs text-muted-foreground">
                    Page {currentPage} of {totalPages}
                    {/* ({totalItems} items) */}
                </div>
            )}
        </>
    );
}

PaginationComponent.displayName = "PaginationComponent";
export default PaginationComponent;
