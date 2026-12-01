import { RouterProvider } from '@/app/router';
import { AppShell } from '@/app/AppShell';

export default function App() {
  return (
    <RouterProvider>
      <AppShell />
    </RouterProvider>
  );
}
