import {Skeleton} from '@/components/ui/skeleton';

export default function ContentLoading() {
    return (
        <div className="container mx-auto px-4 py-8 mt-16 max-w-3xl space-y-4">
            <Skeleton className="h-9 w-1/2" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-full" />
            <Skeleton className="h-4 w-2/3" />
        </div>
    );
}
