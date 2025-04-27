'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Loader } from '@/components/ui/loader';
import { useKindeBrowserClient } from '@kinde-oss/kinde-auth-nextjs';
import { useQuery } from '@tanstack/react-query';
import { checkAuthStatus } from './actions';

const Page = () => {
  const router = useRouter();
  const  {user } = useKindeBrowserClient();
  const{data, isLoading} = useQuery({
    queryKey: ['checkAuthStatus'],
    queryFn: async() => await checkAuthStatus(),
  });

  if(data?.success) router.push('/');
  

  useEffect(() => {
    // Handle authentication callback
    // After successful authentication, redirect to the dashboard or home page
    router.push('/');
  }, [router]);

  return (
    <div className="mt-20 w-full flex justify-center">
      <div className="flex flex-col items-center gap-2">
        <Loader className="w-10 h-10 animate-spin text-primary" />
        <h3 className="text-xl font-bold">Redirecting...</h3>
        <p>Please wait...</p>
      </div>
    </div>
  );
};

export default Page;
