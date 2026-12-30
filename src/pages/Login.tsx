import React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Card, CardHeader, CardTitle, CardDescription, CardContent, CardFooter } from '@/components/ui/card';
import { Activity } from 'lucide-react';

export default function Login() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-slate-50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="text-center space-y-4 pt-8">
          <div className="mx-auto w-12 h-12 bg-teal-100 rounded-full flex items-center justify-center">
            <Activity className="h-6 w-6 text-teal-600" />
          </div>
          <div className="space-y-2">
            <CardTitle className="text-2xl font-bold">
              Med<span className="text-teal-600">Fusion</span>
            </CardTitle>
            <CardDescription className="text-base">
              A late-fusion multimodal AI diagnostic engine with a doctor dashboard
            </CardDescription>
          </div>
        </CardHeader>
        <CardContent className="mt-4" />
        <CardFooter className="flex-col space-y-4 pb-8">
          <Button className="w-full" size="lg" onClick={() => navigate('/')}>
            Enter dashboard
          </Button>
          <div className="text-center text-xs text-slate-500 max-w-[280px] mx-auto">
            Research prototype for demonstration and academic research; not for clinical use.
            <div className="mt-2 font-medium text-slate-400">BIT Durg · Minor Project</div>
          </div>
        </CardFooter>
      </Card>
    </div>
  );
}
