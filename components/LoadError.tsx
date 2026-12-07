import { Alert, AlertDescription } from '@/components/ui/alert';

export function LoadError() {
  return (
    <Alert>
      <AlertDescription>Error: could not load data. Showing default values.</AlertDescription>
    </Alert>
  );
}
