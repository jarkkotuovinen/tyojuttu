'use client';

import { useEffect } from 'react';
import { observer } from 'mobx-react-lite';
import { useRouter } from 'next/navigation';
import { useStores } from './providers';

function Home() {
  const { authStore } = useStores();
  const router = useRouter();

  useEffect(() => {
    if (!authStore.isLoading) {
      if (authStore.isAuthenticated) {
        router.push('/projects');
      } else {
        router.push('/login');
      }
    }
  }, [authStore.isAuthenticated, authStore.isLoading, router]);

  return (
    <div className="flex items-center justify-center min-h-screen">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900">TaskFlow</h1>
        <p className="mt-4 text-gray-600">Loading...</p>
      </div>
    </div>
  );
}

export default observer(Home);
